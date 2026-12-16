import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {assertRollbackTest,prepareRollbackSql} from '../scripts/prepare-rollback-sql.mjs'
test('every SQL fixture has its own outer transaction and rollback',()=>{
 const dir=new URL('./sql/',import.meta.url)
 for(const name of readdirSync(dir).filter(name=>name.endsWith('.sql'))) assert.doesNotThrow(()=>assertRollbackTest(readFileSync(new URL(name,dir),'utf8')),name)
})
test('unwrapped or committing SQL is rejected before it can reach a database',()=>{
 for(const sql of ['select 1;','begin; select 1;','begin;\ncommit;\nrollback;'])assert.throws(()=>assertRollbackTest(sql))
 assert.throws(()=>prepareRollbackSql('begin; select 1; commit;','begin; select 1; rollback;'))
 const sql=prepareRollbackSql('create table example(id int);','-- test\nbegin;\ninsert into example values(1);\nrollback;')
 assert.equal((sql.match(/^begin;/gm) || []).length,1);assert.ok(sql.trim().endsWith('rollback;'))
})
