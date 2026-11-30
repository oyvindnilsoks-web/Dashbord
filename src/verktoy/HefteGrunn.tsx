// Felles byggeklosser for de digitale heftene (engelsk og matte): tilstand via context, stil, rettemerker og skallet rundt sidene.
import { useState, createContext, useContext, type CSSProperties, type ReactNode } from 'react'
import { formater } from '../features/aktivitetshefte/tekst'
import type { Nivaa } from '../features/aktivitetshefte/typer'
import type { HefteTilstand, Svarverdi } from '../features/aktivitetshefte/tilstand'
import { knapp } from '../components/stil'

// ---------- Tilstand

export interface HefteApi {
  t: HefteTilstand
  sett: (nokkel: string, verdi: Svarverdi) => void
  flagg: (felt: 'gjort' | 'sjekket', nokkel: string, pa: boolean) => void
}

export const HefteKontekst = createContext<HefteApi | null>(null)

export function useHefte(): HefteApi {
  const h = useContext(HefteKontekst)
  if (!h) throw new Error('useHefte må brukes inne i Aktivitetshefte')
  return h
}

// ---------- Stil

export const OK = 'var(--color-ok)'
export const IGJEN = 'var(--color-igjen)'

export const trykk: CSSProperties = { ...knapp, minHeight: 44, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }

export const inndata: CSSProperties = {
  font: 'inherit',
  color: 'var(--color-tekst)',
  background: 'rgba(0,0,0,.28)',
  border: '1.5px solid var(--color-glass-kant)',
  borderRadius: 10,
  padding: '9px 10px',
  minHeight: 44,
  boxSizing: 'border-box',
}

/** Kant og bakgrunn for et svarfelt etter retting. */
export function rettStil(riktig: boolean | null | undefined, vis: boolean): CSSProperties {
  if (!vis || riktig === null || riktig === undefined) return {}
  return riktig
    ? { borderColor: OK, boxShadow: `0 0 0 1px ${OK} inset` }
    : { borderColor: IGJEN, borderStyle: 'dashed', boxShadow: `0 0 0 1px ${IGJEN} inset` }
}

/** Lite merke ved siden av et svar: ✓ eller «Prøv igjen». */
export function Merke({ riktig, vis }: { riktig: boolean | null | undefined; vis: boolean }) {
  if (!vis || riktig === null || riktig === undefined) return null
  return riktig ? (
    <span style={{ color: OK, fontWeight: 700 }} aria-label="Riktig">
      ✓
    </span>
  ) : (
    <span style={{ color: IGJEN, fontSize: '.82rem', fontWeight: 600, whiteSpace: 'nowrap' }}>Prøv igjen</span>
  )
}

export function FasitTekst({ children }: { children: ReactNode }) {
  return <span style={{ fontSize: '.85rem', color: 'var(--color-fasit)', fontWeight: 600 }}>Fasit: {children}</span>
}

// ---------- Tekst

export function Tekst({ t }: { t: string }) {
  return (
    <>
      {formater(t).map((b, i) =>
        b.fet ? <strong key={i}>{b.tekst}</strong> : b.kursiv ? <em key={i}>{b.tekst}</em> : <span key={i}>{b.tekst}</span>,
      )}
    </>
  )
}

export function Stjerner({ nivaa, farge }: { nivaa: Nivaa; farge: string }) {
  return (
    <span role="img" aria-label={`Nivå ${nivaa} av 3`} title={`Nivå ${nivaa}`} style={{ display: 'inline-flex', gap: 2, flex: 'none' }}>
      {[1, 2, 3].map((i) => (
        <svg key={i} width="18" height="18" viewBox="0 0 24 24" aria-hidden>
          <path
            d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"
            fill={i <= nivaa ? farge : 'none'}
            stroke={farge}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  )
}


// ---------- Skallet rundt sidene (felles for alle hefter)

export interface NavMaal {
  href: string
  tittel: string
}

/** «← Forrige» og «Neste →» ligger fast nede i venstre og høyre hjørne, så eleven slipper å bla til bunnen. */
export function HjorneNav({ forrige, neste, tilInnhold }: { forrige?: NavMaal; neste?: NavMaal; tilInnhold: string }) {
  const fast: CSSProperties = {
    position: 'fixed',
    bottom: 'max(16px, env(safe-area-inset-bottom))',
    zIndex: 15,
    minHeight: 52,
    padding: '0 20px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    fontWeight: 700,
    fontSize: '1rem',
    borderRadius: 999,
    textDecoration: 'none',
    boxShadow: '0 6px 20px rgba(0,0,0,.35)',
  }
  const venstre: CSSProperties = { ...fast, left: 'max(16px, env(safe-area-inset-left))', background: 'var(--color-ark)', color: 'var(--color-tekst)', border: '1px solid var(--color-glass-kant)' }
  const hoyre: CSSProperties = { ...fast, right: 'max(16px, env(safe-area-inset-right))', background: 'var(--color-tekst)', color: 'var(--color-bakgrunn)' }
  return (
    <>
      {forrige && (
        <a href={forrige.href} aria-label={`Forrige side: ${forrige.tittel}`} title={forrige.tittel} style={venstre}>
          ← Forrige
        </a>
      )}
      {neste ? (
        <a href={neste.href} aria-label={`Neste side: ${neste.tittel}`} title={neste.tittel} style={hoyre}>
          Neste →
        </a>
      ) : (
        <a href={tilInnhold} style={hoyre}>
          Til innholdet
        </a>
      )}
      {/* Plass under innholdet så de faste knappene ikke dekker siste oppgave */}
      <div aria-hidden="true" style={{ height: 72 }} />
    </>
  )
}

export function Nullstill({ onNullstill }: { onNullstill: () => void }) {
  const [bekreft, setBekreft] = useState(false)
  return bekreft ? (
    <span style={{ display: 'inline-flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
      <span>Slette alle svar på denne enheten? Det kan ikke angres.</span>
      <button
        style={{ ...trykk, color: '#ff8a80' }}
        onClick={() => {
          onNullstill()
          setBekreft(false)
        }}
      >
        Ja, nullstill
      </button>
      <button style={trykk} onClick={() => setBekreft(false)}>
        Avbryt
      </button>
    </span>
  ) : (
    <button style={trykk} onClick={() => setBekreft(true)}>
      Nullstill hefte
    </button>
  )
}

export function Fremdrift({ ferdige, antall, prosent }: { ferdige: number; antall: number; prosent: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 420 }}>
      <span style={{ fontSize: '.95rem' }}>
        <strong>{ferdige}</strong> av {antall} sider ferdige
      </span>
      <div role="progressbar" aria-valuenow={ferdige} aria-valuemin={0} aria-valuemax={antall} aria-label="Sider ferdige" style={{ height: 10, borderRadius: 99, background: 'rgba(255,255,255,.1)', overflow: 'hidden' }}>
        <div style={{ width: `${prosent}%`, height: '100%', background: OK, transition: 'width .3s' }} />
      </div>
    </div>
  )
}

export function Statusprikk({ ferdig, paabegynt, info }: { ferdig: boolean; paabegynt: boolean; info: boolean }) {
  const stil: CSSProperties = { width: 22, height: 22, borderRadius: '50%', flex: 'none', display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 800 }
  if (info) return <span aria-label="Informasjonsside" style={{ ...stil, border: '1.5px dotted var(--color-svak)' }} />
  if (ferdig)
    return (
      <span aria-label="Ferdig" style={{ ...stil, background: OK, color: '#11151c' }}>
        ✓
      </span>
    )
  return (
    <span
      aria-label={paabegynt ? 'Påbegynt' : 'Ikke startet'}
      style={{ ...stil, border: '2px solid var(--color-svak)', background: paabegynt ? 'linear-gradient(90deg, var(--color-dev) 50%, transparent 50%)' : 'transparent' }}
    />
  )
}
