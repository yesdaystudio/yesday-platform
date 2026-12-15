'use client'

import { useId, useMemo, useState } from 'react'
import { buildGuestExport, guestExportFilename, GUEST_EXPORT_PROFILES } from '../lib/guestExport.mjs'
import styles from './GuestExport.module.css'

export default function GuestExport({ responses, packageType, slug, allResponses=false }) {
  const id=useId()
  const [profile,setProfile]=useState('guests')
  const [includeContacts,setIncludeContacts]=useState(false)
  const [includeAllergies,setIncludeAllergies]=useState(false)
  const [message,setMessage]=useState('')
  const premium=['signature','atelier'].includes(packageType)
  const selectedProfile=!premium && ['accommodation','transport'].includes(profile) ? 'guests' : profile
  const file=useMemo(()=>buildGuestExport(responses,{profile:selectedProfile,packageType,includeContacts,includeAllergies}),[responses,selectedProfile,packageType,includeContacts,includeAllergies])

  function download() {
    setMessage('')
    try {
      const url=URL.createObjectURL(new Blob([file.csv],{type:'text/csv;charset=utf-8'}))
      const link=document.createElement('a')
      link.href=url
      link.download=guestExportFilename(slug,file.profile)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(()=>URL.revokeObjectURL(url),1000)
      setMessage('Prehľad je pripravený na stiahnutie.')
    } catch { setMessage('Prehľad sa nepodarilo stiahnuť. Skúste to znova.') }
  }

  return <details className={styles.panel}>
    <summary>Stiahnuť prehľad hostí</summary>
    <div className={styles.content}>
      <p>Prehľad otvoríte v Exceli alebo Google Sheets. {allResponses ? 'Prehľad obsahuje všetky uložené odpovede.' : 'Použije sa aktuálny výber podľa vyhľadávania a filtra vyššie.'}</p>
      <label className={styles.field} htmlFor={`${id}-profile`}>Čo chcete pripraviť?
        <select id={`${id}-profile`} value={selectedProfile} onChange={event=>{setProfile(event.target.value);setMessage('')}}>
          {GUEST_EXPORT_PROFILES.filter(item=>!item.premium || premium).map(item=><option key={item.key} value={item.key}>{item.label}</option>)}
        </select>
      </label>
      {selectedProfile!=='catering' ? <label className={styles.check}><input type="checkbox" checked={includeContacts} onChange={event=>setIncludeContacts(event.target.checked)} />Pridať e-maily a telefónne čísla</label> : null}
      {selectedProfile==='guests' || selectedProfile==='catering' ? <label className={styles.check}><input type="checkbox" checked={includeAllergies} onChange={event=>setIncludeAllergies(event.target.checked)} />Pridať uvedené alergie</label> : null}
      <p className={styles.hint}>{selectedProfile==='guests' ? 'Jeden riadok predstavuje jedného hosťa. Pri odmietnutí sa uvedie iba odpovedajúca skupina.' : 'Tento prehľad obsahuje iba hostí, ktorí potvrdili účasť.'} Kontakty a alergie sa bez vášho výberu nepridávajú.</p>
      <button type="button" onClick={download} disabled={!file.rows.length}>Stiahnuť CSV · {file.rows.length} {file.rows.length===1 ? 'riadok' : file.rows.length>=2 && file.rows.length<=4 ? 'riadky' : 'riadkov'}</button>
      {!file.rows.length ? <p className={styles.hint}>V aktuálnom výbere nie sú údaje pre tento prehľad.</p> : null}
      <p className={styles.status} role="status">{message}</p>
    </div>
  </details>
}
