import test from 'node:test'
import assert from 'node:assert/strict'
import {buildGuestExport,serializeGuestCsv,guestExportFilename} from '../lib/guestExport.mjs'

const family={guest_name:'Jana Nováková',family_name:'Novákovci',attending:'yes',adults_count:2,children_count:1,
 contact_email:'jana@example.invalid',contact_phone:'+421900000000',needs_accommodation:true,accommodation_hotel:'Hotel Park',accommodation_room:'204',accommodation_internal_note:'INTERNAL_SECRET',
 transport:'Odvoz o 01:00',token:'SECRET_TOKEN',people:[{name:'Jana Nováková',type:'adult',menu:'meat',allergies:'Orechy'},{name:'Peter Novák',type:'adult',menu:'vegetarian',allergies:''},{name:'Ema Nováková',type:'child',menu:'child'}]}
const declined={guest_name:'Martin Biely',attending:'no',adults_count:3,people:[{name:'Stará odpoveď',menu:'meat',allergies:'STALE_ALLERGY'}],needs_accommodation:true,transport:'STALE_TRANSPORT'}

test('catering contains each confirmed guest once with Slovak meal labels and no declined guests',()=>{
 const file=buildGuestExport([family,declined],{profile:'catering',includeContacts:true})
 assert.equal(file.rows.length,3)
 assert.deepEqual(file.rows.map(row=>row[1]),['Jana Nováková','Peter Novák','Ema Nováková'])
 assert.deepEqual(file.rows.map(row=>row[4]),['Mäsové','Vegetariánske','Detské'])
 for(const value of ['jana@example.invalid','421900','Orechy','Martin','SECRET_TOKEN','INTERNAL_SECRET']) assert.ok(!file.csv.includes(value),value)
})
test('contacts and allergies are excluded by default and can be added explicitly',()=>{
 const base=buildGuestExport([family])
 assert.ok(!base.csv.includes('Orechy'))
 assert.ok(!base.csv.includes('jana@example.invalid'))
 const full=buildGuestExport([family],{includeContacts:true,includeAllergies:true})
 assert.ok(full.csv.includes('Orechy'))
 assert.ok(full.csv.includes('jana@example.invalid'))
 assert.ok(!full.csv.includes('INTERNAL_SECRET'))
 assert.ok(!full.csv.includes('SECRET_TOKEN'))
})
test('declined response is one group row without old person/menu/allergy data',()=>{
 const file=buildGuestExport([declined],{includeAllergies:true})
 assert.equal(file.rows.length,1)
 assert.equal(file.rows[0][2],'Nepríde')
 assert.ok(!file.csv.includes('Stará odpoveď'))
 assert.ok(!file.csv.includes('STALE_ALLERGY'))
})
test('unnamed counted guests remain present so catering totals do not undercount',()=>{
 const file=buildGuestExport([{...family,people:[family.people[0]]}],{profile:'catering'})
 assert.equal(file.rows.length,3)
 assert.equal(file.rows[1][1],'Neuvedené meno')
 assert.equal(file.rows[1][3],'Dospelý')
 assert.equal(file.rows[2][3],'Dieťa')
})
test('accommodation and transport exports are grouped, confirmed-only, and require a premium package',()=>{
 for(const profile of ['accommodation','transport']) {
  assert.throws(()=>buildGuestExport([family],{profile,packageType:'essential'}))
  const file=buildGuestExport([family,declined],{profile,packageType:'signature'})
  assert.equal(file.rows.length,1)
  assert.deepEqual(file.rows[0].slice(2,4),[2,1])
  assert.ok(!file.csv.includes('jana@example.invalid'))
  assert.ok(!file.csv.includes('Orechy'))
  assert.ok(!file.csv.includes('INTERNAL_SECRET'))
 }
 assert.ok(buildGuestExport([family],{profile:'accommodation',packageType:'atelier'}).csv.includes('Hotel Park'))
 assert.ok(buildGuestExport([family],{profile:'transport',packageType:'signature'}).csv.includes('Odvoz o 01:00'))
})
test('empty filtered selection generates headers only; caller selection is not expanded',()=>{
 assert.equal(buildGuestExport([]).rows.length,0)
 assert.equal(buildGuestExport([declined],{profile:'catering'}).rows.length,0)
 assert.throws(()=>buildGuestExport([family],{profile:'unknown'}))
})
test('CSV preserves Slovak characters, quoted multiline cells and neutralizes spreadsheet formulas',()=>{
 const csv=serializeGuestCsv([['Meno','Poznámka'],['Ľubomír','Text; "citát"\nDruhý riadok'],['=HYPERLINK("evil")','  +SUM(1;1)'],['\t@SUM(1)','-1+2'],['\r=1','\u200B=1']])
 assert.ok(csv.startsWith('\uFEFF'))
 assert.ok(csv.includes('"Text; ""citát""\nDruhý riadok"'))
 assert.ok(csv.includes('"\'=HYPERLINK'))
 assert.ok(csv.includes('"\'  +SUM'))
 assert.ok(csv.includes('"\'\t@SUM'))
 assert.ok(csv.includes('"\'-1+2"'))
 assert.ok(csv.includes('"\'\r=1"'))
 assert.ok(csv.includes('"\'\u200B=1"'))
 assert.ok(csv.endsWith('\r\n'))
})
test('download filenames cannot carry path separators or guest-controlled extensions',()=>{
 assert.equal(guestExportFilename('../svadba.exe','catering',new Date('2026-12-15T10:00:00Z')),'yesday-svadbaexe-catering-2026-12-15.csv')
})
