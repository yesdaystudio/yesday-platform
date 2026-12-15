import {runOptionalAnalytics} from '../lib/optionalAnalytics.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {sanitizeAnalyticsEvent,analyticsPath} from '../lib/analyticsRules.mjs'
import {createMarketingAnalytics,analyticsHash} from '../lib/analyticsApi.mjs'
const TOKEN='123e4567-e89b-42d3-a456-426614174000',ID='123e4567-e89b-42d3-a456-426614174001',EVENT='123e4567-e89b-42d3-a456-426614174002'
const instant=new Date('2026-12-15T12:00:00Z')
function fixture({enabled=true,networkFailure=false}={}) {
 const consents=new Map(),links=new Map(),outgoing=[],reads=[]
 const db={from(table){reads.push(table);let input,deleted=false,filters={};const q={select(){return q},eq(k,v){filters[k]=v;return q},gt(k,v){filters[k]={gt:v};return q},upsert(value){input=value;return q},delete(){deleted=true;return q},async maybeSingle(){const row=consents.get(filters.token_hash);return {data:row && row.expires_at>filters.expires_at.gt ? row : null}},then(resolve,reject){
  if(input) (table==='marketing_analytics_consents' ? consents : links).set(input.token_hash || input.session_hash,input)
  if(deleted) {consents.delete(filters.token_hash);for(const [key,row] of links)if(row.consent_hash===filters.token_hash)links.delete(key)}
  return Promise.resolve({error:null}).then(resolve,reject)
 }};return q},async rpc(name,args){
  assert.equal(name,'claim_purchase_analytics');const link=links.get(args.p_session_hash),consent=link && consents.get(link.consent_hash)
  if(!link || link.purchase_recorded || !consent || consent.expires_at<=instant.toISOString())return {data:null}
  link.purchase_recorded=true;return {data:{distinct_id:consent.distinct_id,event_id:link.purchase_event_id,package:link.package_type,design:link.design}}
 }}
 const env={ANALYTICS_ENABLED:enabled ? 'true' : 'false',POSTHOG_PROJECT_KEY:'phc_test'}
 const api=createMarketingAnalytics({getDb:()=>db,getProtection:()=>({check:async()=>{}}),env,now:()=>instant,fetchImpl:async(url,options)=>{outgoing.push({url,body:JSON.parse(options.body),headers:options.headers});if(networkFailure)throw new Error('offline');return {ok:true}}})
 const request=(body,origin='https://example.invalid')=>new Request('https://example.invalid/api/analytics/event',{method:'POST',headers:{'Content-Type':'application/json',...(origin ? {origin} : {})},body:JSON.stringify(body)})
 const grant=()=>api.consent(request({action:'grant',token:TOKEN,distinct_id:ID}))
 return {api,grant,request,consents,links,outgoing,reads,env}
}
const session={id:'cs_live_private-reference',livemode:true,status:'complete',payment_status:'paid',mode:'payment',currency:'eur',amount_total:12900,metadata:{package_type:'essential'},customer_email:'private@example.invalid'}
test('analytics allowlists strip names, URLs, health, profile and arbitrary event properties',()=>{
 const clean=sanitizeAnalyticsEvent({event:'demo_section_opened',event_id:EVENT,token:TOKEN,properties:{design:'cathedral',tab:'editor',email:'private',details:'private',url:'private',allergies:'private',$set:{name:'private'}}})
 assert.deepEqual(clean.properties,{design:'cathedral',tab:'editor'})
 for(const event of ['purchase_completed','checkout_created','__proto__'])assert.equal(sanitizeAnalyticsEvent({event,event_id:EVENT,token:TOKEN}),null)
 for(const path of ['/diana-anton','/diana-anton/rsvp','/diana-anton/client','/api/invitations/secret','/login'])assert.equal(analyticsPath(path),null)
})
test('disabled analytics produces no event reads, provider calls or payment attribution',async()=>{
 const f=fixture({enabled:false});assert.equal((await f.api.event(f.request({}))).status,204)
 assert.equal((await f.grant()).status,503)
 await f.api.recordCheckout({session,token:TOKEN,requestKey:EVENT,packageType:'essential',design:'diana'});await f.api.recordPurchase(session)
 assert.equal(f.reads.length,0);assert.equal(f.outgoing.length,0)
})
test('consent requires same origin and stores only pseudonymous identifiers and expiry',async()=>{
 const f=fixture();assert.equal((await f.grant()).status,204)
 const row=f.consents.get(analyticsHash(TOKEN));assert.equal(row.distinct_id,ID);assert.equal(row.expires_at,'2027-06-13T12:00:00.000Z');assert.equal(JSON.stringify(row).includes(TOKEN),false)
 assert.equal((await f.api.consent(f.request({action:'grant',token:TOKEN,distinct_id:ID},'https://evil.invalid'))).status,403)
 assert.equal((await f.api.consent(f.request({action:'grant',token:'bad',distinct_id:ID}))).status,400)
 assert.equal(f.outgoing.length,0)
})
test('unconsented events are ignored, consented events reach only EU capture without private payloads',async()=>{
 const f=fixture();const body={event:'design_preview_opened',event_id:EVENT,token:TOKEN,properties:{design:'riviera',placement:'gallery',email:'secret',url:'https://secret.invalid',token:'secret'}}
 assert.equal((await f.api.event(f.request(body))).status,204);assert.equal(f.outgoing.length,0)
 await f.grant();await f.api.event(f.request(body));assert.equal(f.outgoing.length,1)
 const sent=f.outgoing[0];assert.equal(sent.url,'https://eu.i.posthog.com/i/v0/e/');assert.equal(sent.body.distinct_id,ID);assert.equal(sent.body.properties.$process_person_profile,false);assert.equal(sent.body.properties.$ip,null)
 assert.equal(JSON.stringify(sent).includes('secret'),false);assert.equal(JSON.stringify(sent).includes(TOKEN),false)
 assert.equal((await f.api.event(f.request({...body,event:'purchase_completed'}))).status,400)
})
test('server-verified paid checkout links by hash, deduplicates purchase, and never exports Stripe IDs',async()=>{
 const f=fixture();await f.grant();await f.api.recordCheckout({session,token:TOKEN,requestKey:EVENT,packageType:'essential',design:'diana'})
 assert.ok(f.links.has(analyticsHash(session.id)));assert.equal(JSON.stringify([...f.links.values()]).includes(session.id),false)
 await Promise.all([f.api.recordPurchase(session),f.api.recordPurchase(session)])
 assert.deepEqual(f.outgoing.map(x=>x.body.event),['checkout_created','purchase_completed'])
 assert.notEqual(f.outgoing[0].body.properties.$insert_id,f.outgoing[1].body.properties.$insert_id);assert.equal(f.outgoing[1].body.properties.amount,129);assert.equal(JSON.stringify(f.outgoing).includes('private'),false)
})
test('withdrawal removes payment attribution, including for a later successful purchase',async()=>{
 const f=fixture();await f.grant();await f.api.recordCheckout({session,token:TOKEN,requestKey:EVENT,packageType:'essential',design:'diana'})
 assert.equal((await f.api.consent(f.request({action:'revoke',token:TOKEN}))).status,204);assert.equal(f.links.size,0)
 await f.api.recordPurchase(session);assert.equal(f.outgoing.filter(x=>x.body.event==='purchase_completed').length,0)
})
test('test, unpaid, wrong amount and prototype package orders cannot be counted as paid purchases',async()=>{
 const f=fixture();await f.grant()
 for(const patch of [{livemode:false},{status:'open'},{payment_status:'unpaid'},{amount_total:1},{metadata:{package_type:'__proto__'},amount_total:undefined}])await f.api.recordPurchase({...session,...patch})
 assert.equal(f.outgoing.length,0)
})
test('provider outages are contained and cannot throw into checkout or onboarding',async()=>{
 const f=fixture({networkFailure:true});await f.grant();await assert.doesNotReject(f.api.recordCheckout({session,token:TOKEN,requestKey:EVENT,packageType:'essential',design:'diana'}));await assert.doesNotReject(f.api.recordPurchase(session))
})

test("optional analytics has a deadline even when its dependency never settles",async()=>{await assert.doesNotReject(runOptionalAnalytics(()=>new Promise(()=>{}),10))})

test('withdrawal remains available when global collection has been disabled',async()=>{
 const f=fixture();await f.grant();f.env.ANALYTICS_ENABLED='false'
 assert.equal((await f.api.consent(f.request({action:'revoke',token:TOKEN}))).status,204);assert.equal(f.consents.size,0)
})
