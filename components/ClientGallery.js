'use client'

import {useEffect,useState} from 'react'
import supabase from '../lib/supabase'
import {normalizeGalleryUrl} from '../lib/galleryRules.mjs'
import styles from './WeddingGallery.module.css'

const EMPTY={title:'Spomienky na náš deň',introduction:'Ďakujeme, že ste boli súčasťou nášho dňa.',published:false,externalUrl:'',source:'external'}
export default function ClientGallery({slug}) {
  const [gallery,setGallery]=useState(EMPTY)
  const [loading,setLoading]=useState(true)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [message,setMessage]=useState('')
  async function request(options={}) {
    const {data}=await supabase.auth.getSession()
    if(!data.session) throw new Error('Prihláste sa znovu, prosím.')
    const response=await fetch(`/api/gallery/${encodeURIComponent(slug)}`,{...options,headers:{Authorization:`Bearer ${data.session.access_token}`,'Content-Type':'application/json'},cache:'no-store'})
    const body=await response.json().catch(()=>({}))
    if(!response.ok) throw new Error(body.error || 'Nastavenia galérie sa nepodarilo načítať alebo uložiť.')
    return body
  }
  useEffect(()=> {
    let cancelled=false
    setLoading(true);setError('');setMessage('')
    request().then(body=>{if(!cancelled)setGallery(body.gallery || EMPTY)})
      .catch(err=>{if(!cancelled)setError(err.message)})
      .finally(()=>{if(!cancelled)setLoading(false)})
    return ()=>{cancelled=true}
  },[slug])
  async function save(event) {
    event.preventDefault()
    if(busy) return
    const url=normalizeGalleryUrl(gallery.externalUrl)
    if((gallery.externalUrl && !url) || (gallery.published && !url)) {setError('Vložte platný HTTPS odkaz na zdieľaný album.');return}
    setBusy(true);setError('');setMessage('')
    try {
      await request({method:'POST',body:JSON.stringify({action:'settings',title:gallery.title,introduction:gallery.introduction,published:gallery.published,externalUrl:url})})
      const body=await request();setGallery(body.gallery || EMPTY)
      setMessage(gallery.published ? 'Odkaz na fotogalériu je zverejnený na vašom svadobnom webe.' : 'Nastavenia sú uložené. Tlačidlo fotogalérie je pre hostí skryté.')
    } catch(err) {setError(err.message)}
    finally {setBusy(false)}
  }
  if(loading) return <p role="status">Načítavam galériu…</p>
  const preview=normalizeGalleryUrl(gallery.externalUrl)
  return <section className={styles.manager}>
    <p className={styles.eyebrow}>Po svadbe</p><h2>Vaše spoločné spomienky</h2>
    <p>Fotografie nahrajte do svojho cloudového albumu. Sem vložte jeho zdieľaný odkaz — hostia si ho otvoria z vášho svadobného webu aj cez pôvodný QR kód.</p>
    {error ? <p role="alert" className={styles.error}>{error}</p> : null}
    {message ? <p role="status">{message}</p> : null}
    <form className={styles.settings} onSubmit={save}>
      <label>Názov galérie<input maxLength={100} required value={gallery.title} disabled={busy} onChange={event=>setGallery({...gallery,title:event.target.value})} /></label>
      <label>Úvodný text<textarea maxLength={600} rows={3} value={gallery.introduction} disabled={busy} onChange={event=>setGallery({...gallery,introduction:event.target.value})} /></label>
      <label>Odkaz na zdieľaný album<input type="url" inputMode="url" maxLength={2000} placeholder="https://…" value={gallery.externalUrl || ''} disabled={busy} onChange={event=>setGallery({...gallery,externalUrl:event.target.value})} aria-describedby="gallery-sharing-help" /></label>
      {preview ? <a href={preview} target="_blank" rel="noopener noreferrer" className={styles.previewLink}>Otvoriť album na kontrolu ↗</a> : null}
      <label className={styles.checkbox}><input type="checkbox" checked={gallery.published} disabled={busy} onChange={event=>setGallery({...gallery,published:event.target.checked})} />Zobraziť fotogalériu na svadobnom webe</label>
      <p className={styles.hint} id="gallery-sharing-help">Skontrolujte odkaz v súkromnom okne prehliadača. Nastavte prístup pre hostí podľa pravidiel svojho úložiska. Po zverejnení bude odkaz dostupný návštevníkom vášho svadobného webu a môžu ho ďalej zdieľať.</p>
      <button type="submit" disabled={busy}>{busy ? 'Ukladám…' : 'Uložiť nastavenia'}</button>
    </form>
    <div className={styles.instructions}>
      <h3>Ako pripraviť album</h3>
      <ol><li>Vo svojom úložisku vytvorte album alebo priečinok a nahrajte fotografie.</li><li>Zapnite zdieľanie s hosťami a skopírujte odkaz na album, nie adresu svojho účtu.</li><li>Odkaz vložte vyššie, skontrolujte ho a zapnite zobrazenie fotogalérie.</li></ol>
      <p className={styles.hint}>Môžete použiť napríklad Google Fotky alebo zdieľaný priečinok na Google Disku. Úložisko, prípadné poplatky, fotografie a nastavenie prístupu spravujete vo vlastnom účte. YesDay fotografie nesťahuje ani nezálohuje; ukladá iba odkaz.</p>
    </div>
  </section>
}
