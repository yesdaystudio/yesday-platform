const MENU_LABELS = { meat:'Mäsové', vegetarian:'Vegetariánske', vegan:'Vegánske', child:'Detské', other:'Iné' }
export const GUEST_EXPORT_PROFILES = [
  { key:'guests', label:'Prehľad hostí' },
  { key:'catering', label:'Pre catering' },
  { key:'accommodation', label:'Pre ubytovanie', premium:true },
  { key:'transport', label:'Pre dopravu', premium:true },
]
const text = value => typeof value === 'string' ? value : ''
const count = value => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Math.min(Number(value),100) : 0
const groupName = row => text(row.family_name) || text(row.guest_name)
function people(row) {
  const stored = Array.isArray(row.people) ? row.people : []
  const adults = count(row.adults_count), children = count(row.children_count)
  const size = row.attending === 'yes' ? Math.max(adults+children,stored.length,1) : 1
  return Array.from({length:size},(_,index)=> {
    const person = row.attending === 'yes' ? stored[index] || {} : {}
    return {
      name:text(person.name) || (index===0 ? text(row.guest_name) : 'Neuvedené meno'),
      type:row.attending !== 'yes' ? '' : person.type === 'child' ? 'Dieťa' : person.type === 'adult' ? 'Dospelý' : index < adults ? 'Dospelý' : 'Dieťa',
      menu:MENU_LABELS[person.menu] || text(person.menu),
      allergies:text(person.allergies),
    }
  })
}
function transport(row) {
  const details = [row.transport,row.transport_note,row.transport_details,
    ...(Array.isArray(row.people) ? row.people.map(person=>person?.transport_request) : [])]
    .find(value=>typeof value==='string' && value.trim())
  return details || (row.transport === true || row.transport_needed === true || row.wants_transport === true ? 'Áno' : '')
}

// Only explicit fields enter the file. Tokens, IDs and internal notes stay out.
export function buildGuestExport(responses, {profile='guests', packageType='essential', includeContacts=false, includeAllergies=false}={}) {
  const premium=['signature','atelier'].includes(String(packageType).toLowerCase().trim())
  const selected=GUEST_EXPORT_PROFILES.find(item=>item.key===profile)
  if(!selected || (selected.premium && !premium)) throw new Error('Tento typ prehľadu nie je dostupný.')
  const source=(Array.isArray(responses) ? responses : []).filter(row=>row && typeof row==='object')
  let headers, rows
  if(profile==='guests' || profile==='catering') {
    const contacts=includeContacts && profile==='guests'
    headers=['Rodina / skupina','Meno hosťa','Účasť','Dospelý / dieťa','Menu',...(includeAllergies ? ['Uvedené alergie'] : []),...(contacts ? ['E-mail skupiny','Telefón skupiny'] : [])]
    rows=source.filter(row=>profile!=='catering' || row.attending==='yes').flatMap(row=>people(row).map(person=>[
      groupName(row),person.name,row.attending==='yes' ? 'Príde' : row.attending==='no' ? 'Nepríde' : 'Neuvedené',person.type,person.menu,
      ...(includeAllergies ? [person.allergies] : []),...(contacts ? [text(row.contact_email),text(row.contact_phone)] : []),
    ]))
  } else {
    const accommodation=profile==='accommodation'
    headers=['Rodina / skupina','Mená hostí','Dospelí','Deti',...(accommodation ? ['Hotel / ubytovanie','Izba'] : ['Požiadavka na dopravu']),...(includeContacts ? ['E-mail skupiny','Telefón skupiny'] : [])]
    rows=source.filter(row=>row.attending==='yes' && (accommodation ? row.needs_accommodation===true : Boolean(transport(row)))).map(row=>[
      groupName(row),people(row).map(person=>person.name).join(', '),count(row.adults_count),count(row.children_count),
      ...(accommodation ? [text(row.accommodation_hotel),text(row.accommodation_room)] : [transport(row)]),
      ...(includeContacts ? [text(row.contact_email),text(row.contact_phone)] : []),
    ])
  }
  return { headers, rows, csv:serializeGuestCsv([headers,...rows]), profile }
}

export function serializeGuestCsv(rows) {
  const cell=value=> {
    let clean=String(value ?? '').replace(/\u0000/g,'')
    // Quoting alone does not stop spreadsheet formulas in guest-supplied values.
    if(/^[\s\u200B-\u200F\uFEFF]*[=+\-@]/u.test(clean) || /^[\t\r\n]/.test(clean)) clean="'"+clean
    return '"'+clean.replace(/"/g,'""')+'"'
  }
  return '\uFEFF'+rows.map(row=>row.map(cell).join(';')).join('\r\n')+'\r\n'
}

export function guestExportFilename(slug, profile, date=new Date()) {
  const safe=String(slug || 'svadba').toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,80) || 'svadba'
  const kind=GUEST_EXPORT_PROFILES.some(item=>item.key===profile) ? profile : 'guests'
  return `yesday-${safe}-${kind}-${date.toISOString().slice(0,10)}.csv`
}
