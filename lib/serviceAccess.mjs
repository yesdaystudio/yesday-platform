// Stored boundaries are exclusive timestamps calculated by PostgreSQL in Bratislava time.
function beforeBoundary(value, now) {
  if (value == null) return true // No wedding date: never invent a deletion deadline.
  const boundary = Date.parse(value)
  const instant = new Date(now).getTime()
  return Number.isFinite(boundary) && Number.isFinite(instant) && instant < boundary
}
export function servicePhase(project, now = new Date()) {
  if (project?.service_purged_at) return 'ended'
  if (!project || !beforeBoundary(project.service_export_ends_at, now)) return 'ended'
  return beforeBoundary(project.service_ends_at, now) ? 'active' : 'export'
}
export function hasPaidService(project) {
  return project?.payment_status === 'paid' && project?.project_status === 'active'
}
export function canReadServiceArchive(project, now = new Date()) {
  return hasPaidService(project) && servicePhase(project, now) !== 'ended'
}
export const SERVICE_ACCESS_FIELDS = 'service_ends_at,service_export_ends_at,service_purged_at'
