import { lazy, Suspense, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import register from './data/apper.json'
import { filtrerApper, type AppStatus, type TavlaApp } from './features/apper'
import AppIkon from './components/AppIkon'
import Detaljark from './components/Detaljark'
import Klokke from './components/Klokke'
import { parseRute, type Rute } from './features/ruter'
import Timer from './verktoy/Timer'
import Elevvelger from './verktoy/Elevvelger'
import Gruppedeler from './verktoy/Gruppedeler'
import Ordbingo from './verktoy/Ordbingo'

// Stort verktøy: lastes først når det åpnes, så hjemskjermen holder seg rask.
import { tellSide } from './lib/teller'
import OmApp from './verktoy/OmApp'
const Aktivitetshefte = lazy(() => import('./verktoy/Aktivitetshefte'))
const Sjakk = lazy(() => import('./verktoy/Sjakk'))
const Mattehefte = lazy(() => import('./verktoy/Mattehefte'))

const apper = register as TavlaApp[]
type Visning = 'alle' | AppStatus

const glass: CSSProperties = {
  background: 'var(--color-glass)',
  border: '1px solid var(--color-glass-kant)',
  backdropFilter: 'blur(18px)',
}
const etikett: CSSProperties = {
  font: '500 .68rem/1 var(--font-mono)',
  letterSpacing: '.1em',
  textTransform: 'uppercase',
  color: 'var(--color-svak)',
}

function Widget({ tittel, verdi, under }: { tittel: string; verdi: ReactNode; under: string }) {
  return (
    <div style={{ ...glass, borderRadius: 18, padding: '12px 16px', minWidth: 160 }}>
      <div style={etikett}>{tittel}</div>
      <div style={{ fontWeight: 600, marginTop: 6 }}>{verdi}</div>
      <div style={{ fontSize: '.8rem', color: 'var(--color-dempet)' }}>{under}</div>
    </div>
  )
}

const dockValg: { id: Visning; navn: string; ikon: ReactNode }[] = [
  { id: 'alle', navn: 'Alle apper', ikon: <path d="M3 11 12 4l9 7v9H3z" /> },
  { id: 'live', navn: 'I bruk', ikon: <><circle cx="12" cy="12" r="8" /><path d="m8.5 12 2.5 2.5 4.5-5" /></> },
  { id: 'dev', navn: 'Under arbeid', ikon: <path d="M14.7 6.3a4 4 0 0 0 5 5L12 19l-4-4zM4 20l4-4" /> },
  { id: 'idea', navn: 'Idéer', ikon: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z" /></> },
]

function useRute(): Rute {
  const [rute, setRute] = useState(() => parseRute(location.hash))
  useEffect(() => {
    tellSide(location.hash)
    const oppdater = () => {
      setRute(parseRute(location.hash))
      window.scrollTo(0, 0)
      tellSide(location.hash)
    }
    window.addEventListener('hashchange', oppdater)
    return () => window.removeEventListener('hashchange', oppdater)
  }, [])
  return rute
}

export default function App() {
  const rute = useRute()
  switch (rute.app) {
    case 'timer':
      return <Timer />
    case 'velger':
      return <Elevvelger />
    case 'grupper':
      return <Gruppedeler />
    case 'ordbingo':
    case 'verbbingo': // gammel adresse
      return <Ordbingo deler={rute.deler} />
    case 'aktivitetshefte':
      return (
        <Suspense fallback={<p style={{ padding: 32, color: 'var(--color-dempet)' }}>Laster aktivitetsheftet …</p>}>
          <Aktivitetshefte deler={rute.deler} />
        </Suspense>
      )
    case 'om':
      return <OmApp id={rute.deler[0]} />
    case 'sjakk':
      return (
        <Suspense fallback={<p style={{ padding: 32, color: 'var(--color-dempet)' }}>Laster sjakkbrettet …</p>}>
          <Sjakk />
        </Suspense>
      )
    case 'mattehefte':
      return (
        <Suspense fallback={<p style={{ padding: 32, color: 'var(--color-dempet)' }}>Laster matteheftet …</p>}>
          <Mattehefte deler={rute.deler} />
        </Suspense>
      )
    default:
      return <Hjemskjerm />
  }
}

function Hjemskjerm() {
  const [sok, setSok] = useState('')
  const [visning, setVisning] = useState<Visning>('alle')
  const [valgt, setValgt] = useState<TavlaApp | null>(null)

  const synlige = useMemo(
    () => filtrerApper(apper, sok).filter((a) => visning === 'alle' || a.status === visning),
    [sok, visning],
  )
  const antallLive = apper.filter((a) => a.status === 'live').length
  const antallIde = apper.filter((a) => a.status === 'idea').length

  return (
    <main
      style={{
        maxWidth: 1100,
        margin: '0 auto',
        paddingBlock: 'calc(env(safe-area-inset-top, 0px) + 32px) 140px',
        paddingLeft: 'max(16px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(16px, env(safe-area-inset-right, 0px))',
        display: 'flex',
        flexDirection: 'column',
        gap: 28,
      }}
    >
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
        <Klokke />
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Widget tittel="Apper i bruk" verdi={antallLive} under="klare for klasserommet" />
          <Widget tittel="På tegnebrettet" verdi={antallIde} under="idéer og nye apper" />
        </div>
      </header>

      <label
        htmlFor="sok"
        style={{ ...glass, display: 'flex', alignItems: 'center', gap: 10, borderRadius: 999, padding: '10px 18px', maxWidth: 440 }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          id="sok"
          value={sok}
          onChange={(e) => setSok(e.target.value)}
          placeholder="Søk på app, fag eller trinn (f.eks. «engelsk 7»)"
          autoComplete="off"
          style={{ all: 'unset', flex: 1, minWidth: 0, color: 'var(--color-tekst)' }}
        />
      </label>

      <section
        aria-label="Apper"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(104px, 1fr))', gap: '26px 14px' }}
      >
        {synlige.map((a) => (
          <AppIkon key={a.id} app={a} onVelg={setValgt} />
        ))}
        {!synlige.length && <p style={{ gridColumn: '1 / -1', color: 'var(--color-dempet)' }}>Ingen apper passer søket.</p>}
      </section>

      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '.8rem', color: 'var(--color-dempet)' }}>
        {(['live', 'dev', 'idea'] as const).map((s) => (
          <span key={s} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <i style={{ width: 9, height: 9, borderRadius: '50%', background: `var(--color-${s})` }} />
            {s === 'live' ? 'I bruk' : s === 'dev' ? 'Under arbeid' : 'Idé'}
          </span>
        ))}
      </div>

      <nav
        aria-label="Filtrer apper"
        style={{
          ...glass,
          background: 'rgba(20,24,32,.6)',
          position: 'fixed',
          left: '50%',
          bottom: 'calc(env(safe-area-inset-bottom, 0px) + 18px)',
          transform: 'translateX(-50%)',
          zIndex: 10,
          display: 'flex',
          gap: 8,
          borderRadius: 24,
          padding: 8,
        }}
      >
        {dockValg.map((d) => (
          <button
            key={d.id}
            title={d.navn}
            aria-label={d.navn}
            aria-pressed={visning === d.id}
            onClick={() => setVisning(d.id)}
            style={{
              all: 'unset',
              cursor: 'pointer',
              width: 48,
              height: 48,
              borderRadius: 14,
              display: 'grid',
              placeItems: 'center',
              background: visning === d.id ? 'rgba(255,255,255,.14)' : 'transparent',
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              {d.ikon}
            </svg>
          </button>
        ))}
      </nav>

      {valgt && <Detaljark app={valgt} onLukk={() => setValgt(null)} />}
    </main>
  )
}
