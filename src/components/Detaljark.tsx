import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { tellHendelse } from '../lib/teller'
import { apneUrl, qrUrl, statusTekst, visKortlenke, type TavlaApp } from '../features/apper'
import { Ikon } from './AppIkon'

const knapp: CSSProperties = {
  all: 'unset',
  cursor: 'pointer',
  padding: '10px 16px',
  borderRadius: 12,
  fontWeight: 600,
  fontSize: '.92rem',
  background: 'var(--color-glass)',
  textDecoration: 'none',
  color: 'var(--color-tekst)',
}
const primar: CSSProperties = { ...knapp, background: 'var(--color-tekst)', color: 'var(--color-bakgrunn)' }

/** Valg for hjemskjermen (dokk og skjuling). Vises bare når de er sendt inn. */
export interface Hjemvalg {
  iDokk: boolean
  dokkFull: boolean
  onDokk: () => void
  onSkjul: () => void
}

export default function Detaljark({ app, onLukk, hjem }: { app: TavlaApp; onLukk: () => void; hjem?: Hjemvalg }) {
  const [visQr, setVisQr] = useState(false)
  const [kopiert, setKopiert] = useState(false)
  const lukkRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    lukkRef.current?.focus()
  }, [])

  useEffect(() => {
    const tast = (e: KeyboardEvent) => e.key === 'Escape' && (visQr ? setVisQr(false) : onLukk())
    document.addEventListener('keydown', tast)
    return () => document.removeEventListener('keydown', tast)
  }, [onLukk, visQr])

  const vert = app.url ? new URL(app.url).host : null
  const apne = apneUrl(app)
  const qr = qrUrl(app, location.origin)
  const kort = visKortlenke(app)
  const kopier = async () => {
    if (!app.kortlenke) return
    try {
      await navigator.clipboard.writeText(app.kortlenke)
      setKopiert(true)
      setTimeout(() => setKopiert(false), 2000)
    } catch {
      /* utklippstavlen er ikke tilgjengelig – lenken står uansett synlig */
    }
  }
  // Lenker til Tavla selv (#…) åpnes i samme fane, andre apper i ny fane.
  const mal = (url: string) => (url.startsWith('#') ? {} : { target: '_blank', rel: 'noopener' })

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onLukk()}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 20,
        display: 'grid',
        placeItems: 'center',
        padding: 16,
        background: 'rgba(5,8,12,.6)',
        backdropFilter: 'blur(8px)',
      }}
    >
      {visQr && qr ? (
        <div
          role="dialog"
          aria-label={`QR-kode til ${app.navn}`}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, textAlign: 'center' }}
        >
          <div style={{ background: '#fff', padding: 24, borderRadius: 24 }}>
            <QRCodeSVG value={qr} size={Math.min(420, window.innerWidth - 96)} />
          </div>
          <div style={{ font: '700 clamp(1.4rem, 4vw, 2.2rem)/1.2 var(--font-display)' }}>{app.navn}</div>
          {kort ? (
            <div style={{ font: '700 clamp(1.6rem, 5vw, 2.8rem)/1.1 var(--font-mono)', wordBreak: 'break-all' }}>{kort}</div>
          ) : (
            <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-dempet)', wordBreak: 'break-all' }}>{vert ?? qr.replace(/^https?:\/\//, '')}</div>
          )}
          <button style={knapp} onClick={() => setVisQr(false)}>
            Tilbake
          </button>
        </div>
      ) : (
        <div
          role="dialog"
          aria-label={app.navn}
          style={{
            width: 'min(520px, 100%)',
            background: 'var(--color-ark)',
            border: '1px solid var(--color-glass-kant)',
            borderRadius: 24,
            padding: 24,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <Ikon app={app} storrelse={64} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <h2 style={{ margin: 0, font: '700 1.3rem/1.2 var(--font-display)' }}>{app.navn}</h2>
              <span
                style={{
                  alignSelf: 'flex-start',
                  font: '500 .7rem/1 var(--font-mono)',
                  letterSpacing: '.06em',
                  textTransform: 'uppercase',
                  padding: '5px 9px',
                  borderRadius: 999,
                  color: `var(--color-${app.status})`,
                  background: 'var(--color-glass)',
                }}
              >
                {statusTekst[app.status]}
              </span>
            </div>
          </div>
          <p style={{ margin: 0, color: 'var(--color-dempet)' }}>{app.kort}</p>
          <dl style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 14px', margin: 0, fontSize: '.9rem' }}>
            <dt style={{ color: 'var(--color-svak)' }}>Fag</dt>
            <dd style={{ margin: 0 }}>{app.fag.join(', ')}</dd>
            <dt style={{ color: 'var(--color-svak)' }}>Trinn</dt>
            <dd style={{ margin: 0 }}>{app.trinn}</dd>
            {vert && (
              <>
                <dt style={{ color: 'var(--color-svak)' }}>Adresse</dt>
                <dd style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: '.82rem', wordBreak: 'break-all' }}>{vert}</dd>
              </>
            )}
          </dl>
          {kort && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '12px 16px',
                borderRadius: 16,
                background: 'var(--color-glass)',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                <span style={{ fontSize: '.75rem', color: 'var(--color-svak)' }}>Lenke for elevene</span>
                <span style={{ font: '700 1.35rem/1.1 var(--font-mono)', wordBreak: 'break-all' }}>{kort}</span>
              </div>
              <button style={knapp} onClick={kopier} aria-live="polite">
                {kopiert ? 'Kopiert ✓' : 'Kopier'}
              </button>
            </div>
          )}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {apne ? (
              <>
                <a style={primar} href={apne} {...mal(apne)} onClick={() => { tellHendelse(app.id, app.navn); if (apne.startsWith('#')) onLukk() }}>
                  Åpne {app.intern ? 'verktøy' : 'app'}
                </a>
                {qr && (app.elevUrl || !app.intern) && (
                  <button style={knapp} onClick={() => setVisQr(true)}>
                    Vis QR for elever
                  </button>
                )}
              </>
            ) : (
              <span style={{ ...knapp, cursor: 'default', color: 'var(--color-idea)' }}>Planlagt</span>
            )}
            {app.laerer.map((l) => (
              <a key={l.url} style={knapp} href={l.url} {...mal(l.url)} onClick={() => l.url.startsWith('#') && onLukk()}>
                {l.navn}
              </a>
            ))}
          </div>
          {app.lesMer && (
            <a href={`#om/${app.id}`} onClick={onLukk} style={{ ...knapp, alignSelf: 'flex-start', display: 'inline-flex', gap: 8, alignItems: 'center' }}>
              Les mer: slik bruker du {app.navn} i timen →
            </a>
          )}
          {hjem && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                style={{ ...knapp, fontSize: '.85rem', padding: '8px 12px', opacity: !hjem.iDokk && hjem.dokkFull ? 0.5 : 1 }}
                disabled={!hjem.iDokk && hjem.dokkFull}
                title={!hjem.iDokk && hjem.dokkFull ? 'Dokken er full' : undefined}
                onClick={hjem.onDokk}
              >
                {hjem.iDokk ? 'Fjern fra dokken' : 'Fest i dokken'}
              </button>
              <button style={{ ...knapp, fontSize: '.85rem', padding: '8px 12px' }} onClick={() => { hjem.onSkjul(); onLukk() }}>
                Skjul fra hjemskjermen
              </button>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            {app.repo ? (
              <a
                href={`https://github.com/${app.repo}`}
                target="_blank"
                rel="noopener"
                style={{ fontFamily: 'var(--font-mono)', fontSize: '.78rem', color: 'var(--color-svak)' }}
              >
                {app.repo}
              </a>
            ) : (
              <span />
            )}
            <button ref={lukkRef} style={knapp} onClick={onLukk}>
              Lukk
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
