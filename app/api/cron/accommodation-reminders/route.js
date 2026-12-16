import {runScheduledServicePurge} from '../../../../lib/service/purge'
import {runScheduledServiceNotices} from '../../../../lib/service/notices'
import {runAccommodationReminders} from '../../../../lib/accommodation/reminders'
import {getSupabaseAdmin} from '../../../../lib/supabaseAdmin'
import {createMaintenanceHandler} from '../../../../lib/maintenanceApi.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const maxDuration=60
export const GET=createMaintenanceHandler({
 getDb:getSupabaseAdmin,
 secret:process.env.CRON_SECRET,
 runAccommodation:()=>runAccommodationReminders({now:new Date(),siteUrl:process.env.NEXT_PUBLIC_SITE_URL}),
 runNotices:runScheduledServiceNotices,
 runPurge:runScheduledServicePurge,
})
