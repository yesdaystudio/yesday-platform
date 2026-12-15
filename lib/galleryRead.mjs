import {canReadServiceArchive} from './serviceAccess.mjs'
import {canUseGallery,GALLERY_BUCKET,normalizeGalleryUrl} from './galleryRules.mjs'

export async function readWeddingGalleryRecord(db,project,{owner=false}={}) {
  if(owner ? !(canReadServiceArchive(project) && ['signature','atelier'].includes(project.package_type)) : !canUseGallery(project)) return null
  const {data:gallery,error}=await db.from('wedding_galleries').select('title,introduction,published,source,external_url').eq('project_id',project.id).maybeSingle()
  if(error) throw error
  if(!gallery || (!owner && !gallery.published)) return null
  if(gallery.source==='external') {
    const externalUrl=normalizeGalleryUrl(gallery.external_url)
    if(!owner && !externalUrl) return null
    return {title:gallery.title,introduction:gallery.introduction,published:gallery.published,source:'external',externalUrl,photos:[]}
  }
  // Compatibility only; new uploads are disabled by both API and database.
  const {data:photos,error:photoError}=await db.from('wedding_gallery_photos').select('id,storage_path,caption,sort_order').eq('project_id',project.id).order('sort_order').order('created_at')
  if(photoError) throw photoError
  if(!photos.length) return {title:gallery.title,introduction:gallery.introduction,published:gallery.published,source:'hosted',photos:[]}
  const {data:signed,error:signError}=await db.storage.from(GALLERY_BUCKET).createSignedUrls(photos.map(photo=>photo.storage_path),3600)
  if(signError || !signed || signed.some(item=>!item.signedUrl)) throw signError || new Error('Gallery signing failed')
  return {title:gallery.title,introduction:gallery.introduction,published:gallery.published,source:'hosted',photos:photos.map((photo,index)=>({id:photo.id,caption:photo.caption,url:signed[index].signedUrl}))}
}
