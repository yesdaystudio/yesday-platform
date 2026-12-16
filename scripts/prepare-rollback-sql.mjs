import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const withoutHeader=source=>source.replace(/^(?:\s|--[^\n]*(?:\n|$))*/,'')
export function assertRollbackTest(source) {
 const sql=withoutHeader(source).trim()
 if(!/^begin\s*;/i.test(sql) || !/rollback\s*;$/i.test(sql) || /^\s*commit\s*;/im.test(sql)) throw new Error('SQL test must start with BEGIN, end with ROLLBACK and contain no COMMIT')
 return sql
}
export function prepareRollbackSql(migration,test) {
 if(/^\s*(begin|commit|rollback)\s*;/im.test(migration)) throw new Error('Migration contains transaction control; review a transaction-free fragment first')
 const sql=assertRollbackTest(test).replace(/^begin\s*;/i,'').replace(/rollback\s*;$/i,'')
 return '-- Generated rollback-only validation. Never remove the transaction boundary.\nbegin;\n'+migration+'\n'+sql+'\nrollback;\n'
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
 const [migration,test]=process.argv.slice(2)
 if(!migration || !test) throw new Error('Usage: node scripts/prepare-rollback-sql.mjs migration.sql test.sql > /tmp/validation.sql')
 process.stdout.write(prepareRollbackSql(readFileSync(migration,'utf8'),readFileSync(test,'utf8')))
}
