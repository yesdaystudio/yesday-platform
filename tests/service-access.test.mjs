import test from 'node:test'
import assert from 'node:assert/strict'
import {servicePhase,canReadServiceArchive} from '../lib/serviceAccess.mjs'
import {isPublicWedding,hasActivePremiumPackage} from '../lib/publicWedding.mjs'
import {isProjectEligible} from '../lib/accommodationReminderRules.mjs'
const project={payment_status:'paid',project_status:'active',package_type:'signature',service_ends_at:'2028-09-18T22:00:00Z',service_export_ends_at:'2028-10-18T22:00:00Z'}
test('public service stops exactly at Bratislava midnight, archive stays read-only for 30 days',()=>{
  assert.equal(servicePhase(project,'2028-09-18T21:59:59.999Z'),'active')
  assert.equal(isPublicWedding(project,'2028-09-18T21:59:59.999Z'),true)
  assert.equal(servicePhase(project,'2028-09-18T22:00:00Z'),'export')
  assert.equal(isPublicWedding(project,'2028-09-18T22:00:00Z'),false)
  assert.equal(canReadServiceArchive(project,'2028-10-18T21:59:59.999Z'),true)
  assert.equal(servicePhase(project,'2028-10-18T22:00:00Z'),'ended')
  assert.equal(canReadServiceArchive(project,'2028-10-18T22:00:00Z'),false)
})
test('absent wedding deadline never invents an expiry; invalid stored deadlines fail closed',()=>{
  const base={payment_status:'paid',project_status:'active'}
  assert.equal(servicePhase(base,'2035-01-01'),'active')
  assert.equal(servicePhase({...base,service_ends_at:'broken'}),'export')
  assert.equal(servicePhase({...base,service_export_ends_at:'broken'}),'ended')
  assert.equal(canReadServiceArchive({...project,payment_status:'refunded'},'2028-09-20'),false)
  assert.equal(canReadServiceArchive({...project,project_status:'inactive'},'2028-09-20'),false)
})
test('premium guest features and scheduled accommodation messages cannot outlive public availability',()=>{
  const expired={...project,service_ends_at:'2000-01-01T00:00:00Z',service_export_ends_at:'2000-02-01T00:00:00Z'}
  assert.equal(hasActivePremiumPackage(expired),false)
  assert.equal(isProjectEligible(project,'2028-09-18T22:00:00Z'),false)
  assert.equal(isProjectEligible(project,'2028-09-18T21:59:59Z'),true)
})
