import {calculateServiceSchedule,formatServiceDate} from '../lib/serviceSchedule.mjs'

export default function ServiceScheduleSummary({weddingDate,savedProject,demo=false}) {
  const preview=demo || weddingDate!==String(savedProject?.wedding_date || '')
  const schedule=preview ? calculateServiceSchedule(weddingDate) : savedProject?.service_schedule_revision ? savedProject : null
  if(!schedule?.service_available_until) return null
  const gallery=['signature','atelier'].includes(String(savedProject?.package_type || '').toLowerCase())
  return <aside aria-label="Dostupnosť služby" style={{padding:'18px 20px',border:'1px solid #ded3c6',background:'#faf7f1',color:'#59483c',fontSize:'13px',lineHeight:1.6}}>
    <p style={{margin:'0 0 10px',fontWeight:600}}>{preview ? 'Dostupnosť podľa zvoleného dátumu' : 'Uložené termíny dostupnosti'}</p>
    <dl style={{display:'grid',gap:'8px',margin:0}}>
      <div><dt>{gallery ? 'Web a odkaz na fotogalériu do' : 'Web do'}</dt><dd style={{margin:0}}>{formatServiceDate(schedule.service_available_until)}</dd></div>
      <div><dt>Plánované upozornenia pred skončením</dt><dd style={{margin:0}}>{formatServiceDate(schedule.service_notice_30_on)} a {formatServiceDate(schedule.service_notice_7_on)}</dd></div>
      <div><dt>Stiahnutie obsahu z klientskej zóny do</dt><dd style={{margin:0}}>{formatServiceDate(schedule.service_export_until)}</dd></div>
    </dl>
    <p style={{margin:'12px 0 0',fontSize:'12px'}}>Zmena dátumu je bez príplatku. Termíny platia do konca uvedeného dňa v čase Europe/Bratislava.{preview && !demo ? ' Nové termíny sa potvrdia uložením zmien.' : ''}</p>
  </aside>
}
