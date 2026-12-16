import {timingSafeEqual} from 'node:crypto'
export function cronAuthorized(request,secret) {
  const expected=Buffer.from(`Bearer ${String(secret || '').trim()}`)
  const actual=Buffer.from(request.headers.get('authorization') || '')
  return Boolean(String(secret || '').trim()) && actual.length===expected.length && timingSafeEqual(actual,expected)
}
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
const allowedCounts=new Set(['due_projects','eligible_guests','accepted','failed','needs_review','skipped_test_projects','skipped_date_confirmation','claimed','purged','skipped'])
export function maintenanceCounts(value) {
  return Object.fromEntries(Object.entries(value || {}).filter(([key,n])=>allowedCounts.has(key) && Number.isSafeInteger(n) && n>=0))
}
export function summarizeMaintenanceHealth(raw,{now=new Date(),noticesEnabled=false,purgeEnabled=false}={}) {
  const last=raw?.last_run || null
  const warnings=[]
  if(!last) warnings.push('no_recorded_run')
  else {
    const started=Date.parse(last.started_at)
    if(!Number.isFinite(started) || new Date(now).getTime()-started>36*3600000) warnings.push('daily_job_overdue')
    if(last.status==='failed' || last.status==='attention') warnings.push('last_run_requires_attention')
  }
  for(const key of ['stale_running','onboarding_attention','accommodation_attention']) if(Number(raw?.[key])>0) warnings.push(key)
  if(noticesEnabled) for(const key of ['service_notice_review','service_notice_overdue']) if(Number(raw?.[key])>0) warnings.push(key)
  if(purgeEnabled && raw?.purge_enabled) for(const key of ['purge_review','purge_overdue']) if(Number(raw?.[key])>0) warnings.push(key)
  return {ok:warnings.length===0,warnings,last_run:last,counts:Object.fromEntries(['stale_running','onboarding_attention','accommodation_attention','service_notice_review','service_notice_overdue','purge_review','purge_overdue','purge_held'].map(key=>[key,Number(raw?.[key]) || 0])),service_notices_enabled:noticesEnabled,service_purge_enabled:Boolean(purgeEnabled && raw?.purge_enabled)}
}
export function createMaintenanceHandler({getDb,runAccommodation,runNotices,runPurge=async()=>({enabled:false}),secret,log=console.error}) {
  return async function GET(request) {
    if(!cronAuthorized(request,secret)) return reply({error:'Unauthorized'},401)
    let db,id
    try {
      db=getDb()
      const started=await db.from('maintenance_runs').insert({job:'daily_maintenance'}).select('id').single()
      if(started.error || !started.data?.id) throw new Error('Run audit unavailable')
      id=started.data.id
      const counts={};let attention=false
      for(const name of ['cleanup_request_protection','cleanup_maintenance_runs','cleanup_marketing_analytics']) {
        const result=await db.rpc(name)
        if(result.error) {attention=true;log('[maintenance] Cleanup failed',name)}
      }
      // Independent jobs: one failure must not silently prevent the other job.
      for(const [name,work] of [['accommodation',runAccommodation],['service_notices',runNotices],['service_purge',runPurge]]) {
        try {
          const result=await work()
          counts[name]=maintenanceCounts(result)
          if(Number(result.failed)>0 || Number(result.needs_review)>0) attention=true
        } catch {attention=true;counts[name]={failed:1};log('[maintenance] Job failed',name)}
      }
      const saved=await db.from('maintenance_runs').update({status:attention ? 'attention' : 'succeeded',finished_at:new Date().toISOString(),counts}).eq('id',id)
      if(saved.error) throw saved.error
      return reply({ok:!attention,...counts},attention ? 503 : 200)
    } catch {
      log('[maintenance] Run could not be completed')
      if(db && id) await db.from('maintenance_runs').update({status:'failed',finished_at:new Date().toISOString()}).eq('id',id).then(()=>{},()=>{})
      return reply({error:'Daily maintenance requires review'},503)
    }
  }
}
export function createMaintenanceHealthHandler({getDb,secret,noticesEnabled=false,purgeEnabled=false,now=()=>new Date()}) {
  return async function GET(request) {
    if(!cronAuthorized(request,secret)) return reply({error:'Unauthorized'},401)
    try {
      const {data,error}=await getDb().rpc('maintenance_health')
      if(error) throw error
      const result=summarizeMaintenanceHealth(data,{now:now(),noticesEnabled,purgeEnabled})
      return reply(result,result.ok ? 200 : 503)
    } catch {return reply({error:'Operational health unavailable'},503)}
  }
}
