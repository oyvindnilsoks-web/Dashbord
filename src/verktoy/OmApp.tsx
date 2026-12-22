// «Les mer» om en app (#om/<id>): hva den er, slik bruker du den i timen, tips og skjermbilder.
import { useEffect, useState } from 'react'
import register from '../data/apper.json'
import { apneUrl, statusTekst, type TavlaApp } from '../features/apper'
import VerktoySide from '../components/VerktoySide'
import { Ikon } from '../components/AppIkon'
import { etikett, knapp, panel, primar } from '../components/stil'
import { tellHendelse } from '../lib/teller'

const apper = register as TavlaApp[]

export default function OmApp({ id }: { id?: string }) {
  const app = apper.find((a) => a.id === id)
  const [stort, setStort] = useState<number | null>(null)
  const bilder = app?.lesMer?.skjermbilder ?? []

  useEffect(() => {
    if (stort === null) return
    const tast = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStort(null)
      if (e.key === 'ArrowRight') setStort((i) => (i === null ? i : (i + 1) % bilder.length))
      if (e.key === 'ArrowLeft') setStort((i) => (i === null ? i : (i - 1 + bilder.length) % bilder.length))
    }
    document.addEventListener('keydown', tast)
    return () => document.removeEventListener('keydown', tast)
  }, [stort, bilder.length])

  if (!app || !app.lesMer) {
    return (
      <VerktoySide tittel="Fant ikke appen">
        <p style={{ color: 'var(--color-dempet)' }}>Denne appen finnes ikke på Digitavla. <a href="#" style={{ color: 'var(--color-tekst)' }}>Tilbake til hjemskjermen</a></p>
      </VerktoySide>
    )
  }
  const l = app.lesMer
  const apne = apneUrl(app)
  const ekstern = apne && !apne.startsWith('#')

  return (
    <VerktoySide tittel={app.navn}>
      <section style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
        <Ikon app={app} storrelse={112} />
        <div style={{ flex: 1, minWidth: 260, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ font: '500 .72rem/1 var(--font-mono)', letterSpacing: '.06em', textTransform: 'uppercase', padding: '5px 9px', borderRadius: 999, background: 'var(--color-glass)', color: `var(--color-${app.status})` }}>
              {statusTekst[app.status]}
            </span>
            <span style={{ color: 'var(--color-dempet)', fontSize: '.92rem' }}>{app.fag.join(', ')} · {app.trinn}. trinn</span>
          </div>
          <p style={{ margin: 0, fontSize: '1.12rem', lineHeight: 1.6, maxWidth: '62ch' }}>{l.ingress}</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
            {apne && (
              <a style={primar} href={apne} {...(ekstern ? { target: '_blank', rel: 'noopener' } : {})} onClick={() => tellHendelse(app.id, app.navn)}>
                Åpne {app.intern ? 'verktøy' : 'app'}
              </a>
            )}
            {app.laerer.map((x) => (
              <a key={x.url} style={knapp} href={x.url} {...(x.url.startsWith('#') ? {} : { target: '_blank', rel: 'noopener' })}>{x.navn}</a>
            ))}
          </div>
        </div>
      </section>

      {l.video && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={{ ...etikett, margin: 0 }}>Se hvordan det fungerer</h2>
          <video
            controls
            preload="metadata"
            playsInline
            poster={l.video.plakat}
            aria-label={l.video.tekst}
            style={{ display: 'block', width: '100%', maxWidth: 960, aspectRatio: '16 / 9', borderRadius: 14, background: '#000', border: '1px solid var(--color-glass-kant)', boxShadow: '0 18px 40px -20px rgba(0,0,0,.8)' }}
          >
            <source src={l.video.fil} type="video/mp4" />
          </video>
          <p style={{ margin: 0, fontSize: '.9rem', color: 'var(--color-dempet)' }}>{l.video.tekst}</p>
        </section>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 16 }}>
        <section style={{ ...panel, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ ...etikett, margin: 0 }}>Slik bruker du den i timen</h2>
          <ol style={{ margin: 0, paddingLeft: 22, display: 'grid', gap: 10, lineHeight: 1.55 }}>
            {l.bruk.map((t) => <li key={t}>{t}</li>)}
          </ol>
        </section>
        {l.tips && l.tips.length > 0 && (
          <section style={{ ...panel, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ ...etikett, margin: 0 }}>Tips</h2>
            <ul style={{ margin: 0, paddingLeft: 22, display: 'grid', gap: 10, lineHeight: 1.55, color: 'var(--color-dempet)' }}>
              {l.tips.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </section>
        )}
      </div>

      {bilder.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ ...etikett, margin: 0 }}>Skjermbilder</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))', gap: 16 }}>
            {bilder.map((b, i) => (
              <figure key={b.bilde} style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button onClick={() => setStort(i)} aria-label={`Vis større: ${b.tekst}`} style={{ all: 'unset', cursor: 'zoom-in', borderRadius: 14, overflow: 'hidden', border: '1px solid var(--color-glass-kant)', boxShadow: '0 18px 40px -20px rgba(0,0,0,.8)' }}>
                  <img src={b.bilde} alt={b.tekst} loading="lazy" style={{ display: 'block', width: '100%', aspectRatio: '16 / 10', objectFit: 'cover', objectPosition: 'top' }} />
                </button>
                <figcaption style={{ fontSize: '.9rem', color: 'var(--color-dempet)' }}>{b.tekst}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {stort !== null && (
        <div
          role="dialog"
          aria-label={bilder[stort].tekst}
          onClick={() => setStort(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 30, background: 'rgba(5,8,12,.85)', backdropFilter: 'blur(6px)', display: 'grid', placeItems: 'center', padding: 'max(16px, env(safe-area-inset-top, 0px)) 16px', cursor: 'zoom-out' }}
        >
          <figure style={{ margin: 0, maxWidth: 'min(1280px, 100%)', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
            <img src={bilder[stort].bilde} alt={bilder[stort].tekst} style={{ maxWidth: '100%', maxHeight: '82vh', borderRadius: 12, boxShadow: '0 30px 80px rgba(0,0,0,.6)' }} />
            <figcaption style={{ color: 'var(--color-dempet)' }}>{bilder[stort].tekst} {bilder.length > 1 && `· ${stort + 1} av ${bilder.length}`}</figcaption>
          </figure>
        </div>
      )}
    </VerktoySide>
  )
}
