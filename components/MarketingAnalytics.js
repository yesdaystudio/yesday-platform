'use client'
import {useEffect,useState} from 'react'
import {analyticsPath} from '../lib/analyticsRules.mjs'
import {setMarketingAnalyticsEnabled,readMarketingConsent,chooseMarketingConsent,trackMarketing,ANALYTICS_READY_EVENT} from '../lib/analyticsClient.mjs'
import styles from './MarketingAnalytics.module.css'
export default function MarketingAnalytics({enabled}) {
 const [active,setActive]=useState(false),[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('')
 useEffect(()=>{
  if(!enabled || window.self!==window.top || !analyticsPath(window.location.pathname)) return
  setActive(true)
  setMarketingAnalyticsEnabled(true)
  const consent=readMarketingConsent()
  setOpen(!consent)
  if(consent?.revocationToken) chooseMarketingConsent(false).catch(()=>setOpen(true))
  let pricingSeen=false,pricingVisible=false
  function pricing() {if(pricingVisible && !pricingSeen) pricingSeen=trackMarketing('pricing_viewed',{page:analyticsPath(window.location.pathname)})}
  function viewed() {
   const width=window.innerWidth
   let source='direct'
   try {
    const utm=new URLSearchParams(window.location.search).get('utm_source')?.toLowerCase()
    const referrer=document.referrer ? new URL(document.referrer).hostname : ''
    const candidate=utm || referrer
    if(candidate) source=['instagram','facebook','google','pinterest'].find(key=>candidate.includes(key)) || 'other'
   } catch {}
   trackMarketing('marketing_page_viewed',{page:analyticsPath(window.location.pathname),device:width<768 ? 'mobile' : width<1024 ? 'tablet' : 'desktop',source})
   pricing()
  }
  function click(event) {
   const element=event.target.closest?.('[data-design-preview]')
   if(element) trackMarketing('design_preview_opened',{design:element.dataset.designPreview,placement:element.dataset.analyticsPlacement || 'gallery'})
  }
  const target=document.getElementById('cennik')
  const observer=target ? new IntersectionObserver(entries=>{pricingVisible=entries.some(entry=>entry.isIntersecting && entry.intersectionRatio>=.15);pricing()},{threshold:.15}) : null
  if(target)observer.observe(target)
  viewed();window.addEventListener(ANALYTICS_READY_EVENT,viewed);document.addEventListener('click',click)
  return ()=>{setMarketingAnalyticsEnabled(false);observer?.disconnect();window.removeEventListener(ANALYTICS_READY_EVENT,viewed);document.removeEventListener('click',click)}
 },[enabled])
 async function choose(value) {
  setBusy(true);setError('')
  try {await chooseMarketingConsent(value);setOpen(false)} catch(err) {setError(err.message)} finally {setBusy(false)}
 }
 if(!enabled || !active) return null
 return <><button type="button" className={styles.preferences} onClick={()=>setOpen(true)}>Nastavenia merania</button>{open ? <aside className={styles.panel} aria-label="Voliteľné meranie návštevnosti">
  <h2>Pomôžete nám zlepšiť YesDay?</h2><p>S vaším súhlasom meriame návštevy, výber šablón a kroky k nákupu cez PostHog v EÚ. Používame náhodný identifikátor; neposielame obsah formulárov, mená ani údaje hostí. Voľbu si zapamätáme na 180 dní a môžete ju kedykoľvek zmeniť.</p>
  <div className={styles.actions}><button disabled={busy} onClick={()=>choose(false)}>Odmietnuť meranie</button><button disabled={busy} onClick={()=>choose(true)}>Povoliť meranie</button></div>{error ? <p role="alert">{error}</p> : null}
 </aside> : null}</>
}
