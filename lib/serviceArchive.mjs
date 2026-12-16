import {getVisibleMenuSections} from './menuSections.mjs'
import {formatServiceDate} from './serviceSchedule.mjs'
import {PUBLIC_PROJECT_FIELDS,PUBLIC_CONTENT_FIELDS,PUBLIC_SCHEDULE_FIELDS} from './publicWedding.mjs'
import {canReadServiceArchive} from './serviceAccess.mjs'
const pick=(row,fields)=>Object.fromEntries(fields.filter(key=>Object.hasOwn(row || {},key)).map(key=>[key,row[key]]))
export function buildServiceArchive({project,content,schedule,gallery},now=new Date()) {
  return {
    format:'yesday-wedding-content', version:1, exported_at:new Date(now).toISOString(),
    wedding:pick(project,PUBLIC_PROJECT_FIELDS.filter(key=>key!=='id')),
    content:pick(content,PUBLIC_CONTENT_FIELDS),
    schedule:(schedule || []).map(row=>pick(row,PUBLIC_SCHEDULE_FIELDS.filter(key=>key!=='id'))),
    gallery:gallery?.source==='external' ? pick(gallery,['title','introduction','external_url','published']) : null,
  }
}
export function formatServiceArchiveText(archive) {
  const wedding=archive.wedding || {}, content=archive.content || {}
  const blocks=['YESDAY – VAŠA SVADBA',wedding.couple_display_name || '',`Dátum svadby: ${formatServiceDate(wedding.wedding_date)}`]
  function add(label,value) {if(value != null && String(value).trim()) blocks.push(`${label}\n${String(value).trim()}`)}
  add('OBRAD',[wedding.ceremony_time,wedding.venue_name,wedding.venue_address].filter(Boolean).join(' · '))
  add('OSLAVA',[wedding.reception_time,wedding.reception_venue_name,wedding.reception_venue_address].filter(Boolean).join(' · '))
  for(const [key,label] of [['welcome_text','ÚVOD'],['story_text','NÁŠ PRÍBEH'],['dresscode_text','DRESS CODE'],['accommodation_text','UBYTOVANIE'],['transport_text','DOPRAVA'],['faq_text','OTÁZKY A ODPOVEDE']]) add(label,content[key])
  add('SLÁVNOSTNÉ MENU',getVisibleMenuSections(content).map(item=>`${item.label}: ${item.text}`).join('\n'))
  add('PROGRAM',(archive.schedule || []).map(item=>[item.item_time,item.item_title,item.item_description].filter(Boolean).join(' – ')).join('\n'))
  if(archive.gallery) add(archive.gallery.title || 'FOTOGALÉRIA',[archive.gallery.introduction,archive.gallery.external_url].filter(Boolean).join('\n'))
  return '\uFEFF'+blocks.filter(Boolean).join('\n\n')+'\n'
}
export function createServiceArchiveHandler({getSupabaseAdmin,now=()=>new Date()}) {
  const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
  return async function GET(request,{params}) {
    try {
      const token=request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1]
      if(!token) return reply({error:'Prihláste sa, prosím.'},401)
      const db=getSupabaseAdmin()
      const {data:auth,error:authError}=await db.auth.getUser(token)
      if(authError || !auth?.user) return reply({error:'Prihlásenie vypršalo.'},401)
      const {slug}=await params
      const {data:project,error}=await db.from('projects').select([...PUBLIC_PROJECT_FIELDS,'owner_user_id','payment_status','project_status','service_ends_at','service_export_ends_at','service_purged_at'].join(',')).eq('slug',slug).eq('owner_user_id',auth.user.id).maybeSingle()
      if(error) throw error
      if(!project) return reply({error:'Projekt nie je dostupný.'},404)
      const instant=now()
      if(!canReadServiceArchive(project,instant)) return reply({error:'Lehota na stiahnutie obsahu sa skončila alebo služba nie je aktívna.'},410)
      const queries=[
        db.from('website_content').select(PUBLIC_CONTENT_FIELDS.join(',')).eq('project_id',project.id).maybeSingle(),
        db.from('schedule_items').select(PUBLIC_SCHEDULE_FIELDS.join(',')).eq('project_id',project.id).order('sort_order'),
        db.from('wedding_galleries').select('source,title,introduction,external_url,published').eq('project_id',project.id).maybeSingle(),
        db.from('rsvp_responses').select('guest_name,attending,adults_count,children_count,people,needs_accommodation,transport,contact_email,contact_phone,accommodation_hotel,accommodation_room').eq('project_id',project.id),
      ]
      const [content,schedule,gallery,responses]=await Promise.all(queries)
      for(const result of [content,schedule,gallery,responses]) if(result.error) throw result.error
      // Re-read authoritative boundaries after loading; never trust a stale client date.
      const {data:current,error:currentError}=await db.from('projects').select('owner_user_id,payment_status,project_status,service_ends_at,service_export_ends_at,service_purged_at').eq('id',project.id).eq('owner_user_id',auth.user.id).maybeSingle()
      if(currentError) throw currentError
      if(!canReadServiceArchive(current,now())) return reply({error:'Lehota na stiahnutie obsahu sa skončila.'},410)
      return reply({archive:buildServiceArchive({project,content:content.data,schedule:schedule.data,gallery:gallery.data},instant),responses:responses.data || []})
    } catch(error) {
      console.error('Service archive failed:',error.code || error.name || 'unknown')
      return reply({error:'Obsah sa nepodarilo pripraviť. Skúste to znovu.'},503)
    }
  }
}
