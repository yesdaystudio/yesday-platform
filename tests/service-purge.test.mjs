import test from 'node:test'
import assert from 'node:assert/strict'
import {runServicePurge} from '../lib/servicePurge.mjs'
import {preferredClientProject} from '../lib/clientProject.mjs'
import {servicePhase} from '../lib/serviceAccess.mjs'

test('disabled erasure never lists or deletes projects',async()=>{
 let calls=0
 const result=await runServicePurge({db:{rpc:async()=>{calls++}}})
 assert.equal(result.enabled,false);assert.equal(calls,0)
})
test('erasure passes exact schedule revision and deadline, distinguishing review and safe skips',async()=>{
 const calls=[]
 const db={async rpc(name,args){calls.push([name,args]);if(name==='due_service_purges')return {data:[{project_id:'a',revision:4,export_end:'2028-01-01'},{project_id:'b',revision:3,export_end:'2028-02-01'},{project_id:'c',revision:2,export_end:'2028-03-01'}]};return {data:{status:args.p_project==='a' ? 'completed' : args.p_project==='b' ? 'review' : 'skipped'}}}}
 assert.deepEqual(await runServicePurge({db,enabled:true}),{enabled:true,purged:1,needs_review:1,skipped:1})
 assert.deepEqual(calls[1][1],{p_project:'a',p_revision:4,p_export_end:'2028-01-01'})
})
test('transaction failure is recorded and cannot suppress another eligible project',async()=>{
 const calls=[]
 const db={async rpc(name,args){calls.push(name);if(name==='due_service_purges')return {data:[{project_id:'a',revision:1,export_end:'2028-01-01'},{project_id:'b',revision:1,export_end:'2028-01-01'}]};if(name==='note_service_purge_failure')return {data:null};return args.p_project==='a' ? {error:{code:'timeout'}} : {data:{status:'completed'}}}}
 const result=await runServicePurge({db,enabled:true});assert.equal(result.needs_review,1);assert.equal(result.purged,1);assert.ok(calls.includes('note_service_purge_failure'))
})
test('purged projects remain ended even though their wedding date and boundaries were erased',()=>{
 assert.equal(servicePhase({service_purged_at:'2026-12-15T12:00:00Z',service_ends_at:null,service_export_ends_at:null}),'ended')
})
test('login prefers another active wedding over a retired one without removing the account',()=>{
 const retired={slug:'archived-old',payment_status:'paid',project_status:'archived',service_purged_at:'2026-12-15',created_at:'2026-12-15'}
 const active={slug:'new-wedding',payment_status:'paid',project_status:'active',service_ends_at:'2028-01-01',created_at:'2026-10-01'}
 assert.equal(preferredClientProject([retired,active],'2026-12-15').slug,'new-wedding')
 assert.equal(preferredClientProject([retired],'2026-12-15').slug,'archived-old')
 assert.equal(preferredClientProject([{slug:'unpaid',payment_status:'unpaid'}]),null)
})
