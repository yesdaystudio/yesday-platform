import 'server-only'
import {getSupabaseAdmin} from '../supabaseAdmin'
import {runServicePurge} from '../servicePurge.mjs'
export function runScheduledServicePurge() {return runServicePurge({db:getSupabaseAdmin(),enabled:process.env.SERVICE_PURGE_ENABLED==='true'})}
