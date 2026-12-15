import test from 'node:test'
import assert from 'node:assert/strict'
import {readWeddingGalleryRecord} from '../lib/galleryRead.mjs'
const project={id:'a',package_type:'signature',payment_status:'paid',project_status:'active'}
function fixture(patch={}) {
 const seen=[]
 const gallery={source:'external',external_url:'https://photos.app.goo.gl/album',title:'Náš deň',introduction:'Ďakujeme',published:true,private_field:'secret',...patch}
 const db={from(table){seen.push(table);assert.equal(table,'wedding_galleries');return {select(){return this},eq(){return this},async maybeSingle(){return {data:gallery}}}},storage:{from(){throw new Error('External gallery must never use image storage')}}}
 return {db,seen}
}
test('external album is rendered without reading, signing or downloading photographs',async()=>{
 const {db,seen}=fixture()
 assert.deepEqual(await readWeddingGalleryRecord(db,project),{source:'external',externalUrl:'https://photos.app.goo.gl/album',title:'Náš deň',introduction:'Ďakujeme',published:true,photos:[]})
 assert.deepEqual(seen,['wedding_galleries'])
})
test('unpublished external URLs stay private while owner can edit them',async()=>{
 const {db}=fixture({published:false})
 assert.equal(await readWeddingGalleryRecord(db,project),null)
 assert.equal((await readWeddingGalleryRecord(db,project,{owner:true})).externalUrl,'https://photos.app.goo.gl/album')
})
test('invalid remote URL is never offered to guests',async()=>{
 const {db}=fixture({external_url:'javascript:alert(1)'})
 assert.equal(await readWeddingGalleryRecord(db,project),null)
 assert.equal((await readWeddingGalleryRecord(db,project,{owner:true})).externalUrl,'')
})
test('essential and inactive projects do not read external gallery settings',async()=>{
 const {db,seen}=fixture()
 assert.equal(await readWeddingGalleryRecord(db,{...project,package_type:'essential'}),null)
 assert.equal(await readWeddingGalleryRecord(db,{...project,project_status:'inactive'}),null)
 assert.equal(seen.length,0)
})
