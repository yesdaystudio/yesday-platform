import test from 'node:test'
import assert from 'node:assert/strict'
import { canUseGallery, validGalleryOrder, isGalleryJpeg, galleryText, normalizeGalleryUrl, hasPublishedGallery } from '../lib/galleryRules.mjs'

test('gallery access requires a paid active Signature or Atelier project', () => {
  const project = { package_type: 'signature', payment_status: 'paid', project_status: 'active' }
  assert.equal(canUseGallery(project), true)
  assert.equal(canUseGallery({ ...project, package_type: 'atelier' }), true)
  for (const patch of [{ package_type: 'essential' }, { payment_status: 'refunded' }, { payment_status: null }, { project_status: 'inactive' }, { project_status: null }]) {
    assert.equal(canUseGallery({ ...project, ...patch }), false)
  }
  assert.equal(canUseGallery(null), false)
})

test('reordering rejects duplicate, foreign, missing, and stale photo lists', () => {
  assert.equal(validGalleryOrder(['b', 'a'], ['a', 'b']), true)
  for (const ids of [['a', 'a'], ['a', 'c'], ['a'], ['a', 'b', 'c'], null]) assert.equal(validGalleryOrder(ids, ['a', 'b']), false)
  assert.equal(validGalleryOrder([], []), true)
})

test('gallery rejects disguised SVG and bounds captions', () => {
  assert.equal(isGalleryJpeg(new TextEncoder().encode('<svg onload="alert(1)"/>')), false)
  assert.equal(isGalleryJpeg(new Uint8Array([255, 216, 255, 224])), true)
  assert.equal(galleryText('  Náš deň  ', 180), 'Náš deň')
  assert.equal(galleryText('a'.repeat(300), 180).length, 180)
})


test('external album links accept HTTPS sharing and reject executable, credentialed and local URLs',()=>{
 for(const url of ['https://photos.app.goo.gl/abc','https://photos.google.com/share/abc?key=xyz','https://drive.google.com/drive/folders/abc?usp=sharing','https://www.dropbox.com/scl/fo/abc','https://fotograf.example.com/album/svadba']) assert.equal(normalizeGalleryUrl(url),url)
 for(const value of [undefined,null,12,'','javascript:alert(1)','data:text/html,test','http://example.com/album','//example.com/album','https://user:pass@example.com/','https://127.0.0.1/','https://[::1]/','https://localhost/','https://foo.localhost/','https://example.com:8443/','https://example.com/\npath','https://example.com/'+ 'x'.repeat(2000)]) assert.equal(normalizeGalleryUrl(value),'',String(value))
})

test('gallery navigation appears only for usable published external albums or legacy photos',()=>{
 const album={source:'external',published:true,externalUrl:'https://photos.app.goo.gl/abc',photos:[]}
 assert.equal(hasPublishedGallery(album),true)
 assert.equal(hasPublishedGallery({...album,published:false}),false)
 assert.equal(hasPublishedGallery({...album,externalUrl:''}),false)
 assert.equal(hasPublishedGallery({...album,externalUrl:'javascript:alert(1)'}),false)
 assert.equal(hasPublishedGallery({published:true,source:'hosted',photos:[{id:'one'}]}),true)
 assert.equal(hasPublishedGallery({published:true,photos:[]}),false)
 assert.equal(hasPublishedGallery(null),false)
})
