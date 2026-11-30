// Ordjakt: trykk på første og siste bokstav (eller dra over ordet). Funnede ord markeres og krysses av.
import { useState, type PointerEvent } from 'react'
import { bokstaverPaaLinje, finnOrd, funnetRuter, linjeMellom, type Punkt } from '../features/aktivitetshefte/ordjakt'
import { puslespill } from '../features/aktivitetshefte/puslespill'
import type { OrdjaktOppgave } from '../features/aktivitetshefte/typer'
import { IGJEN, OK, useHefte } from './AktivitetshefteFelles'
import type { OppgaveProps } from './AktivitetshefteOppgaver'

const NYANSER = ['#ffd27a', '#9fd8ff', '#b8f0c8', '#ffc1d9', '#d7c6ff', '#ffe19a', '#a7efe6', '#ffcba4', '#c9e7a1', '#f6b8ff', '#bfe0ff', '#ffd6a0']

export default function Ordjakt({ sideId, o, nokkel, fasit }: OppgaveProps<OrdjaktOppgave>) {
  const h = useHefte()
  const d = puslespill.ordjakt[sideId]
  const lagret = h.t.svar[nokkel]
  const funnet = Array.isArray(lagret) ? lagret.filter((x): x is string => typeof x === 'string') : []
  const [start, setStart] = useState<Punkt | null>(null)
  const [drar, setDrar] = useState<Punkt | null>(null)
  const [melding, setMelding] = useState<{ tekst: string; ok: boolean } | null>(null)

  const fargeFor = new Map<string, string>()
  d.ord.forEach((w, i) => {
    if (funnet.includes(w.ord)) for (const [r, c] of w.ruter) fargeFor.set(`${r},${c}`, NYANSER[i % NYANSER.length])
  })
  const fasitRuter = fasit ? funnetRuter(d, d.ord.map((w) => w.ord)) : new Set<string>()

  function prov(a: Punkt, b: Punkt) {
    setStart(null)
    const ord = finnOrd(d, a, b)
    if (ord && !funnet.includes(ord)) {
      h.sett(nokkel, [...funnet, ord])
      setMelding({ tekst: `Du fant ${ord.toLowerCase()}!`, ok: true })
    } else if (ord) {
      setMelding({ tekst: `${ord.toLowerCase()} har du allerede funnet.`, ok: true })
    } else {
      const linje = linjeMellom(a, b)
      setMelding({
        tekst: linje ? `«${bokstaverPaaLinje(d, linje)}» er ikke et av ordene. Prøv igjen!` : 'Ordene går i en rett linje. Prøv igjen!',
        ok: false,
      })
    }
  }

  function trykkRute(p: Punkt) {
    if (start && (start[0] !== p[0] || start[1] !== p[1])) prov(start, p)
    else if (start) setStart(null)
    else {
      setStart(p)
      setMelding({ tekst: 'Trykk nå på siste bokstav i ordet.', ok: true })
    }
  }

  const ruteFra = (e: PointerEvent): Punkt | null => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-rute]') as HTMLElement | null
    if (!el) return null
    const [r, c] = el.dataset.rute!.split(',').map(Number)
    return [r, c]
  }

  const n = d.storrelse
  const celle = `min(40px, calc((100vw - 72px) / ${n}))`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <div
          role="grid"
          aria-label="Word search"
          onPointerUp={(e) => {
            if (!drar) return
            const slutt = ruteFra(e)
            if (slutt && (slutt[0] !== drar[0] || slutt[1] !== drar[1])) prov(drar, slutt)
            else if (slutt) trykkRute(slutt)
            setDrar(null)
          }}
          onPointerLeave={() => setDrar(null)}
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${n}, ${celle})`,
            gridAutoRows: celle,
            background: '#fff',
            borderRadius: 12,
            padding: 4,
            touchAction: 'none',
            userSelect: 'none',
          }}
        >
          {d.rutenett.flatMap((rad, r) =>
            [...rad].map((b, c) => {
              const id = `${r},${c}`
              const farge = fargeFor.get(id)
              const erStart = (start && start[0] === r && start[1] === c) || (drar && drar[0] === r && drar[1] === c)
              return (
                <button
                  key={id}
                  data-rute={id}
                  role="gridcell"
                  aria-label={`${b}, rad ${r + 1}, kolonne ${c + 1}${erStart ? ', valgt' : ''}`}
                  onPointerDown={(e) => {
                    if (e.pointerType === 'mouse' && e.button !== 0) return
                    ;(e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId)
                    setDrar([r, c])
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      trykkRute([r, c])
                    }
                  }}
                  style={{
                    all: 'unset',
                    cursor: 'pointer',
                    display: 'grid',
                    placeItems: 'center',
                    font: `600 clamp(12px, 2.6vw, 19px)/1 var(--font-display)`,
                    color: '#1d2b53',
                    borderRadius: 8,
                    background: erStart ? '#1d2b53' : farge ?? 'transparent',
                    ...(erStart ? { color: '#fff' } : {}),
                    outline: fasitRuter.has(id) && !farge ? '2px solid #c2410c' : undefined,
                    outlineOffset: -2,
                  }}
                >
                  {b}
                </button>
              )
            }),
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: '1 1 200px', minWidth: 180 }}>
          {o.bilde && <img src={o.bilde} alt="" style={{ width: '100%', maxWidth: 360, borderRadius: 14, background: '#fff' }} />}
          <ul aria-label="Words to find" style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 2 }}>
            {d.ord.map((w) => {
              const ok = funnet.includes(w.ord)
              return (
                <li key={w.ord} style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 36, fontWeight: 600 }}>
                  <input type="checkbox" checked={ok} readOnly aria-label={`${w.ord.toLowerCase()}${ok ? ' – funnet' : ''}`} tabIndex={-1} style={{ width: 20, height: 20, accentColor: 'var(--color-ok)', pointerEvents: 'none' }} />
                  <span style={{ textDecoration: ok ? 'line-through' : undefined, color: ok ? 'var(--color-dempet)' : undefined }}>{w.ord.toLowerCase()}</span>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
      <p role="status" aria-live="polite" style={{ margin: 0, minHeight: '1.5em', fontWeight: 600, color: melding ? (melding.ok ? OK : IGJEN) : 'var(--color-dempet)' }}>
        {funnet.length === d.ord.length
          ? `Alle ${d.ord.length} ordene er funnet – kjempebra!`
          : melding?.tekst ?? `Trykk på første og siste bokstav i et ord, eller dra over ordet. ${funnet.length} av ${d.ord.length} funnet.`}
      </p>
    </div>
  )
}
