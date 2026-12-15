import test from 'node:test'
import assert from 'node:assert/strict'
import {createServiceNoticeEmail,runServiceNotices} from '../lib/serviceNotices.mjs'
const notice={id:'delivery-a',kind:'notice_30',slug:'eva-adam',to:'synthetic@example.invalid',couple_display_name:'Eva & Adam <script>',available_until:'2028-09-18',export_until:'2028-10-18'}
test('notice states both availability deadlines and distinguishes external album; HTML escapes content',()=>{
 const email=createServiceNoticeEmail(notice,'https://www.yesdaystudio.com')
 assert.ok(email.subject.includes('30 dní'));assert.ok(email.text.includes('18. septembra 2028'));assert.ok(email.text.includes('18. októbra 2028'));assert.ok(email.text.includes('vlastnom albume'))
 assert.ok(email.html.includes('Eva &amp; Adam &lt;script&gt;'));assert.equal(email.html.includes('<script>'),false)
 assert.ok(email.text.includes('https://www.yesdaystudio.com/eva-adam/client'))
 assert.throws(()=>createServiceNoticeEmail(notice,'http://example.invalid'))
})
function fixture({enabled=true,configured=true,sendFailure=false,transient=false,claim=null,saveFails=false,stale=false}={}) {
 const calls=[],sent=[];let attempts=0
 const db={from(table){calls.push(table);const q={update(){return q},eq(){return q},lt(){return q},then(resolve,reject){return Promise.resolve({error:null}).then(resolve,reject)}};return q},async rpc(name,args){calls.push(name);if(name==='due_service_notice_tasks')return {data:[{id:'task-a'},{id:'task-b'}]};if(name==='claim_service_notice')return {data:claim===false || args.p_task==='task-b' ? null : notice};if(name==='service_notice_sendable')return {data:!stale};if(name==='finish_service_notice')return {data:!saveFails};throw new Error('Unexpected RPC')}}
 const sendEmail=async payload=>{attempts++;sent.push(payload);if(sendFailure)throw Object.assign(new Error('Uncertain'),{retryable:false});if(transient && attempts===1)throw Object.assign(new Error('429'),{retryable:true});return {id:'provider-a'}}
 return {calls,sent,run:()=>runServiceNotices({db,sendEmail,siteUrl:'https://www.yesdaystudio.com',enabled,configured,now:new Date('2028-08-19T10:00:00Z')})}
}
test('disabled or unconfigured notices cause no reads and no outgoing email',async()=>{
 for(const options of [{enabled:false},{configured:false}]){const f=fixture(options);const result=await f.run();assert.equal(result.claimed,0);assert.equal(f.calls.length,0);assert.equal(f.sent.length,0)}
})
test('only atomically claimed notices are sent and their acceptance is recorded',async()=>{
 const f=fixture();assert.deepEqual(await f.run(),{enabled:true,claimed:1,accepted:1,needs_review:0});assert.equal(f.sent.length,1);assert.equal(f.sent[0].idempotencyKey,'service-notice/delivery-a');assert.ok(f.calls.includes('finish_service_notice'))
 const lost=fixture({claim:false});assert.equal((await lost.run()).claimed,0);assert.equal(lost.sent.length,0)
})
test('within-invocation retry keeps identical provider key and payload; uncertainty is put into review',async()=>{
 const retry=fixture({transient:true});assert.equal((await retry.run()).accepted,1);assert.deepEqual(retry.sent[0],retry.sent[1])
 const uncertain=fixture({sendFailure:true});assert.equal((await uncertain.run()).needs_review,1);assert.equal(uncertain.sent.length,1)
})
test('failed acceptance persistence fails the cron instead of claiming success',async()=>{
 await assert.rejects(fixture({saveFails:true}).run(),/not recorded/)
})

test("stale notice authorization never reaches the provider",async()=>{const f=fixture({stale:true});assert.equal((await f.run()).needs_review,1);assert.equal(f.sent.length,0)})
