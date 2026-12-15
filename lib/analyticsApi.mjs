import {createHash} from 'node:crypto'
import {readProtectedJson,protectionResponse} from './requestProtection.mjs'
import {validAnalyticsId,sanitizeAnalyticsEvent,ANALYTICS_CONSENT_VERSION,ANALYTICS_DAYS,ANALYTICS_DESIGNS} from './analyticsRules.mjs'
import {PACKAGE_PRICE_DATA} from './checkoutCatalog.mjs'
export const analyticsHash=value=>createHash('sha256').update(value).digest('hex')
export function analyticsEventId(event,id) {
 const hash=analyticsHash(`${event}:${id}`)
 return `${hash.slice(0,8)}-${hash.slice(8,12)}-4${hash.slice(13,16)}-a${hash.slice(17,20)}-${hash.slice(20,32)}`
}
export const analyticsConfigured=env=>env.ANALYTICS_ENABLED==='true' && Boolean(String(env.POSTHOG_PROJECT_KEY || '').trim())
const reply=(body,status=200)=>body===null ? new Response(null,{status,headers:{'Cache-Control':'no-store'}}) : Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
export function createMarketingAnalytics({getDb,getProtection,env=process.env,fetchImpl=fetch,now=()=>new Date()}) {
 const enabled=()=>analyticsConfigured(env)
 async function consent(token) {
  if(!validAnalyticsId(token)) return null
  const {data,error}=await getDb().from('marketing_analytics_consents').select('token_hash,distinct_id,expires_at').eq('token_hash',analyticsHash(token)).eq('version',ANALYTICS_CONSENT_VERSION).gt('expires_at',now().toISOString()).maybeSingle()
  if(error) throw error
  return data
 }
 async function capture({event,event_id,distinct_id,properties={}}) {
  if(!enabled()) return false
  try {
   const response=await fetchImpl('https://eu.i.posthog.com/i/v0/e/',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(2000),body:JSON.stringify({api_key:env.POSTHOG_PROJECT_KEY,event,distinct_id,properties:{...properties,$insert_id:analyticsEventId(event,event_id),$process_person_profile:false,$geoip_disable:true,$ip:null,consent_version:ANALYTICS_CONSENT_VERSION}})})
   return response.ok
  } catch {return false}
 }
 async function protect(request) {
  if(request.headers.get('origin')!==new URL(request.url).origin) return false
  await getProtection().check(request,'analytics')
  return true
 }
 return {
  async consent(request) {
   try {
    if(request.headers.get('origin')!==new URL(request.url).origin) return reply({error:'Invalid origin'},403)
    const body=await readProtectedJson(request,1024)
    if(!validAnalyticsId(body.token) || !['grant','revoke'].includes(body.action)) return reply({error:'Invalid consent'},400)
    if(body.action==='grant' && !enabled()) return reply({error:'Analytics unavailable'},503)
    if(!await protect(request)) return reply({error:'Invalid origin'},403)
    const db=getDb(),hash=analyticsHash(body.token)
    if(body.action==='revoke') {
     const {error}=await db.from('marketing_analytics_consents').delete().eq('token_hash',hash)
     if(error) throw error
    } else {
     if(!validAnalyticsId(body.distinct_id)) return reply({error:'Invalid consent'},400)
     const {error}=await db.from('marketing_analytics_consents').upsert({token_hash:hash,distinct_id:body.distinct_id,version:ANALYTICS_CONSENT_VERSION,expires_at:new Date(now().getTime()+ANALYTICS_DAYS*86400000).toISOString()},{onConflict:'token_hash',ignoreDuplicates:true})
     if(error) throw error
    }
    return reply(null,204)
   } catch(error) {return protectionResponse(error)}
  },
  async event(request) {
   if(!enabled()) return reply(null,204)
   try {
    if(!await protect(request)) return reply({error:'Invalid origin'},403)
    const event=sanitizeAnalyticsEvent(await readProtectedJson(request,4096))
    if(!event) return reply({error:'Invalid event'},400)
    const allowed=await consent(event.token)
    if(!allowed) return reply(null,204)
    await capture({...event,distinct_id:allowed.distinct_id})
    return reply(null,204)
   } catch(error) {return protectionResponse(error)}
  },
  async recordCheckout({session,token,requestKey,packageType,design}) {
   if(!enabled() || !Object.hasOwn(PACKAGE_PRICE_DATA,packageType) || !ANALYTICS_DESIGNS.includes(design) || session?.livemode!==true || !validAnalyticsId(requestKey) || typeof session?.id!=='string') return
   try {
    const allowed=await consent(token)
    if(!allowed) return
    const {error}=await getDb().from('marketing_checkout_links').upsert({session_hash:analyticsHash(session.id),consent_hash:allowed.token_hash,purchase_event_id:requestKey,package_type:packageType,design},{onConflict:'session_hash',ignoreDuplicates:true})
    if(error) return
    await capture({event:'checkout_created',event_id:requestKey,distinct_id:allowed.distinct_id,properties:{package:packageType,design}})
   } catch {} // Analytics never prevents a payment or account from being created.
  },
  async recordPurchase(session) {
   if(!enabled() || session?.livemode!==true || session.status!=='complete' || session.payment_status!=='paid' || session.mode!=='payment' || session.currency!=='eur' || typeof session.id!=='string') return
   const key=session.metadata?.package_type
   const price=typeof key==='string' && Object.hasOwn(PACKAGE_PRICE_DATA,key) ? PACKAGE_PRICE_DATA[key] : null
   if(!price || price.unit_amount!==session.amount_total) return
   try {
    const {data,error}=await getDb().rpc('claim_purchase_analytics',{p_session_hash:analyticsHash(session.id)})
    if(error || !data) return
    await capture({event:'purchase_completed',event_id:data.event_id,distinct_id:data.distinct_id,properties:{package:data.package,design:data.design,currency:'EUR',amount:session.amount_total/100}})
   } catch {}
  },
 }
}
