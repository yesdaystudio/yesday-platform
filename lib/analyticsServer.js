import 'server-only'
import {getSupabaseAdmin} from './supabaseAdmin'
import {getRequestProtection} from './serverRequestProtection'
import {createMarketingAnalytics,analyticsConfigured} from './analyticsApi.mjs'
export const marketingAnalytics=createMarketingAnalytics({getDb:getSupabaseAdmin,getProtection:getRequestProtection})
export const marketingAnalyticsEnabled=()=>analyticsConfigured(process.env)
