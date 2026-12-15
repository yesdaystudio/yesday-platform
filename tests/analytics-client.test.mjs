import test from 'node:test'
import assert from 'node:assert/strict'
import {setMarketingAnalyticsEnabled,trackMarketing,chooseMarketingConsent,ANALYTICS_STORAGE_KEY} from '../lib/analyticsClient.mjs'
import {ANALYTICS_CONSENT_VERSION} from '../lib/analyticsRules.mjs'
test('browser event path/consent guards and client-side field filtering run before transmission',()=>{
 const oldWindow=globalThis.window,oldFetch=globalThis.fetch
 const storage=new Map(),calls=[];let reads=0
 globalThis.window={location:{pathname:'/'},localStorage:{getItem:k=>{reads++;return storage.get(k)},setItem:(k,v)=>storage.set(k,v)}}
 globalThis.fetch=async(url,options)=>{calls.push(JSON.parse(options.body));return {ok:true}}
 try {
  setMarketingAnalyticsEnabled(false);assert.equal(trackMarketing('marketing_page_viewed'),false);assert.equal(reads,0)
  setMarketingAnalyticsEnabled(true);assert.equal(trackMarketing('marketing_page_viewed'),false);assert.equal(calls.length,0)
  storage.set(ANALYTICS_STORAGE_KEY,JSON.stringify({state:'granted',token:'123e4567-e89b-42d3-a456-426614174000',version:ANALYTICS_CONSENT_VERSION,expires:Date.now()+60000}))
  assert.equal(trackMarketing('design_preview_opened',{design:'diana',placement:'gallery',email:'secret'}),true);assert.equal(JSON.stringify(calls).includes('secret'),false)
  window.location.pathname='/private-wedding/client';const before=reads;assert.equal(trackMarketing('design_preview_opened'),false);assert.equal(reads,before)
 } finally {setMarketingAnalyticsEnabled(false);globalThis.window=oldWindow;globalThis.fetch=oldFetch}
})
test('offline withdrawal stops browser collection immediately and preserves a retry token',async()=>{
 const oldWindow=globalThis.window,oldFetch=globalThis.fetch
 const storage=new Map([[ANALYTICS_STORAGE_KEY,JSON.stringify({state:'granted',token:'123e4567-e89b-42d3-a456-426614174000',version:ANALYTICS_CONSENT_VERSION,expires:Date.now()+60000})]])
 globalThis.window={location:{pathname:'/'},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}}
 globalThis.fetch=async()=>{throw new Error('offline')}
 try {
  setMarketingAnalyticsEnabled(true);await assert.rejects(chooseMarketingConsent(false));const value=JSON.parse(storage.get(ANALYTICS_STORAGE_KEY));assert.equal(value.state,'denied');assert.ok(value.revocationToken);assert.equal(trackMarketing('marketing_page_viewed'),false)
 } finally {setMarketingAnalyticsEnabled(false);globalThis.window=oldWindow;globalThis.fetch=oldFetch}
})
