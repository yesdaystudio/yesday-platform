import { hasActivePremiumPackage } from './publicWedding.mjs'

export const GALLERY_LIMIT = 100
export const GALLERY_MAX_BYTES = 2 * 1024 * 1024
export const GALLERY_BUCKET = 'wedding-gallery'

export function canUseGallery(project) {
  return hasActivePremiumPackage(project)
}

export function galleryText(value, max) {
  return String(value || '').trim().slice(0, max)
}

export function isGalleryJpeg(bytes) {
  return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
}

export function validGalleryOrder(ids, existing) {
  return Array.isArray(ids) && ids.length === existing.length
    && new Set(ids).size === ids.length && ids.every(id => existing.includes(id))
}

export function normalizeGalleryUrl(value) {
  if(typeof value !== 'string') return ''
  const input=value.trim()
  if(!input || input.length>2000 || /[\u0000-\u0020\u007f]/.test(input)) return ''
  try {
    const url=new URL(input)
    if(url.protocol!=='https:' || url.username || url.password || !url.hostname.includes('.') || url.hostname.endsWith('.localhost')) return ''
    if(url.port && url.port!=='443') return ''
    // Cloud albums should not point at local machines or raw network addresses.
    if(/^\d+(?:\.\d+){3}$/.test(url.hostname) || url.hostname.startsWith('[')) return ''
    return url.href
  } catch { return '' }
}

export function hasPublishedGallery(gallery) {
  if(gallery?.published !== true) return false
  return gallery.source==='external'
    ? Boolean(normalizeGalleryUrl(gallery.externalUrl))
    : Array.isArray(gallery.photos) && gallery.photos.length>0
}
