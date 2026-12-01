// Verktøylinjen i animasjonsstudioet: lag, tegneverktøy, farge, tykkelse, dekkevne,
// speil, stempler, løk og angre.
import type { CSSProperties, ReactNode } from 'react'
import { etikett, glass, knapp } from '../../components/stil'
import { TEGNEFARGER } from '../../features/animasjon/gif'
import { STEMPLER } from './tegning'

export type Verktoy = 'blyant' | 'spray' | 'viskelaer' | 'fyll' | 'linje' | 'rektangel' | 'ellipse' | 'stempel' | 'pipette' | 'flytt' | 'strekfigur'
export type Lag = 'ramme' | 'bakgrunn'

export const VERKTOY: { id: Verktoy; navn: string; tast: string; ikon: ReactNode }[] = [
  { id: 'strekfigur', navn: 'Strekfigur med ledd', tast: 'F', ikon: <path d="M12 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4M12 8v6M7 10l5-1.5 5 1.5M8.5 21l3.5-7 3.5 7" /> },
  { id: 'blyant', navn: 'Pensel', tast: 'B', ikon: <path d="M4 20h4L19 9l-4-4L4 16z" /> },
  { id: 'spray', navn: 'Spray', tast: 'S', ikon: <path d="M8 10h6v11H8zM10 10V6h2v4M17 5h.01M20 7h.01M19 3h.01M21 10h.01M17 9h.01" /> },
  { id: 'viskelaer', navn: 'Viskelær', tast: 'E', ikon: <path d="m7 21-4-4 10-10 7 7-7 7zM10 21h11" /> },
  { id: 'fyll', navn: 'Fyll', tast: 'G', ikon: <path d="m19 11-8-8-8 8 8 8zM5 11h14M20 15s2 2.5 2 4a2 2 0 0 1-4 0c0-1.5 2-4 2-4z" /> },
  { id: 'linje', navn: 'Linje', tast: 'L', ikon: <path d="M5 19 19 5" /> },
  { id: 'rektangel', navn: 'Rektangel', tast: 'R', ikon: <path d="M4 6h16v12H4z" /> },
  { id: 'ellipse', navn: 'Ellipse', tast: 'O', ikon: <path d="M12 6c4.4 0 8 2.7 8 6s-3.6 6-8 6-8-2.7-8-6 3.6-6 8-6z" /> },
  { id: 'stempel', navn: 'Stempel', tast: 'T', ikon: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" /> },
  { id: 'pipette', navn: 'Pipette (hent farge)', tast: 'I', ikon: <path d="m14 7 3 3M5 19l1-4 9-9 3 3-9 9zM16 5l1.5-1.5a2.1 2.1 0 0 1 3 3L19 8" /> },
  { id: 'flytt', navn: 'Flytt alt på laget', tast: 'V', ikon: <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" /> },
]

export interface VerktoyValg {
  lag: Lag
  verktoy: Verktoy
  farge: string
  tykkelse: number
  dekkevne: number
  fyllt: boolean
  symmetri: boolean
  stempel: string
  lokFor: number
  lokEtter: boolean
}

export function valgStil(aktiv: boolean): CSSProperties {
  return {
    all: 'unset',
    boxSizing: 'border-box',
    cursor: 'pointer',
    minHeight: 40,
    minWidth: 40,
    borderRadius: 10,
    display: 'grid',
    placeItems: 'center',
    background: aktiv ? 'var(--color-tekst)' : 'var(--color-glass)',
    color: aktiv ? 'var(--color-bakgrunn)' : 'var(--color-tekst)',
    border: '1px solid var(--color-glass-kant)',
    fontWeight: 600,
    fontSize: '.85rem',
  }
}

export default function Verktoylinje({
  v,
  sett,
  kanAngre,
  kanGjoreOm,
  onAngre,
  onGjorOm,
}: {
  v: VerktoyValg
  sett: (endring: Partial<VerktoyValg>) => void
  kanAngre: boolean
  kanGjoreOm: boolean
  onAngre: () => void
  onGjorOm: () => void
}) {
  const erForm = v.verktoy === 'rektangel' || v.verktoy === 'ellipse'
  return (
    <aside aria-label="Tegneverktøy" style={{ ...glass, borderRadius: 20, padding: 14, display: 'flex', flexDirection: 'column', gap: 14, flex: '1 1 230px', maxWidth: 300, minWidth: 0 }}>
      <Gruppe tittel="Tegner på">
        <div role="radiogroup" aria-label="Lag" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <button role="radio" aria-checked={v.lag === 'ramme'} style={valgStil(v.lag === 'ramme')} onClick={() => sett({ lag: 'ramme' })}>
            Figur (ramme)
          </button>
          <button role="radio" aria-checked={v.lag === 'bakgrunn'} style={valgStil(v.lag === 'bakgrunn')} onClick={() => sett({ lag: 'bakgrunn' })}>
            Bakgrunn
          </button>
        </div>
      </Gruppe>

      <Gruppe tittel="Verktøy">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
          {VERKTOY.map((t) => (
            <button key={t.id} aria-pressed={v.verktoy === t.id} aria-label={t.navn} title={`${t.navn} (${t.tast})`} onClick={() => sett({ verktoy: t.id })} style={valgStil(v.verktoy === t.id)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {t.ikon}
              </svg>
            </button>
          ))}
        </div>
      </Gruppe>

      {v.verktoy === 'stempel' && (
        <Gruppe tittel="Stempel">
          <div role="radiogroup" aria-label="Stempel" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4 }}>
            {STEMPLER.map((s) => (
              <button key={s} role="radio" aria-checked={v.stempel === s} aria-label={`Stempel ${s}`} onClick={() => sett({ stempel: s })} style={{ ...valgStil(v.stempel === s), fontSize: '1.3rem', background: v.stempel === s ? 'rgba(124,196,255,.35)' : 'var(--color-glass)' }}>
                {s}
              </button>
            ))}
          </div>
        </Gruppe>
      )}

      <Gruppe tittel="Farge">
        <div role="radiogroup" aria-label="Farge" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 5 }}>
          {TEGNEFARGER.map((f) => (
            <button
              key={f}
              role="radio"
              aria-checked={v.farge === f}
              aria-label={`Farge ${f}`}
              onClick={() => sett({ farge: f, ...(v.verktoy === 'viskelaer' || v.verktoy === 'pipette' ? { verktoy: 'blyant' as const } : {}) })}
              style={{ all: 'unset', cursor: 'pointer', aspectRatio: '1', borderRadius: '50%', background: f, outline: v.farge === f ? '3px solid var(--color-fokus)' : '1px solid rgba(255,255,255,.25)', outlineOffset: v.farge === f ? 2 : 0 }}
            />
          ))}
          <label title="Velg en hvilken som helst farge" style={{ position: 'relative', aspectRatio: '1', borderRadius: '50%', cursor: 'pointer', background: 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)', outline: !TEGNEFARGER.includes(v.farge) ? '3px solid var(--color-fokus)' : '1px solid rgba(255,255,255,.25)', outlineOffset: 2 }}>
            <span className="sr-only">Egen farge</span>
            <input type="color" value={v.farge} onChange={(e) => sett({ farge: e.target.value })} style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'pointer' }} />
          </label>
        </div>
      </Gruppe>

      <Gruppe tittel={`Tykkelse: ${v.tykkelse}`}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input type="range" min={1} max={48} value={v.tykkelse} onChange={(e) => sett({ tykkelse: Number(e.target.value) })} aria-label="Tykkelse" style={{ flex: 1 }} />
          <span aria-hidden style={{ width: 28, height: 28, display: 'grid', placeItems: 'center' }}>
            <span style={{ width: Math.min(28, v.tykkelse), height: Math.min(28, v.tykkelse), borderRadius: '50%', background: v.farge, opacity: v.dekkevne, boxShadow: '0 0 0 1px rgba(255,255,255,.3)' }} />
          </span>
        </div>
      </Gruppe>

      <Gruppe tittel={`Dekkevne: ${Math.round(v.dekkevne * 100)} %`}>
        <input type="range" min={10} max={100} step={5} value={Math.round(v.dekkevne * 100)} onChange={(e) => sett({ dekkevne: Number(e.target.value) / 100 })} aria-label="Dekkevne" />
      </Gruppe>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '.9rem' }}>
        <Bryter verdi={v.symmetri} onEndre={(symmetri) => sett({ symmetri })} tekst="Speiltegning (symmetri)" />
        {erForm && <Bryter verdi={v.fyllt} onEndre={(fyllt) => sett({ fyllt })} tekst="Fylt form" />}
      </div>

      <div style={{ display: 'flex', gap: 6 }}>
        <button style={{ ...knapp, flex: 1, padding: '8px 6px', opacity: kanAngre ? 1 : 0.5 }} onClick={onAngre} disabled={!kanAngre} title="Ctrl+Z">
          ↶ Angre
        </button>
        <button style={{ ...knapp, flex: 1, padding: '8px 6px', opacity: kanGjoreOm ? 1 : 0.5 }} onClick={onGjorOm} disabled={!kanGjoreOm} title="Ctrl+Y">
          ↷ Gjør om
        </button>
      </div>

      <Gruppe tittel="Løk (se rammene rundt)">
        <div role="radiogroup" aria-label="Antall rammer bak" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
          {[0, 1, 2, 3].map((n) => (
            <button key={n} role="radio" aria-checked={v.lokFor === n} onClick={() => sett({ lokFor: n })} style={valgStil(v.lokFor === n)} title={n ? `${n} ramme(r) bak, i rødt` : 'Av'}>
              {n || 'Av'}
            </button>
          ))}
        </div>
        <Bryter verdi={v.lokEtter} onEndre={(lokEtter) => sett({ lokEtter })} tekst="Vis også neste ramme (grønn)" />
      </Gruppe>
    </aside>
  )
}

function Bryter({ verdi, onEndre, tekst }: { verdi: boolean; onEndre: (v: boolean) => void; tekst: string }) {
  return (
    <label style={{ display: 'flex', gap: 10, alignItems: 'center', cursor: 'pointer' }}>
      <input type="checkbox" checked={verdi} onChange={(e) => onEndre(e.target.checked)} style={{ width: 18, height: 18 }} />
      {tekst}
    </label>
  )
}

export function Gruppe({ tittel, children }: { tittel: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      <span style={etikett}>{tittel}</span>
      {children}
    </div>
  )
}
