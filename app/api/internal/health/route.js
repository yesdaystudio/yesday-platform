import {getSupabaseAdmin} from '../../../../lib/supabaseAdmin'
import {createMaintenanceHealthHandler} from '../../../../lib/maintenanceApi.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const GET=createMaintenanceHealthHandler({getDb:getSupabaseAdmin,secret:process.env.CRON_SECRET,noticesEnabled:process.env.SERVICE_NOTICES_ENABLED==='true',purgeEnabled:process.env.SERVICE_PURGE_ENABLED==='true'})
