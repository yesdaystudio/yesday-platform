import {getSupabaseAdmin} from '../../../../lib/supabaseAdmin'
import {createServiceArchiveHandler} from '../../../../lib/serviceArchive.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const GET=createServiceArchiveHandler({getSupabaseAdmin})
