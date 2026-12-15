import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateServiceSchedule,formatServiceDate} from '../lib/serviceSchedule.mjs'

test('twelve calendar months and notices use the new wedding date',()=>{
 assert.deepEqual(calculateServiceSchedule('2027-09-18'),{
  service_available_until:'2028-09-18',service_notice_30_on:'2028-08-19',service_notice_7_on:'2028-09-11',service_export_until:'2028-10-18',
 })
 const moved=calculateServiceSchedule('2028-06-10')
 assert.equal(moved.service_available_until,'2029-06-10')
 assert.equal(moved.service_notice_30_on,'2029-05-11')
 assert.equal(moved.service_notice_7_on,'2029-06-03')
 assert.equal(moved.service_export_until,'2029-07-10')
})
test('29 February clamps to the last February day instead of rolling into March',()=>{
 assert.deepEqual(calculateServiceSchedule('2028-02-29'),{
  service_available_until:'2029-02-28',service_notice_30_on:'2029-01-29',service_notice_7_on:'2029-02-21',service_export_until:'2029-03-30',
 })
})
test('month ends and year boundaries retain calendar day semantics',()=>{
 assert.equal(calculateServiceSchedule('2027-01-31').service_export_until,'2028-03-01')
 assert.equal(calculateServiceSchedule('2028-12-31').service_export_until,'2030-01-30')
 assert.equal(calculateServiceSchedule('2027-03-26').service_notice_7_on,'2028-03-19')
 assert.equal(calculateServiceSchedule('2026-10-31').service_export_until,'2027-11-30')
})
test('cleared, malformed and impossible dates do not produce a deletion deadline',()=>{
 for(const value of [null,undefined,'','2027-02-29','2028-02-30','2027-13-01','2027-00-01','2027-01-00','27-01-01','2027-9-18','9999-12-31','2027-01-01T00:00:00Z']) assert.equal(calculateServiceSchedule(value),null,String(value))
})
test('civil dates do not depend on host timezone or daylight saving hour counts',()=>{
 const old=process.env.TZ
 try {
  const expected=calculateServiceSchedule('2027-03-25')
  for(const zone of ['Pacific/Honolulu','Europe/Bratislava','Pacific/Auckland']) {
   process.env.TZ=zone
   assert.deepEqual(calculateServiceSchedule('2027-03-25'),expected)
   assert.match(formatServiceDate('2028-03-25'),/25/)
   assert.match(formatServiceDate('2028-03-25'),/2028/)
  }
 } finally { if(old===undefined) delete process.env.TZ;else process.env.TZ=old }
})
