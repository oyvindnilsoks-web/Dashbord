// Felles byggeklosser for Aktivitetshefte 7 Engelsk: blokker (tekst, bokser, tabeller, lesetekster). Tilstand, stil og skall ligger i HefteGrunn.
import { type CSSProperties } from 'react'
import { lydfil } from '../features/aktivitetshefte/innhold'
import type { Blokk } from '../features/aktivitetshefte/typer'
import { Tekst } from './HefteGrunn'

export * from './HefteGrunn'

export function Ordbank({ ord }: { ord: readonly string[] }) {
  return (
    <div role="group" aria-label="Word bank" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
      <span style={{ fontSize: '.8rem', color: 'var(--color-svak)', marginRight: 4 }}>Word bank</span>
      {ord.map((w, i) => (
        <span key={i} style={{ padding: '4px 10px', borderRadius: 999, border: '1px solid var(--color-glass-kant)', background: 'rgba(255,255,255,.05)', fontSize: '.95rem' }}>
          <Tekst t={w} />
        </span>
      ))}
    </div>
  )
}

const kallout: CSSProperties = {
  borderLeft: '3px solid var(--aksent)',
  background: 'rgba(255,255,255,.045)',
  borderRadius: '0 12px 12px 0',
  padding: '10px 14px',
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
}

const tabellStil: CSSProperties = { borderCollapse: 'collapse', width: '100%', fontSize: '.95rem' }
const celle: CSSProperties = { borderBottom: '1px solid var(--color-glass-kant)', padding: '8px 10px', textAlign: 'left', verticalAlign: 'top' }

const spesialRute = /^(Go back|Jump forward|Stuck|Roll again|START|FINISH)/

/** Blokker som ikke er svarfelt. `inni` = inne i et oppgavekort (da uten egne kort). */
export function Blokker({ blokker, inni = false }: { blokker?: Blokk[]; inni?: boolean }) {
  if (!blokker?.length) return null
  return (
    <>
      {blokker.map((b, i) => {
        switch (b.type) {
          case 'tekst':
            return (
              <p key={i} style={{ margin: 0, fontSize: '1.05rem', maxWidth: '70ch' }}>
                <Tekst t={b.tekst} />
              </p>
            )
          case 'boks':
            return (
              <div key={i} style={inni ? kallout : { ...kallout, padding: '12px 16px' }}>
                {b.tittel && <strong style={{ font: '600 1rem/1.3 var(--font-display)' }}>{b.tittel}</strong>}
                {(Array.isArray(b.tekst) ? b.tekst : [b.tekst]).map((x, j) => (
                  <p key={j} style={{ margin: 0 }}>
                    <Tekst t={x} />
                  </p>
                ))}
              </div>
            )
          case 'ordbank':
            return <Ordbank key={i} ord={b.ord} />
          case 'lesetekst':
            return (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {b.lytt && lydfil(b.lytt) && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: '10px 14px', borderRadius: 14, background: 'var(--color-glass)', alignSelf: 'flex-start', maxWidth: '100%' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                        <path d="M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
                      </svg>
                      Lytt til teksten
                    </span>
                    <audio controls preload="none" src={lydfil(b.lytt)!} style={{ maxWidth: '100%', height: 40 }} aria-label="Lytt til teksten" />
                  </div>
                )}
                <div lang="en" style={{ fontSize: '1.12rem', lineHeight: 1.7, maxWidth: '66ch', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {b.avsnitt.map((a, j) => (
                    <p key={j} style={{ margin: 0 }}>
                      <Tekst t={a} />
                    </p>
                  ))}
                </div>
              </div>
            )
          case 'bilde':
            return <img key={i} src={b.src} alt={b.alt} style={{ maxWidth: '100%', borderRadius: 16, background: '#fff' }} />
          case 'liste': {
            const L = b.nummerert ? 'ol' : 'ul'
            return (
              <L key={i} style={{ margin: 0, paddingLeft: 24, display: 'flex', flexDirection: 'column', gap: 6, maxWidth: '70ch' }}>
                {b.punkter.map((p, j) => (
                  <li key={j}>
                    <Tekst t={p} />
                  </li>
                ))}
              </L>
            )
          }
          case 'tabell':
            return (
              <div key={i} style={{ overflowX: 'auto' }}>
                <table style={tabellStil}>
                  <thead>
                    <tr>
                      {b.kolonner.map((k) => (
                        <th key={k} style={{ ...celle, color: 'var(--color-dempet)', fontWeight: 600 }}>
                          {k}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rader.map((r, j) => (
                      <tr key={j}>
                        {r.map((c, k) => (
                          <td key={k} style={{ ...celle, fontWeight: k === 0 ? 600 : 400 }}>
                            <Tekst t={c} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          case 'kort':
            return (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))', gap: 12 }}>
                {b.kort.map((k, j) => (
                  <div
                    key={j}
                    style={
                      inni
                        ? kallout
                        : { ...kallout, borderLeft: 'none', border: '1px solid var(--color-glass-kant)', borderTop: '4px solid var(--aksent)', borderRadius: 14, padding: 14 }
                    }
                  >
                    <strong style={{ font: '700 1.02rem/1.25 var(--font-display)' }}>{k.tittel}</strong>
                    {k.sitat && <span style={{ fontStyle: 'italic', color: 'var(--color-dempet)' }}>“{k.sitat}”</span>}
                    <span>
                      <Tekst t={k.tekst} />
                    </span>
                  </div>
                ))}
              </div>
            )
          case 'brett':
            return (
              <ol
                key={i}
                aria-label="The talk trail, from START to FINISH"
                style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 150px), 1fr))', gap: 8 }}
              >
                {b.ruter.map((r, j) => {
                  const spesiell = spesialRute.test(r)
                  return (
                    <li
                      key={j}
                      style={{
                        minHeight: 84,
                        padding: '8px 10px',
                        borderRadius: 12,
                        border: '1px solid var(--color-glass-kant)',
                        background: spesiell ? 'color-mix(in srgb, var(--aksent) 22%, transparent)' : 'rgba(255,255,255,.04)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                        fontSize: '.92rem',
                        lineHeight: 1.3,
                      }}
                    >
                      {j > 0 && j < b.ruter.length - 1 && <span style={{ font: '700 .85rem/1 var(--font-display)', color: 'var(--aksent)' }}>{j}</span>}
                      <span style={{ fontWeight: spesiell ? 700 : 400 }}>
                        <Tekst t={r} />
                      </span>
                    </li>
                  )
                })}
              </ol>
            )
        }
      })}
    </>
  )
}
