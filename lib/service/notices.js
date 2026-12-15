import 'server-only'
import {getSupabaseAdmin} from '../supabaseAdmin'
import {sendTransactionalEmail,isTransactionalEmailConfigured} from '../email/sender'
import {runServiceNotices} from '../serviceNotices.mjs'
export function runScheduledServiceNotices() {
  return runServiceNotices({db:getSupabaseAdmin(),sendEmail:sendTransactionalEmail,siteUrl:process.env.NEXT_PUBLIC_SITE_URL,enabled:process.env.SERVICE_NOTICES_ENABLED==='true',configured:isTransactionalEmailConfigured()})
}
