import 'server-only'
import {getSupabaseAdmin} from './supabaseAdmin'
import {readWeddingGalleryRecord} from './galleryRead.mjs'

export function readWeddingGallery(project,options={}) {
  return readWeddingGalleryRecord(getSupabaseAdmin(),project,options)
}
