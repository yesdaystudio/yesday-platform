export async function runServicePurge({db,enabled=false}) {
 const result={enabled,purged:0,needs_review:0,skipped:0}
 if(!enabled) return result
 const due=await db.rpc('due_service_purges')
 if(due.error) throw due.error
 const deadline=Date.now()+15000
 for(const task of due.data || []) {
  if(Date.now()>deadline) break
  let response
  try {response=await db.rpc('purge_wedding_content',{p_project:task.project_id,p_revision:task.revision,p_export_end:task.export_end})} catch {response={error:{code:'transport_failure'}}}
  const {data,error}=response
  if(error) {
   result.needs_review++
   try {
   const noted=await db.rpc('note_service_purge_failure',{p_project:task.project_id,p_revision:task.revision,p_export_end:task.export_end})
   if(noted.error) console.error('[service-purge] Failure audit unavailable',noted.error.code || 'unknown')
   } catch {console.error('[service-purge] Failure audit unavailable','transport_failure')}
   continue
  }
  if(data?.status==='completed')result.purged++
  else if(['disabled','skipped','already_completed'].includes(data?.status))result.skipped++
  else result.needs_review++
 }
 return result
}
