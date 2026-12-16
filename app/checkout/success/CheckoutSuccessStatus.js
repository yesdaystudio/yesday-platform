'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function CheckoutSuccessStatus({ sessionId }) {
  const [checkAgain, setCheckAgain] = useState(0)
  const [state, setState] = useState({ status: sessionId ? 'loading' : 'error' })

  useEffect(() => {
    if (!sessionId) return
    let active = true
    let retryTimer

    async function completeCheckout(attempt = 0) {
      try {
        const response = await fetch('/api/checkout/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session_id: sessionId }),
        })
        const data = await response.json()
        if (!active) return

        if (response.ok && data.ready) {
          setState({ status: 'ready', ...data })
        } else if (data.retired) {
          setState({status:'retired'})
        } else if (response.status === 410 && data.expired) {
          setState({ status: 'expired' })
        } else if (response.status === 202) {
          setState({ status: 'pending', processing: Boolean(data.processing), polling: attempt < 9 })
          if (attempt < 9) {
            retryTimer = window.setTimeout(() => completeCheckout(attempt + 1), 1500)
          }
        } else {
          setState({ status: 'error' })
        }
      } catch {
        if (active) setState({ status: 'error' })
      }
    }

    completeCheckout()
    return () => {
      active = false
      window.clearTimeout(retryTimer)
    }
  }, [sessionId, checkAgain])

  function retry() { setState({ status: 'loading' }); setCheckAgain(value => value + 1) }

  if (state.status === 'loading') {
    return <p style={bodyStyle}>Platbu overujeme a pripravujeme vašu klientsku zónu…</p>
  }

  if (state.status === 'pending') {
    return <>
      <p role="status" style={bodyStyle}>{state.processing ? 'Platba je potvrdená. Dokončujeme prípravu vašej klientskej zóny.' : 'Platba ešte čaká na potvrdenie.'} Platbu neopakujte.</p>
      {!state.polling ? <><button type="button" onClick={retry} style={buttonStyle}>Znovu overiť objednávku</button><p style={{ ...bodyStyle, marginTop: '18px' }}>Ak príprava trvá dlhšie, <a href="mailto:info.yesdaystudio@gmail.com">napíšte podpore</a>. Novú objednávku nepotrebujete.</p></> : null}
    </>
  }

  if(state.status === 'retired') return <p style={bodyStyle}>Táto objednávka už bola ukončená a jej svadobný obsah vymazaný. Ak potrebujete pomoc alebo doklad k nákupu, napíšte na <a href="mailto:info.yesdaystudio@gmail.com">info.yesdaystudio@gmail.com</a>. Novú platbu neopakujte.</p>

  if (state.status === 'expired') {
    return <><p style={bodyStyle}>Platobný odkaz vypršal. Ak vám platba nebola strhnutá, môžete sa vrátiť k výberu balíka. Ak bola strhnutá, platbu neopakujte a napíšte podpore.</p><Link href="/#cennik" style={secondaryButtonStyle}>Späť na balíky</Link></>
  }

  if (state.status === 'ready') {
    return <>
      {state.livemode === false ? <p style={testModeStyle}>Išlo o testovaciu platbu. Z účtu sa nič nestiahlo.</p> : null}
      <p style={bodyStyle}>
        Klientska zóna je pripravená.{' '}
        {state.email_sent ? (
          <>Registračný e-mail s odkazom na nastavenie hesla sme poslali na <strong>{state.customer_email}</strong>.</>
        ) : (
          <>Pri testovacej platbe môžete pokračovať cez bezpečný odkaz nižšie. Po aktivácii e-mailovej služby príde rovnaký odkaz aj na <strong>{state.customer_email}</strong>.</>
        )}
        {state.access_url && state.email_sent ? ' Pri testovacej platbe môžete pokračovať aj priamo cez tlačidlo nižšie.' : null}
      </p>
      <div style={actionsStyle}>
        {state.access_url ? (
          <a href={state.access_url} style={buttonStyle}>Nastaviť heslo</a>
        ) : (
          <Link href="/login" style={buttonStyle}>Prejsť na prihlásenie</Link>
        )}
        {state.access_url ? <Link href="/login" style={secondaryButtonStyle}>Prihlásenie</Link> : null}
      </div>
    </>
  }

  return <>
    <p style={errorStyle}>Objednávku sa nepodarilo automaticky dokončiť. Platbu prosím neopakujte.</p>
    <button type="button" onClick={retry} style={buttonStyle}>Znovu overiť objednávku</button>{' '}
    <a href="mailto:info.yesdaystudio@gmail.com?subject=Probl%C3%A9m%20s%20objedn%C3%A1vkou%20YesDay" style={secondaryButtonStyle}>Napísať podpore</a>
  </>
}

const bodyStyle = { margin: '0 0 28px', color: '#5f5a52', lineHeight: 1.8, fontSize: '1rem' }
const testModeStyle = { margin: '0 0 20px', padding: '12px 14px', border: '1px solid #d8c59c', background: '#fff9e9', color: '#725b25', lineHeight: 1.6 }
const errorStyle = { ...bodyStyle, color: '#8b3f36' }
const actionsStyle = { display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }
const buttonStyle = { display: 'inline-block', padding: '14px 24px', background: '#1a1a1a', color: '#fff', textDecoration: 'none', textTransform: 'uppercase', letterSpacing: '1.4px', fontSize: '.7rem', fontWeight: 600 }
const secondaryButtonStyle = { ...buttonStyle, border: '1px solid #1a1a1a', background: '#fff', color: '#1a1a1a' }
