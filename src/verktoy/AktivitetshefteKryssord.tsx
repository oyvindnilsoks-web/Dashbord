// Interaktivt kryssord: skriv bokstaver, piltaster og automatisk hopp, hint som markerer ordet, «Sjekk» som viser feil ruter.
import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { flytt, lagRutenett, lostOrd, nesteRute, ordGjennom, ordRuter, rettKryssord, type Retning } from '../features/aktivitetshefte/kryssord'
import { puslespill } from '../features/aktivitetshefte/puslespill'
import { somTekstliste } from '../features/aktivitetshefte/tilstand'
import type { KryssordOppgave } from '../features/aktivitetshefte/typer'
import { FasitTekst, IGJEN, OK, Ordbank, trykk, useHefte } from './AktivitetshefteFelles'
import type { OppgaveProps } from './AktivitetshefteOppgaver'

export default function Kryssord({ sideId, o, nokkel, fasit }: OppgaveProps<KryssordOppgave>) {
  const h = useHefte()
  const k = puslespill.kryssord[sideId]
  const ruter = useMemo(() => lagRutenett(k), [k])
  const svar = somTekstliste(h.t.svar[nokkel], ruter.length)
  const [aktiv, setAktiv] = useState<number | null>(null)
  const [retning, setRetning] = useState<Retning>('vannrett')
  const [visFeil, setVisFeil] = useState(false)
  const refs = useRef<(HTMLInputElement | null)[]>([])
  // Var ruta allerede valgt før trykket? Da bytter et nytt trykk retning.
  const varAktiv = useRef(false)
  const rett = rettKryssord(k, svar)
  const lost = lostOrd(k, svar)
  const aktivtOrd = aktiv === null ? null : ordGjennom(k, aktiv, retning)
  const aktiveRuter = new Set(aktivtOrd ? ordRuter(k, aktivtOrd) : [])
  const ferdig = ruter.every((r, i) => !r || rett[i] === true)
  const feil = rett.filter((x) => x === false).length

  const fokus = (i: number | null) => {
    if (i === null) return
    refs.current[i]?.focus()
    setAktiv(i)
  }
  const skriv = (i: number, v: string) => {
    const ny = [...svar]
    ny[i] = v
    h.sett(nokkel, ny)
  }

  function tast(e: KeyboardEvent<HTMLInputElement>, i: number) {
    const piler: Record<string, [number, number, Retning]> = {
      ArrowRight: [0, 1, 'vannrett'],
      ArrowLeft: [0, -1, 'vannrett'],
      ArrowDown: [1, 0, 'loddrett'],
      ArrowUp: [-1, 0, 'loddrett'],
    }
    if (piler[e.key]) {
      e.preventDefault()
      const [dr, dc, r] = piler[e.key]
      setRetning(r)
      fokus(flytt(k, i, dr, dc))
    } else if (e.key === 'Backspace' && !svar[i]) {
      e.preventDefault()
      const forrige = nesteRute(k, i, retning, -1)
      if (forrige !== null) {
        skriv(forrige, '')
        fokus(forrige)
      }
    } else if (e.key === ' ') {
      e.preventDefault()
      bytt(i)
    }
  }

  function bytt(i: number) {
    const annen: Retning = retning === 'vannrett' ? 'loddrett' : 'vannrett'
    if (ordGjennom(k, i, annen)?.retning === annen) setRetning(annen)
  }

  function velgOrd(nr: number, r: Retning) {
    const ord = k.ord.find((x) => x.nr === nr && x.retning === r)!
    setRetning(r)
    const ruterOrd = ordRuter(k, ord)
    fokus(ruterOrd.find((i) => !svar[i]) ?? ruterOrd[0])
  }

  const celle = `min(42px, calc((100vw - 72px) / ${k.kolonner}))`
  const lister: [Retning, string][] = [
    ['vannrett', 'Across →'],
    ['loddrett', 'Down ↓'],
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {o.ordbank && <Ordbank ord={k.ord.map((x) => x.ord.toLowerCase()).sort()} />}
      <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
        <div
          role="grid"
          aria-label="Crossword"
          style={{ display: 'grid', gridTemplateColumns: `repeat(${k.kolonner}, ${celle})`, gridAutoRows: celle, width: 'max-content', margin: '0 auto' }}
        >
          {ruter.map((r, i) => {
            if (!r) return <div key={i} aria-hidden />
            const markert = aktiveRuter.has(i)
            const galt = visFeil && rett[i] === false
            return (
              <div key={i} role="gridcell" style={{ position: 'relative' }}>
                {r.nr && (
                  <span aria-hidden style={{ position: 'absolute', top: 1, left: 3, fontSize: 'clamp(8px, 1.6vw, 11px)', fontWeight: 700, color: '#3b4a6b', pointerEvents: 'none', zIndex: 1 }}>
                    {r.nr}
                  </span>
                )}
                <input
                  ref={(el) => (refs.current[i] = el)}
                  value={svar[i]}
                  maxLength={2}
                  inputMode="text"
                  autoCapitalize="characters"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  aria-label={`${r.nr ? `${r.nr}, ` : ''}rad ${Math.floor(i / k.kolonner) + 1}, kolonne ${(i % k.kolonner) + 1}`}
                  aria-invalid={galt || undefined}
                  onFocus={() => setAktiv(i)}
                  onPointerDown={() => (varAktiv.current = aktiv === i)}
                  onClick={() => varAktiv.current && bytt(i)}
                  onKeyDown={(e) => tast(e, i)}
                  onChange={(e) => {
                    const v = e.target.value.replace(/[^a-zA-ZæøåÆØÅ]/g, '')
                    const bokstav = v.slice(-1).toUpperCase()
                    skriv(i, bokstav)
                    if (bokstav) fokus(nesteRute(k, i, retning))
                  }}
                  style={{
                    all: 'unset',
                    boxSizing: 'border-box',
                    width: '100%',
                    height: '100%',
                    textAlign: 'center',
                    font: `700 clamp(13px, 2.6vw, 20px)/1 var(--font-display)`,
                    textTransform: 'uppercase',
                    color: '#11151c',
                    caretColor: 'transparent',
                    background: galt ? '#ffe8a3' : aktiv === i ? '#ffd27a' : markert ? '#d9ecff' : '#ffffff',
                    border: `1.5px solid ${galt ? '#b7791f' : '#1d2b53'}`,
                    borderStyle: galt ? 'dashed' : 'solid',
                    marginLeft: -0.75,
                    marginTop: -0.75,
                    paddingTop: 4,
                  }}
                />
              </div>
            )
          })}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button style={trykk} onClick={() => setVisFeil(!visFeil)} aria-pressed={visFeil}>
          {visFeil ? 'Skjul retting' : 'Sjekk'}
        </button>
        <span role="status" style={{ fontWeight: 600, color: ferdig ? OK : visFeil && feil ? IGJEN : 'var(--color-dempet)' }}>
          {ferdig ? 'Alt riktig – kryssordet er løst!' : visFeil ? (feil ? `${feil} ${feil === 1 ? 'rute er' : 'ruter er'} feil (gul). Prøv igjen!` : 'Ingen feil så langt.') : `${lost.size} av ${k.ord.length} ord løst`}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 16 }}>
        {lister.map(([r, navn]) => (
          <div key={r}>
            <h4 style={{ margin: '0 0 6px', font: '700 1.05rem/1.2 var(--font-display)' }}>{navn}</h4>
            <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 2 }}>
              {k.ord
                .filter((x) => x.retning === r)
                .sort((a, b) => a.nr - b.nr)
                .map((x) => {
                  const erAktiv = aktivtOrd === x
                  const ok = lost.has(`${r}-${x.nr}`)
                  return (
                    <li key={x.nr}>
                      <button
                        onClick={() => velgOrd(x.nr, r)}
                        style={{
                          all: 'unset',
                          cursor: 'pointer',
                          boxSizing: 'border-box',
                          width: '100%',
                          minHeight: 44,
                          padding: '6px 10px',
                          borderRadius: 10,
                          display: 'flex',
                          gap: 10,
                          alignItems: 'baseline',
                          background: erAktiv ? 'rgba(255,255,255,.14)' : 'transparent',
                          color: ok ? 'var(--color-dempet)' : 'inherit',
                        }}
                      >
                        <strong style={{ minWidth: 22 }}>{x.nr}</strong>
                        <span style={{ flex: 1, textDecoration: ok ? 'line-through' : undefined }}>
                          {x.hint} <span style={{ color: 'var(--color-svak)' }}>({x.ord.length})</span>
                        </span>
                        {ok && <span style={{ color: OK }} aria-label="løst">✓</span>}
                      </button>
                      {fasit && (
                        <div style={{ paddingLeft: 42 }}>
                          <FasitTekst>{x.ord.toLowerCase()}</FasitTekst>
                        </div>
                      )}
                    </li>
                  )
                })}
            </ol>
          </div>
        ))}
      </div>
    </div>
  )
}
