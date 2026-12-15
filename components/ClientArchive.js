'use client'
import {useEffect,useState} from 'react'
import supabase from '../lib/supabase'
import {formatServiceDate} from '../lib/serviceSchedule.mjs'
import {formatServiceArchiveText} from '../lib/serviceArchive.mjs'
import styles from './ClientArchive.module.css'
import GuestExport from './GuestExport'

export default function ClientArchive({slug,project,children}) {
  const [data,setData]=useState(null)
  const [error,setError]=useState('')
  const [attempt,setAttempt]=useState(0)
  useEffect(()=>{
    let cancelled=false
    setData(null);setError('')
    async function load() {
      try {
        const {data:session}=await supabase.auth.getSession()
        if(!session.session) throw new Error('Prihláste sa znovu, prosím.')
        const response=await fetch(`/api/archive/${encodeURIComponent(slug)}`,{headers:{Authorization:`Bearer ${session.session.access_token}`},cache:'no-store'})
        const body=await response.json()
        if(!response.ok) throw new Error(body.error || 'Obsah sa nepodarilo načítať.')
        if(!cancelled) setData(body)
      } catch(err) {if(!cancelled)setError(err.message)}
    }
    load();return ()=>{cancelled=true}
  },[slug,attempt])
  return <ServiceArchivePanel slug={slug} project={project} data={data} error={error} onRetry={()=>setAttempt(attempt+1)}>{children}</ServiceArchivePanel>
}

export function ServiceArchivePanel({slug,project,data,error='',onRetry,children}) {
  const [message,setMessage]=useState('')
  function download(structured=false) {
    setMessage('')
    try {
    const url=URL.createObjectURL(new Blob([structured ? JSON.stringify(data.archive,null,2) : formatServiceArchiveText(data.archive)],{type:structured ? 'application/json;charset=utf-8' : 'text/plain;charset=utf-8'}))
    const link=document.createElement('a');link.href=url
    link.download=`yesday-${String(slug).replace(/[^a-z0-9-]/gi,'').slice(0,80)}-obsah.${structured ? 'json' : 'txt'}`
    document.body.appendChild(link);link.click();link.remove()
    window.setTimeout(()=>URL.revokeObjectURL(url),1000)
    setMessage('Súbor je pripravený na stiahnutie.')
    } catch {setMessage('Súbor sa nepodarilo stiahnuť. Skúste to znovu.')}
  }
  return <section className={styles.panel}>
    <div><h2>Váš obsah na stiahnutie</h2><p>Verejná dostupnosť svadobného webu sa skončila. Do {formatServiceDate(project.service_export_until)} si môžete stiahnuť texty, program, tlačoviny a prehľady hostí. Údaje sú teraz dostupné iba na čítanie.</p><p>Fotografie zostávajú vo vašom vlastnom albume. Jeho zdieľanie a dostupnosť spravujete u svojho poskytovateľa.</p></div>
    {error ? <div role="alert"><p>{error}</p><button onClick={onRetry}>Skúsiť znova</button></div> : !data ? <p role="status">Pripravujem obsah…</p> : <>
      <div><button onClick={()=>download()}>Stiahnuť texty a program</button><p style={{fontSize:13}}>Textový súbor otvoríte v bežnom textovom editore. Obsahuje vaše texty, program a odkaz na album.</p><details><summary>Údaje pre vlastný archív</summary><p>Texty a nastavenia vzhľadu si môžete uložiť aj v štruktúrovanom formáte JSON. Nejde o funkčný web.</p><button onClick={()=>download(true)}>Stiahnuť údaje JSON</button></details></div>
      <p role="status">{message}</p>
      <GuestExport responses={data.responses} packageType={project.package_type} slug={slug} allResponses />
      <div><h3>Vaše tlačoviny</h3>{children}</div>
    </>}
  </section>
}
