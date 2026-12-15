import {analyticsPath,validAnalyticsId,ANALYTICS_CONSENT_VERSION,ANALYTICS_DAYS,sanitizeAnalyticsEvent} from './analyticsRules.mjs'
export const ANALYTICS_STORAGE_KEY='yesday:marketing-consent:v1'
export const ANALYTICS_READY_EVENT='yesday:analytics-ready'
let enabled=false
export function setMarketingAnalyticsEnabled(value) {enabled=value===true}
export function readMarketingConsent() {
 if(typeof window==='undefined') return null
 try {const value=JSON.parse(window.localStorage.getItem(ANALYTICS_STORAGE_KEY) || 'null');return value?.version===ANALYTICS_CONSENT_VERSION && value.expires>Date.now() ? value : null} catch {return null}
}
export function analyticsConsentToken() {
 if(!enabled || typeof window==='undefined' || !analyticsPath(window.location.pathname)) return null
 const consent=readMarketingConsent()
 return consent?.state==='granted' && validAnalyticsId(consent.token) ? consent.token : null
}
export function trackMarketing(event,properties={}) {
 const token=analyticsConsentToken()
 if(!token) return false
 const payload=sanitizeAnalyticsEvent({event,event_id:crypto.randomUUID(),token,properties})
 if(!payload) return false
 try {void fetch('/api/analytics/event',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true}).catch(()=>{});return true} catch {return false}
}
export async function chooseMarketingConsent(granted) {
 const previous=readMarketingConsent()
 if(!granted) {
  // Stop local collection immediately, even if the revocation request needs retry.
  const token=previous?.token || previous?.revocationToken
  const value={state:'denied',version:ANALYTICS_CONSENT_VERSION,expires:Date.now()+ANALYTICS_DAYS*86400000,...(token ? {revocationToken:token} : {})}
  window.localStorage.setItem(ANALYTICS_STORAGE_KEY,JSON.stringify(value))
  if(token) {
   const response=await fetch('/api/analytics/consent',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'revoke',token})})
   if(!response.ok) throw new Error('Zber sme zastavili. Odvolanie súhlasu na serveri skúste odoslať znovu.')
   delete value.revocationToken;window.localStorage.setItem(ANALYTICS_STORAGE_KEY,JSON.stringify(value))
  }
  return
 }
 if(previous?.revocationToken) await chooseMarketingConsent(false)
 const token=crypto.randomUUID(),distinct_id=crypto.randomUUID()
 const response=await fetch('/api/analytics/consent',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'grant',token,distinct_id})})
 if(!response.ok) throw new Error('Nastavenie sa nepodarilo uložiť. Meranie zostáva vypnuté.')
 window.localStorage.setItem(ANALYTICS_STORAGE_KEY,JSON.stringify({state:'granted',token,version:ANALYTICS_CONSENT_VERSION,expires:Date.now()+ANALYTICS_DAYS*86400000}))
 window.dispatchEvent(new Event(ANALYTICS_READY_EVENT))
}
