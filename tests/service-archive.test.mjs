import test from 'node:test'
import assert from 'node:assert/strict'
import {buildServiceArchive,createServiceArchiveHandler,formatServiceArchiveText} from '../lib/serviceArchive.mjs'
const instant='2028-09-20T12:00:00Z'
const project={id:'project-a',owner_user_id:'owner-a',slug:'test',couple_display_name:'Eva a Adam',payment_status:'paid',project_status:'active',service_ends_at:'2028-09-18T22:00:00Z',service_export_ends_at:'2028-10-18T22:00:00Z',stripe_checkout_session_id:'secret'}
test('content archive uses explicit public-content fields and excludes accounts, guest tokens and future private columns',()=>{
  const archive=buildServiceArchive({project,content:{story_text:'Náš príbeh',private_notes:'secret'},schedule:[{id:'secret',item_title:'Obrad',sort_order:1,private:'secret'}],gallery:{source:'external',external_url:'https://photos.google.com/share/test',title:'Spomienky',private:'secret'}},instant)
  assert.equal(archive.wedding.couple_display_name,'Eva a Adam')
  assert.equal(archive.content.story_text,'Náš príbeh')
  assert.equal(archive.gallery.external_url,'https://photos.google.com/share/test')
  assert.equal(JSON.stringify(archive).includes('secret'),false)
})
function fixture({authenticated=true,owned=true,expired=false,revoked=false}={}) {
  const tables=[];let projectReads=0
  const db={auth:{getUser:async()=>({data:{user:authenticated ? {id:'owner-a'} : null}})},from(table){
    tables.push(table);const filters={}
    const q={select(){return q},eq(k,v){filters[k]=v;return q},order(){return q},maybeSingle(){return q},then(resolve,reject){
      let data
      if(table==='projects') {
        projectReads++
        data=owned && filters.owner_user_id==='owner-a' ? {...project,...(expired || (revoked && projectReads>1) ? {service_export_ends_at:'2028-09-19T00:00:00Z'} : {})} : null
      } else if(table==='website_content')data={story_text:'Príbeh'}
      else if(table==='wedding_galleries')data=null
      else data=[]
      return Promise.resolve({data,error:null}).then(resolve,reject)
    }};return q
  }}
  const handler=createServiceArchiveHandler({getSupabaseAdmin:()=>db,now:()=>new Date(instant)})
  return {tables,call:(token='valid')=>handler(new Request('https://example.invalid/api/archive/test',{headers:token ? {Authorization:`Bearer ${token}`} : {}}),{params:Promise.resolve({slug:'test'})})}
}
test('archive requires current authentication and ownership before loading wedding content',async()=>{
  for(const [options,status] of [[{authenticated:false},401],[{owned:false},404],[{expired:true},410]]) {
    const f=fixture(options);const response=await f.call();assert.equal(response.status,status)
    assert.equal(f.tables.includes('rsvp_responses'),false)
  }
  const f=fixture();assert.equal((await f.call('')).status,401);assert.equal(f.tables.length,0)
})
test('archive works in the private export window, is never cached, and rechecks access before responding',async()=>{
  const f=fixture();const response=await f.call()
  assert.equal(response.status,200);assert.equal(response.headers.get('Cache-Control'),'private, no-store')
  assert.equal((await response.json()).archive.content.story_text,'Príbeh')
  assert.equal((await fixture({revoked:true}).call()).status,410)
})

test('readable text export preserves Slovak text and structured menu without private fields',()=>{
 const archive=buildServiceArchive({project:{...project,wedding_date:'2027-09-18'},content:{story_text:'Náš príbeh',menu_sections:{configured:true,items:[{key:'starter',enabled:true,text:'Kačacie pâté'}]},private:'secret'},schedule:[{item_time:'14:00',item_title:'Obrad'}]},instant)
 const text=formatServiceArchiveText(archive)
 assert.ok(text.startsWith('\uFEFFYESDAY'))
 assert.ok(text.includes('Eva a Adam'));assert.ok(text.includes('Náš príbeh'));assert.ok(text.includes('Predjedlo: Kačacie pâté'));assert.ok(text.includes('14:00 – Obrad'))
 assert.equal(text.includes('secret'),false)
})
