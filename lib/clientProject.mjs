import {servicePhase,hasPaidService} from './serviceAccess.mjs'
// A retired wedding must never hide another active project belonging to the account.
export function preferredClientProject(projects,now=new Date()) {
 const rank=p=>hasPaidService(p) && servicePhase(p,now)==='active' ? 0 : hasPaidService(p) && servicePhase(p,now)==='export' ? 1 : p.service_purged_at ? 3 : 2
 return (Array.isArray(projects) ? projects : []).filter(p=>p && typeof p.slug==='string' && p.payment_status==='paid')
  .sort((a,b)=>rank(a)-rank(b) || (Date.parse(b.created_at) || 0)-(Date.parse(a.created_at) || 0))[0] || null
}
