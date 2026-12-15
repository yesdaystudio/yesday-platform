export const ANALYTICS_CONSENT_VERSION='2026-12-15'
export const ANALYTICS_DAYS=180
export const ANALYTICS_DESIGNS=['diana','chloe','botanique','penelope','fleurie','provence','lavande','riviera','veno','cathedral']
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export const validAnalyticsId=value=>typeof value==='string' && UUID.test(value)
const values={design:ANALYTICS_DESIGNS,package:['essential','signature','atelier'],tab:['web','editor','dashboard','accommodation','stationery','rsvp'],page:['home','demo','demo_web','checkout_success'],device:['mobile','tablet','desktop'],source:['direct','instagram','facebook','google','pinterest','other'],placement:['gallery','hero','pricing','demo'],category:['validation','unavailable','network']}
const eventFields={marketing_page_viewed:['page','device','source'],design_preview_opened:['design','placement'],demo_section_opened:['design','tab'],pricing_viewed:['page'],checkout_opened:['design','package'],checkout_failed:['design','package','category']}
export function sanitizeAnalyticsEvent(body) {
 if(!body || !Object.hasOwn(eventFields,body.event) || !validAnalyticsId(body.event_id) || !validAnalyticsId(body.token)) return null
 const properties={}
 for(const field of eventFields[body.event]) if(values[field].includes(body.properties?.[field])) properties[field]=body.properties[field]
 return {event:body.event,event_id:body.event_id,token:body.token,properties}
}
export function analyticsPath(path) {
 return ({'/':'home','/ukazka':'demo','/ukazka/web':'demo_web','/checkout/success':'checkout_success'})[path] || null
}
