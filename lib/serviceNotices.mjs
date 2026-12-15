import {formatServiceDate} from './serviceSchedule.mjs'
const escape=value=>String(value || '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))
export function createServiceNoticeEmail(notice,siteUrl) {
  const base=new URL(siteUrl)
  if(base.protocol!=='https:' || base.username || base.password) throw new Error('Invalid service notice site URL')
  const days=notice.kind==='notice_30' ? 30 : notice.kind==='notice_7' ? 7 : null
  if(!days || !notice.available_until || !notice.export_until) throw new Error('Invalid notice data')
  const clientUrl=new URL(`/${encodeURIComponent(notice.slug)}/client`,base.origin).href
  const subject=`Váš svadobný web v YesDay – dostupnosť sa končí o ${days} dní`
  const paragraphs=[
    `Dobrý deň, ${String(notice.couple_display_name || '').trim() || 'milí novomanželia'},`,
    `pripomíname, že váš svadobný web bude dostupný do ${formatServiceDate(notice.available_until)} vrátane. Potom sa web pre hostí a prijímanie odpovedí vypnú.`,
    `Do ${formatServiceDate(notice.export_until)} vrátane si zo súkromnej klientskej zóny môžete stiahnuť texty, program, tlačoviny a prehľady hostí. Následne sa skončí aj tento prístup.`,
    'Fotografie vo vašom vlastnom albume zostávajú u vášho poskytovateľa. Jeho dostupnosť a zdieľanie spravujete vo vlastnom účte.',
    'Ak ste presunuli svadbu alebo potrebujete pomoc, napíšte nám na info.yesdaystudio@gmail.com.',
  ]
  return {subject,text:[...paragraphs,`Klientska zóna: ${clientUrl}`,'YesDay Studio'].join('\n\n'),html:`<div style="font-family:Georgia,serif;color:#59483c;line-height:1.7;max-width:620px;margin:auto;padding:30px;background:#fffaf5">${paragraphs.map(p=>`<p>${escape(p)}</p>`).join('')}<p><a style="display:inline-block;background:#5f4838;color:white;padding:12px 20px;text-decoration:none" href="${escape(clientUrl)}">Otvoriť klientsku zónu</a></p><p>YesDay Studio</p></div>`}
}

export async function runServiceNotices({db,sendEmail,siteUrl,enabled=false,configured=false,now=new Date()}) {
  const result={enabled,claimed:0,accepted:0,needs_review:0}
  // No DB reads or external effects before explicit activation and email configuration.
  if(!enabled || !configured) return result
  createServiceNoticeEmail({kind:'notice_7',slug:'configuration-check',available_until:'2030-01-01',export_until:'2030-01-31'},siteUrl)
  const instant=new Date(now).toISOString()
  const stale=await db.from('service_notice_deliveries').update({status:'needs_review',error_code:'stale_processing'}).eq('status','processing').lt('lease_until',instant)
  if(stale.error) throw stale.error
  const tasks=await db.rpc('due_service_notice_tasks')
  if(tasks.error) throw tasks.error
  const deadline=Date.now()+20000
  for(const task of tasks.data || []) {
    if(Date.now()>deadline) break
    const claim=await db.rpc('claim_service_notice',{p_task:task.id})
    if(claim.error) throw claim.error
    const notice=claim.data
    if(!notice) continue
    result.claimed++
    let providerId=null,errorCode=null
    try {
      const email=createServiceNoticeEmail(notice,siteUrl)
      // Retry only within this invocation, using an identical payload and provider key.
      for(let attempt=0;attempt<3;attempt++) {
        try {
          const valid=await db.rpc('service_notice_sendable',{p_delivery:notice.id})
          if(valid.error || valid.data!==true) throw new Error('Notice claim is no longer current')
          const sent=await sendEmail({to:notice.to,fromName:'YesDay Studio',replyTo:'info.yesdaystudio@gmail.com',...email,idempotencyKey:`service-notice/${notice.id}`,timeoutMs:10000})
          if(!sent?.id) throw new Error('Missing provider acceptance')
          providerId=sent.id;break
        } catch(error) {
          if(!error.retryable || attempt===2) throw error
        }
      }
    } catch {errorCode='delivery_unconfirmed'}
    const saved=await db.rpc('finish_service_notice',{p_delivery:notice.id,p_provider_id:providerId,p_error_code:errorCode})
    if(saved.error || saved.data!==true) throw new Error('Service notice outcome was not recorded')
    if(providerId) result.accepted++;else result.needs_review++
  }
  return result
}
