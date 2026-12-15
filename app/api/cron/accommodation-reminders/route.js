import {runScheduledServiceNotices} from '../../../../lib/service/notices'
import { runAccommodationReminders } from '../../../../lib/accommodation/reminders'
import { getSupabaseAdmin } from '../../../../lib/supabaseAdmin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(request) {
  const cronSecret = String(process.env.CRON_SECRET || '').trim()
  const authorization = request.headers.get('authorization')
  if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { error: cleanupError } = await getSupabaseAdmin().rpc('cleanup_request_protection')
    if (cleanupError) console.error('[request-protection] Scheduled cleanup failed', cleanupError.code || 'unknown')
    const result = await runAccommodationReminders({
      now: new Date(),
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
    })
    let serviceNotices
    try { serviceNotices=await runScheduledServiceNotices() }
    catch(error) {console.error('[service-notices] Cron failed',error.code || error.name || 'unknown');return Response.json({ok:false,...result,error:'Service notice job failed'},{status:500})}
    return Response.json({ ok: true, ...result, service_notices:serviceNotices })
  } catch (error) {
    console.error('[accommodation-reminders] Cron failed', error)
    return Response.json({ error: 'Accommodation reminder job failed' }, { status: 500 })
  }
}
