import 'server-only'
import { getSupabaseAdmin } from './supabaseAdmin'
import { isPublicWedding, PUBLIC_PROJECT_FIELDS } from './publicWedding.mjs'

export async function findPublicWedding(slug) {
  const result = await getSupabaseAdmin().from('projects')
    .select([...PUBLIC_PROJECT_FIELDS, 'package_type', 'payment_status', 'project_status', 'service_ends_at', 'service_export_ends_at','service_purged_at'].join(','))
    .eq('slug', slug).eq('payment_status', 'paid').eq('project_status', 'active').maybeSingle()
  return {...result, data: isPublicWedding(result.data) ? result.data : null}
}
