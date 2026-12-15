// Civil dates are authoritative: twelve calendar months, not 365 days.
// A displayed "until" date includes the whole day in Europe/Bratislava.
export const SERVICE_TIMEZONE = 'Europe/Bratislava'
export function calculateServiceSchedule(value) {
  const parsed=parseDate(value)
  if(!parsed || parsed.year>=9999) return null
  const year=parsed.year+1
  const day=Math.min(parsed.day,new Date(Date.UTC(year,parsed.month,0)).getUTCDate())
  const end=new Date(Date.UTC(year,parsed.month-1,day))
  return {
    service_available_until:isoDate(end),
    service_notice_30_on:shiftDate(end,-30),
    service_notice_7_on:shiftDate(end,-7),
    service_export_until:shiftDate(end,30),
  }
}
function parseDate(value) {
  if(typeof value!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year,month,day]=value.split('-').map(Number)
  if(year<1000 || month<1 || month>12 || day<1 || day>31) return null
  const date=new Date(Date.UTC(year,month-1,day))
  return isoDate(date)===value ? {year,month,day} : null
}
function isoDate(date) {return date.toISOString().slice(0,10)}
function shiftDate(date,days) {const result=new Date(date);result.setUTCDate(result.getUTCDate()+days);return isoDate(result)}
export function formatServiceDate(value) {
  if(!parseDate(value)) return 'Dátum nie je určený'
  return new Intl.DateTimeFormat('sk-SK',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${value}T12:00:00Z`))
}
