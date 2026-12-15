import test from 'node:test'
import assert from 'node:assert/strict'
import {cronAuthorized,maintenanceCounts,summarizeMaintenanceHealth,createMaintenanceHandler,createMaintenanceHealthHandler} from '../lib/maintenanceApi.mjs'
const request=(authorized=true)=>new Request('https://example.invalid/api/cron/test',{headers:authorized ? {authorization:'Bearer test-secret'} : {}})
test('maintenance authentication fails closed, counts omit guest details and arbitrary properties',()=>{
 assert.equal(cronAuthorized(request(),'test-secret'),true);assert.equal(cronAuthorized(request(),''),false);assert.equal(cronAuthorized(request(false),'test-secret'),false)
 assert.deepEqual(maintenanceCounts({accepted:2,failed:0,guest_name:'private',error:'private',email:'private',claimed:-1}),{accepted:2,failed:0})
})
test('health detects missing, overdue and interrupted jobs; inactive notices do not claim readiness',()=>{
 assert.deepEqual(summarizeMaintenanceHealth(null).warnings,['no_recorded_run'])
 const raw={last_run:{status:'succeeded',started_at:'2026-12-15T08:00:00Z'},service_notice_review:1,stale_running:0,onboarding_attention:0,accommodation_attention:0}
 assert.equal(summarizeMaintenanceHealth(raw,{now:'2026-12-15T12:00:00Z'}).ok,true)
 assert.equal(summarizeMaintenanceHealth(raw,{now:'2026-12-15T12:00:00Z',noticesEnabled:true}).ok,false)
 assert.ok(summarizeMaintenanceHealth(raw,{now:'2026-12-17T12:00:00Z'}).warnings.includes('daily_job_overdue'))
 assert.ok(summarizeMaintenanceHealth({...raw,stale_running:1},{now:'2026-12-15T12:00:00Z'}).warnings.includes('stale_running'))
})
function fixture({auditError=false,failAccommodation=false,review=false,saveError=false}={}) {
 const calls=[],updates=[]
 const db={from(){const q={insert(){calls.push('audit');return q},select(){return q},async single(){return auditError ? {error:{code:'unavailable'}} : {data:{id:'run-a'}}},update(value){updates.push(value);return q},eq(){return q},then(resolve,reject){return Promise.resolve({error:saveError ? {code:'failed'} : null}).then(resolve,reject)}};return q},async rpc(name){calls.push(name);return {data:null}}}
 const handler=createMaintenanceHandler({getDb:()=>db,secret:'test-secret',log:()=>{},runAccommodation:async()=>{calls.push('accommodation');if(failAccommodation)throw new Error('private data');return {accepted:1,private:'secret'}},runNotices:async()=>{calls.push('notices');return {accepted:0,needs_review:review ? 1 : 0}}})
 return {calls,updates,call:authorized=>handler(request(authorized))}
}
test('unauthorized or unlogged maintenance never reaches email jobs',async()=>{
 const denied=fixture();assert.equal((await denied.call(false)).status,401);assert.equal(denied.calls.length,0)
 const noAudit=fixture({auditError:true});assert.equal((await noAudit.call()).status,503);assert.equal(noAudit.calls.includes('notices'),false)
})
test('job failure does not suppress the other independent job and requires review',async()=>{
 const f=fixture({failAccommodation:true});const response=await f.call();assert.equal(response.status,503);assert.ok(f.calls.includes('notices'));assert.equal(f.updates[0].status,'attention');assert.equal(JSON.stringify(await response.json()).includes('private'),false)
 const review=fixture({review:true});assert.equal((await review.call()).status,503)
})
test('successful run persists safe counts and a failed final audit never reports success',async()=>{
 const good=fixture();assert.equal((await good.call()).status,200);assert.equal(good.updates[0].status,'succeeded');assert.deepEqual(good.updates[0].counts.accommodation,{accepted:1})
 assert.equal((await fixture({saveError:true}).call()).status,503)
})
test('operational health is authenticated and is never publicly cacheable',async()=>{
 let reads=0
 const handler=createMaintenanceHealthHandler({secret:'test-secret',getDb:()=>({rpc:async()=>{reads++;return {data:null}}})})
 assert.equal((await handler(request(false))).status,401);assert.equal(reads,0)
 const response=await handler(request());assert.equal(response.status,503);assert.equal(response.headers.get('Cache-Control'),'private, no-store')
})
