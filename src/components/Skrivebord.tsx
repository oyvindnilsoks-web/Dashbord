// Hjemskjermen som et lite «OS»: apper og mapper som kan dras rundt, dokk med favoritter,
// egen bakgrunn og widgets. Logikken ligger i features/skrivebord.ts; oppsettet lagres
// bare på denne enheten.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import register from '../data/apper.json'
import { filtrerApper, type AppStatus, type TavlaApp } from '../features/apper'
import {
  BAKGRUNNER,
  MAKS_DOKK,
  flytt,
  flyttIMappe,
  flyttSteg,
  foreslaMappenavn,
  rensOppsett,
  skjul,
  slippPaa,
  taUt,
  vekslDokk,
  type Element,
  type MappeElement,
  type Oppsett,
} from '../features/skrivebord'
import { useLagret } from '../lib/lagring'
import { hentBakgrunnsbilde } from '../lib/bakgrunnsbilde'
import { glass, knapp, primar } from './stil'
import { Ikon } from './AppIkon'
import Detaljark from './Detaljark'
import Klokke from './Klokke'
import Mappevindu from './Mappevindu'
import Innstillinger from './Innstillinger'

const apper = register as TavlaApp[]
const appMap = new Map(apper.map((a) => [a.id, a]))
const APP_IDER = apper.map((a) => a.id)
const STANDARD_DOKK = ['glosemester', 'timer', 'velger', 'grupper']
export const OPPSETT_NOKKEL = 'tavla.skrivebord'
export const rens = (d: unknown) => rensOppsett(d, APP_IDER, STANDARD_DOKK)

export const IKON_PX = { liten: 60, middels: 76, stor: 96 } as const

type Visning = 'alle' | AppStatus
const VISNINGER: { id: Visning; navn: string }[] = [
  { id: 'alle', navn: 'Alle' },
  { id: 'live', navn: 'I bruk' },
  { id: 'dev', navn: 'Under arbeid' },
  { id: 'idea', navn: 'Idéer' },
]

const etikett: CSSProperties = {
  font: '500 .68rem/1 var(--font-mono)',
  letterSpacing: '.1em',
  textTransform: 'uppercase',
  color: 'var(--color-svak)',
}

/** Hvor appen som dras, havner hvis den slippes nå. */
export type Mal =
  | { type: 'slipp'; id: string } // oppå en app eller mappe: lag mappe / legg i mappe
  | { type: 'foran'; id: string; etter: boolean } // mellom elementer
  | { type: 'ut' } // ut av mappevinduet

interface Dra {
  id: string
  fraMappe?: string
  x: number
  y: number
}

interface Trykk {
  id: string
  fraMappe?: string
  x0: number
  y0: number
  timer?: number
  /** Redigering er på (enten fra før, eller etter langt trykk), så bevegelse starter dra. */
  kanDra: boolean
  drar: boolean
}

/** Bakgrunnen legges på <body>, så den dekker hele skjermen også når man ruller. */
export function useBakgrunn(id: string) {
  const [bilde, setBilde] = useState(hentBakgrunnsbilde)
  useEffect(() => {
    const oppdater = () => setBilde(hentBakgrunnsbilde())
    window.addEventListener('tavla-bakgrunn', oppdater)
    return () => window.removeEventListener('tavla-bakgrunn', oppdater)
  }, [])
  useEffect(() => {
    const css =
      id === 'egen' && bilde
        ? `linear-gradient(rgba(10,12,18,.35), rgba(10,12,18,.55)), url("${bilde}") center / cover no-repeat, #11151c`
        : (BAKGRUNNER.find((b) => b.id === id) ?? BAKGRUNNER[0]).css
    document.body.style.background = css
    document.body.style.backgroundAttachment = 'fixed'
    return () => {
      document.body.style.background = ''
      document.body.style.backgroundAttachment = ''
    }
  }, [id, bilde])
}

export default function Skrivebord() {
  const [oppsett, setOppsett] = useLagret<Oppsett>(OPPSETT_NOKKEL, rens(null), rens)
  const [sok, setSok] = useState('')
  const [visning, setVisning] = useState<Visning>('alle')
  const [valgt, setValgt] = useState<TavlaApp | null>(null)
  const [aapenMappe, setAapenMappe] = useState<string | null>(null)
  const [redigerer, setRedigerer] = useState(false)
  const [visInnstillinger, setVisInnstillinger] = useState(false)
  const [dra, setDra] = useState<Dra | null>(null)
  const [mal, setMal] = useState<Mal | null>(null)
  const trykk = useRef<Trykk | null>(null)
  const undertrykkKlikk = useRef(false)
  const sokRef = useRef<HTMLInputElement>(null)

  useBakgrunn(oppsett.bakgrunn)
  const px = IKON_PX[oppsett.ikonstorrelse]
  const filtrerer = sok.trim() !== '' || visning !== 'alle'
  const treff = useMemo(
    () => (filtrerer ? filtrerApper(apper, sok).filter((a) => visning === 'alle' || a.status === visning) : []),
    [filtrerer, sok, visning],
  )
  const mappe = oppsett.elementer.find((e): e is MappeElement => e.type === 'mappe' && e.id === aapenMappe) ?? null
  useEffect(() => {
    if (aapenMappe && !mappe) setAapenMappe(null) // mappen ble løst opp eller tømt
  }, [aapenMappe, mappe])

  // Tastatur: Esc avslutter redigering / lukker mappen, «/» hopper til søket.
  useEffect(() => {
    const tast = (e: KeyboardEvent) => {
      if (valgt || visInnstillinger) return
      if (e.key === 'Escape') {
        if (aapenMappe) setAapenMappe(null)
        else if (redigerer) setRedigerer(false)
      } else if (e.key === '/' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault()
        sokRef.current?.focus()
      }
    }
    document.addEventListener('keydown', tast)
    return () => document.removeEventListener('keydown', tast)
  }, [valgt, visInnstillinger, aapenMappe, redigerer])

  // ---- Dra og slipp (mus og berøring via pointer events)

  const finnMal = useCallback((x: number, y: number, d: Dra): Mal | null => {
    const el = document.elementFromPoint(x, y)
    if (!el) return null
    const flis = el.closest<HTMLElement>('[data-flis]')
    if (d.fraMappe) {
      if (!el.closest('[data-mappevindu]')) return { type: 'ut' }
      if (!flis || flis.dataset.sted !== 'mappe' || flis.dataset.flis === d.id) return null
      const r = flis.getBoundingClientRect()
      return { type: 'foran', id: flis.dataset.flis!, etter: x > r.left + r.width / 2 }
    }
    if (!flis || flis.dataset.sted !== 'skjerm' || flis.dataset.flis === d.id) return null
    const ikon = flis.querySelector('.app-ikon')?.getBoundingClientRect()
    const erApp = !d.id.startsWith('mappe-')
    if (ikon && erApp) {
      const m = ikon.width * 0.18
      if (x > ikon.left + m && x < ikon.right - m && y > ikon.top + m && y < ikon.bottom - m) return { type: 'slipp', id: flis.dataset.flis! }
    }
    const r = flis.getBoundingClientRect()
    return { type: 'foran', id: flis.dataset.flis!, etter: x > r.left + r.width / 2 }
  }, [])

  const slipp = useCallback(
    (d: Dra, m: Mal | null) => {
      if (!m) return
      setOppsett((o) => {
        if (d.fraMappe) {
          if (m.type === 'ut') return taUt(o, d.fraMappe, d.id)
          if (m.type !== 'foran') return o
          const mp = o.elementer.find((e) => e.id === d.fraMappe)
          if (!mp || mp.type !== 'mappe') return o
          return flyttIMappe(o, d.fraMappe, d.id, mp.apper.indexOf(m.id) + (m.etter ? 1 : 0))
        }
        if (m.type === 'slipp') {
          const malEl = o.elementer.find((e) => e.id === m.id)
          const malApper = malEl?.type === 'mappe' ? malEl.apper : [m.id]
          const navn = foreslaMappenavn([...malApper, d.id].map((id) => appMap.get(id)?.fag ?? []))
          return slippPaa(o, d.id, m.id, navn)
        }
        if (m.type === 'foran') return flytt(o, d.id, o.elementer.findIndex((e) => e.id === m.id) + (m.etter ? 1 : 0))
        return o
      })
    },
    [setOppsett],
  )

  useEffect(() => {
    const flytting = (e: PointerEvent) => {
      const t = trykk.current
      if (!t) return
      const avstand = Math.hypot(e.clientX - t.x0, e.clientY - t.y0)
      if (!t.drar) {
        if (!t.kanDra) {
          // Vanlig modus: beveger fingeren seg, er det rulling, ikke langt trykk.
          if (avstand > 8) {
            clearTimeout(t.timer)
            trykk.current = null
          }
          return
        }
        if (avstand < 6) return
        t.drar = true
        undertrykkKlikk.current = true
      }
      e.preventDefault()
      const d = { id: t.id, fraMappe: t.fraMappe, x: e.clientX, y: e.clientY }
      setDra(d)
      setMal(finnMal(e.clientX, e.clientY, d))
    }
    const slutt = (e: PointerEvent) => {
      const t = trykk.current
      if (!t) return
      clearTimeout(t.timer)
      trykk.current = null
      // Klikket som nettleseren sender etter slipp/langt trykk, skal ikke telle.
      // Berøring sender ofte ikke noe klikk, så flagget nullstilles rett etterpå.
      if (undertrykkKlikk.current) setTimeout(() => (undertrykkKlikk.current = false), 0)
      if (t.drar && e.type === 'pointerup') {
        const d = { id: t.id, fraMappe: t.fraMappe, x: e.clientX, y: e.clientY }
        slipp(d, finnMal(e.clientX, e.clientY, d))
      }
      setDra(null)
      setMal(null)
    }
    window.addEventListener('pointermove', flytting, { passive: false })
    window.addEventListener('pointerup', slutt)
    window.addEventListener('pointercancel', slutt)
    return () => {
      window.removeEventListener('pointermove', flytting)
      window.removeEventListener('pointerup', slutt)
      window.removeEventListener('pointercancel', slutt)
    }
  }, [finnMal, slipp])

  const trykkNed = (e: React.PointerEvent, id: string, fraMappe?: string) => {
    if (e.button !== 0 || filtrerer) return
    const t: Trykk = { id, fraMappe, x0: e.clientX, y0: e.clientY, kanDra: redigerer, drar: false }
    if (!redigerer) {
      // Langt trykk (som på nettbrett) slår på redigering, og man kan dra med en gang.
      t.timer = window.setTimeout(() => {
        setRedigerer(true)
        undertrykkKlikk.current = true
        t.kanDra = true
        navigator.vibrate?.(15)
      }, 550)
    }
    trykk.current = t
  }

  const klikk = (gjor: () => void) => {
    if (undertrykkKlikk.current) {
      undertrykkKlikk.current = false
      return
    }
    gjor()
  }

  const apneElement = (e: Element) => {
    if (e.type === 'mappe') setAapenMappe(e.id)
    else if (!redigerer) setValgt(appMap.get(e.id) ?? null)
  }

  const flisProps = (e: Element, sted: 'skjerm' | 'mappe', fraMappe?: string) => ({
    'data-flis': e.id,
    'data-sted': sted,
    onPointerDown: (ev: React.PointerEvent) => trykkNed(ev, e.id, fraMappe),
    onContextMenu: (ev: React.MouseEvent) => ev.preventDefault(),
    onKeyDown: (ev: React.KeyboardEvent) => {
      if (!redigerer || sted !== 'skjerm' || !(ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) return
      ev.preventDefault()
      setOppsett((o) => flyttSteg(o, e.id, ev.key === 'ArrowLeft' ? -1 : 1))
      requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-flis="${e.id}"][data-sted="skjerm"]`)?.focus())
    },
  })

  const markering = (id: string): CSSProperties | undefined => {
    if (!mal || mal.type === 'ut' || mal.id !== id) return undefined
    if (mal.type === 'slipp') return { transform: 'scale(1.12)', filter: 'drop-shadow(0 0 14px rgba(124,196,255,.9))' }
    return { boxShadow: `${mal.etter ? '' : '-'}6px 0 0 -2px var(--color-fokus)` }
  }

  const draApp = dra && !dra.id.startsWith('mappe-') ? appMap.get(dra.id) : null
  const draMappe = dra && dra.id.startsWith('mappe-') ? oppsett.elementer.find((e) => e.id === dra.id) : null

  return (
    <main
      onClick={(e) => redigerer && e.target === e.currentTarget && klikk(() => setRedigerer(false))}
      style={{
        maxWidth: 1100,
        margin: '0 auto',
        minHeight: '100vh',
        paddingBlock: 'calc(env(safe-area-inset-top, 0px) + 32px) 150px',
        paddingLeft: 'max(16px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(16px, env(safe-area-inset-right, 0px))',
        display: 'flex',
        flexDirection: 'column',
        gap: 24,
        userSelect: dra ? 'none' : undefined,
      }}
    >
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 320px', minWidth: 0 }}>
          <Klokke />
          <p style={{ color: 'var(--color-tekst)', maxWidth: 490, margin: '12px 0' }}>
            Digitavla er Øyvinds egen prosjektside for ideer og verktøy til bruk i klasserommet og privat.
          </p>
          <nav aria-label="Snarveier" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a href="#start-timen" style={primar}>Start timen</a>
            <a href="/kom-i-gang/" style={knapp}>Kom i gang</a>
          </nav>
        </div>
        {oppsett.visWidgets && (
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'stretch' }}>
            <Widget tittel="Apper i bruk" verdi={apper.filter((a) => a.status === 'live').length} under="klare for klasserommet" />
            <Notat tekst={oppsett.notat} onEndre={(notat) => setOppsett((o) => ({ ...o, notat }))} />
          </div>
        )}
      </header>

      {redigerer ? (
        <div role="status" style={{ ...glass, borderRadius: 18, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ flex: 1, minWidth: 220, fontSize: '.92rem' }}>
            <strong>Redigerer hjemskjermen.</strong> Dra apper for å flytte dem. Slipp en app oppå en annen for å lage en mappe. Med tastatur: piltastene flytter.
          </span>
          <button style={{ ...dokkKnapp, width: 'auto', padding: '0 18px', background: 'var(--color-tekst)', color: 'var(--color-bakgrunn)', fontWeight: 700 }} onClick={() => setRedigerer(false)}>
            Ferdig
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <label htmlFor="sok" style={{ ...glass, display: 'flex', alignItems: 'center', gap: 10, borderRadius: 999, padding: '10px 18px', flex: '1 1 260px', maxWidth: 440 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              id="sok"
              ref={sokRef}
              value={sok}
              onChange={(e) => setSok(e.target.value)}
              placeholder="Søk på app, fag eller trinn (trykk /)"
              autoComplete="off"
              style={{ all: 'unset', flex: 1, minWidth: 0, color: 'var(--color-tekst)' }}
            />
          </label>
          <div role="group" aria-label="Vis" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {VISNINGER.map((v) => (
              <button
                key={v.id}
                aria-pressed={visning === v.id}
                onClick={() => setVisning(v.id)}
                style={{
                  all: 'unset',
                  cursor: 'pointer',
                  padding: '8px 14px',
                  borderRadius: 999,
                  fontSize: '.85rem',
                  fontWeight: 600,
                  ...glass,
                  background: visning === v.id ? 'rgba(255,255,255,.2)' : 'var(--color-glass)',
                }}
              >
                {v.id !== 'alle' && <i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: `var(--color-${v.id})`, marginRight: 7 }} />}
                {v.navn}
              </button>
            ))}
          </div>
        </div>
      )}

      <section
        aria-label={filtrerer ? 'Søkeresultat' : 'Hjemskjerm'}
        onClick={(e) => redigerer && e.target === e.currentTarget && klikk(() => setRedigerer(false))}
        style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${px + 32}px, 1fr))`, gap: '26px 12px', alignContent: 'start' }}
      >
        {filtrerer
          ? treff.map((a) => <AppFlis key={a.id} app={a} px={px} onKlikk={() => setValgt(a)} />)
          : oppsett.elementer.map((e) =>
              e.type === 'app' ? (
                appMap.has(e.id) && (
                  <AppFlis
                    key={e.id}
                    app={appMap.get(e.id)!}
                    px={px}
                    redigerer={redigerer}
                    skjult={dra?.id === e.id}
                    ekstra={markering(e.id)}
                    onKlikk={() => klikk(() => apneElement(e))}
                    onSkjul={() => setOppsett((o) => skjul(o, e.id))}
                    flisProps={flisProps(e, 'skjerm')}
                  />
                )
              ) : (
                <MappeFlis
                  key={e.id}
                  mappe={e}
                  px={px}
                  redigerer={redigerer}
                  skjult={dra?.id === e.id}
                  ekstra={markering(e.id)}
                  onKlikk={() => klikk(() => apneElement(e))}
                  flisProps={flisProps(e, 'skjerm')}
                />
              ),
            )}
        {filtrerer && !treff.length && <p style={{ gridColumn: '1 / -1', color: 'var(--color-dempet)' }}>Ingen apper passer søket.</p>}
      </section>

      {!filtrerer && !redigerer && (
        <p style={{ margin: 0, fontSize: '.8rem', color: 'var(--color-svak)' }}>
          Tips: hold inne et ikon (eller trykk ✎ i dokken) for å flytte apper og lage mapper. ⚙ endrer bakgrunn og mer.
        </p>
      )}

      <nav
        aria-label="Dokk"
        style={{
          ...glass,
          background: 'rgba(20,24,32,.6)',
          position: 'fixed',
          left: '50%',
          bottom: 'calc(env(safe-area-inset-bottom, 0px) + 18px)',
          transform: 'translateX(-50%)',
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          borderRadius: 24,
          padding: 8,
          maxWidth: 'calc(100vw - 24px)',
        }}
      >
        {oppsett.dokk.map((id) => {
          const a = appMap.get(id)
          return a ? (
            <button key={id} title={a.navn} aria-label={a.navn} onClick={() => setValgt(a)} style={{ all: 'unset', cursor: 'pointer', borderRadius: 14 }} className="app-knapp">
              <Ikon app={a} storrelse={48} />
            </button>
          ) : null
        })}
        {oppsett.dokk.length > 0 && <span aria-hidden style={{ width: 1, alignSelf: 'stretch', margin: '6px 4px', background: 'var(--color-glass-kant)' }} />}
        <DokkKnapp navn={redigerer ? 'Ferdig' : 'Rediger hjemskjermen'} aktiv={redigerer} onKlikk={() => setRedigerer((r) => !r)}>
          {redigerer ? <path d="m5 12 5 5 9-10" /> : <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>}
        </DokkKnapp>
        <DokkKnapp navn="Innstillinger" onKlikk={() => setVisInnstillinger(true)}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
        </DokkKnapp>
      </nav>

      {mappe && (
        <Mappevindu
          mappe={mappe}
          apper={appMap}
          px={px}
          redigerer={redigerer}
          draId={dra?.fraMappe ? dra.id : null}
          mal={dra?.fraMappe ? mal : null}
          setOppsett={setOppsett}
          onLukk={() => setAapenMappe(null)}
          onVelg={(a) => klikk(() => !redigerer && setValgt(a))}
          flisProps={(id) => flisProps({ type: 'app', id }, 'mappe', mappe.id)}
        />
      )}

      {dra && (
        <div aria-hidden style={{ position: 'fixed', left: dra.x - px / 2, top: dra.y - px / 2, zIndex: 40, pointerEvents: 'none', transform: 'scale(1.08)', opacity: 0.92 }}>
          {draApp ? <Ikon app={draApp} storrelse={px} /> : draMappe?.type === 'mappe' ? <MappeIkon mappe={draMappe} px={px} /> : null}
        </div>
      )}

      {visInnstillinger && <Innstillinger oppsett={oppsett} setOppsett={setOppsett} apper={appMap} onLukk={() => setVisInnstillinger(false)} />}

      {valgt && (
        <Detaljark
          app={valgt}
          onLukk={() => setValgt(null)}
          hjem={{
            iDokk: oppsett.dokk.includes(valgt.id),
            dokkFull: oppsett.dokk.length >= MAKS_DOKK,
            onDokk: () => setOppsett((o) => vekslDokk(o, valgt.id)),
            onSkjul: () => setOppsett((o) => skjul(o, valgt.id)),
          }}
        />
      )}
    </main>
  )
}

// ---- Byggeklosser

const dokkKnapp: CSSProperties = {
  all: 'unset',
  cursor: 'pointer',
  width: 48,
  height: 48,
  borderRadius: 14,
  display: 'grid',
  placeItems: 'center',
}

function DokkKnapp({ navn, aktiv, onKlikk, children }: { navn: string; aktiv?: boolean; onKlikk: () => void; children: ReactNode }) {
  return (
    <button title={navn} aria-label={navn} aria-pressed={aktiv} onClick={onKlikk} style={{ ...dokkKnapp, background: aktiv ? 'rgba(255,255,255,.18)' : 'transparent' }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {children}
      </svg>
    </button>
  )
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

/** Notatlapp på hjemskjermen («Husk: …»). Lagres bare på enheten. */
function Notat({ tekst, onEndre }: { tekst: string; onEndre: (t: string) => void }) {
  return (
    <label style={{ ...glass, background: 'rgba(242,193,78,.14)', borderColor: 'rgba(242,193,78,.35)', borderRadius: 18, padding: '12px 16px', width: 240, display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={{ ...etikett, color: 'var(--color-dev)' }}>Notat</span>
      <textarea
        value={tekst}
        onChange={(e) => onEndre(e.target.value.slice(0, 600))}
        placeholder="Husk til timen …"
        rows={2}
        style={{ all: 'unset', fontSize: '.9rem', lineHeight: 1.4, minHeight: 40, whiteSpace: 'pre-wrap', color: 'var(--color-tekst)' }}
      />
    </label>
  )
}

const flisStil = (redigerer?: boolean, skjult?: boolean): CSSProperties => ({
  all: 'unset',
  cursor: redigerer ? 'grab' : 'pointer',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 9,
  textAlign: 'center',
  borderRadius: 20,
  padding: '6px 2px',
  position: 'relative',
  touchAction: redigerer ? 'none' : 'manipulation',
  WebkitTouchCallout: 'none',
  opacity: skjult ? 0.25 : 1,
  transition: 'box-shadow .15s',
})

type FlisProps = Record<string, unknown>

export function AppFlis({
  app,
  px,
  redigerer,
  skjult,
  ekstra,
  onKlikk,
  onSkjul,
  flisProps,
}: {
  app: TavlaApp
  px: number
  redigerer?: boolean
  skjult?: boolean
  ekstra?: CSSProperties
  onKlikk: () => void
  onSkjul?: () => void
  flisProps?: FlisProps
}) {
  const status = app.status === 'idea' ? 'idé' : app.status === 'dev' ? 'under arbeid' : 'i bruk'
  return (
    <div style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
      <button
        className={`app-knapp${redigerer ? ' vrikk' : ''}`}
        onClick={onKlikk}
        aria-label={`${app.navn} (${status})${redigerer ? '. Piltastene flytter.' : ''}`}
        style={{ ...flisStil(redigerer, skjult), ...ekstra, opacity: skjult ? 0.25 : app.status === 'idea' ? 0.78 : 1 }}
        {...flisProps}
      >
        <span style={{ position: 'relative', pointerEvents: 'none' }}>
          <Ikon app={app} storrelse={px} />
          <span
            style={{
              position: 'absolute',
              top: -3,
              right: -3,
              width: 14,
              height: 14,
              borderRadius: '50%',
              border: '2px solid var(--color-bakgrunn)',
              background: `var(--color-${app.status})`,
            }}
          />
        </span>
        <span style={{ fontSize: px < 70 ? '.8rem' : '.88rem', fontWeight: 600, lineHeight: 1.2, pointerEvents: 'none', maxWidth: px + 30 }}>{app.navn}</span>
      </button>
      {redigerer && onSkjul && (
        <button
          aria-label={`Skjul ${app.navn}`}
          title="Skjul fra hjemskjermen"
          onClick={onSkjul}
          style={{ all: 'unset', cursor: 'pointer', position: 'absolute', top: -2, left: `calc(50% - ${px / 2 + 8}px)`, width: 24, height: 24, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'rgba(40,44,52,.95)', border: '1px solid var(--color-glass-kant)', fontWeight: 700, zIndex: 2 }}
        >
          −
        </button>
      )}
    </div>
  )
}

export function MappeIkon({ mappe, px }: { mappe: MappeElement; px: number }) {
  const smaa = mappe.apper.slice(0, 9)
  const liten = (px - 14) / 3 - 2
  return (
    <span
      className="app-ikon"
      style={{ ...glass, background: 'rgba(255,255,255,.16)', width: px, height: px, borderRadius: px * 0.24, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 3, padding: 7, alignContent: 'start', boxShadow: '0 10px 24px -10px rgba(0,0,0,.6)' }}
    >
      {smaa.map((id) => {
        const a = appMap.get(id)
        return a ? <Ikon key={id} app={a} storrelse={liten} /> : null
      })}
    </span>
  )
}

function MappeFlis({
  mappe,
  px,
  redigerer,
  skjult,
  ekstra,
  onKlikk,
  flisProps,
}: {
  mappe: MappeElement
  px: number
  redigerer: boolean
  skjult: boolean
  ekstra?: CSSProperties
  onKlikk: () => void
  flisProps: FlisProps
}) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <button
        className={`app-knapp${redigerer ? ' vrikk' : ''}`}
        onClick={onKlikk}
        aria-label={`Mappe: ${mappe.navn}, ${mappe.apper.length} apper`}
        style={{ ...flisStil(redigerer, skjult), ...ekstra }}
        {...flisProps}
      >
        <span style={{ pointerEvents: 'none' }}>
          <MappeIkon mappe={mappe} px={px} />
        </span>
        <span style={{ fontSize: px < 70 ? '.8rem' : '.88rem', fontWeight: 600, lineHeight: 1.2, pointerEvents: 'none' }}>{mappe.navn}</span>
      </button>
    </div>
  )
}
