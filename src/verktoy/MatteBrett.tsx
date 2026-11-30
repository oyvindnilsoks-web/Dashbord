// Ett felles brett for alle rutenett-gåtene (sudoku, KenKen, magiske kvadrater, kryss-tall, tallpyramider og nye typer).
// Trykk på en rute og skriv tallet (tastatur eller tallpaletten under brettet). Piltaster flytter, Backspace sletter.
import { useRef, useState, type CSSProperties } from 'react'
import { PAL } from '../features/mattehefte/farger'
import { rettBrett, type Brett } from '../features/mattehefte/rutenett'
import { FONT, Papir } from './MatteFigurer'
import { trykk } from './HefteGrunn'

interface Props {
  brett: Brett
  /** Én tekst per rute, rad for rad. */
  verdier: string[]
  onEndre: (flat: string[]) => void
  vis: boolean
  fasit: boolean
  navn: string
  luft?: boolean
}

const MINUS = '−'

export default function TallBrett({ brett, verdier, onEndre, vis, fasit, navn, luft = false }: Props) {
  const { rader, maksTegn, taster } = brett
  const kolonner = Math.max(...rader.map((r) => r.length))
  const start = rader.map((r) => r.length).reduce<number[]>((a, n, i) => [...a, (a[i] ?? 0) + n], [0])
  const flatIdx = (r: number, c: number) => start[r] + c
  const celleAv = (i: number) => {
    let r = 0
    while (start[r + 1] <= i) r++
    return { r, c: i - start[r], celle: rader[r][i - start[r]] }
  }
  const total = start[rader.length]
  const redigerbar = (i: number) => {
    const { celle } = celleAv(i)
    return !celle.svart && !celle.gitt
  }
  const forste = Array.from({ length: total }, (_, i) => i).find(redigerbar) ?? 0
  const [valgt, setValgt] = useState(forste)
  const nytt = useRef(true)
  const knapper = useRef<(HTMLButtonElement | null)[]>([])
  const flate = verdier.length === total ? verdier : Array.from({ length: total }, (_, i) => verdier[i] ?? '')
  const rettFlat = (() => {
    const r = rettBrett(brett, flate)
    let k = 0
    return flate.map((_, i) => (redigerbar(i) ? r[k++] : null))
  })()

  const sett = (i: number, v: string) => {
    const kopi = [...flate]
    kopi[i] = v
    onEndre(kopi)
  }
  const velg = (i: number) => {
    setValgt(i)
    nytt.current = true
    knapper.current[i]?.focus()
  }
  const skriv = (tegn: string) => {
    if (!redigerbar(valgt) || fasit) return
    const t = tegn === '-' ? MINUS : tegn
    if (!taster.includes(t)) return
    const na = flate[valgt]
    if (maksTegn === 1 || nytt.current || na.length >= maksTegn) sett(valgt, t)
    else sett(valgt, na + t)
    nytt.current = false
  }
  const slett = () => {
    if (!redigerbar(valgt) || fasit) return
    sett(valgt, flate[valgt].slice(0, -1))
    nytt.current = false
  }
  const flytt = (dr: number, dc: number) => {
    const { r, c } = celleAv(valgt)
    let rr = r
    let cc = c
    for (let k = 0; k < 20; k++) {
      rr += dr
      cc += dc
      if (rr < 0 || rr >= rader.length) return
      if (cc < 0) return
      const rad = rader[rr]
      const c2 = Math.min(cc, rad.length - 1)
      if (dc === 0) cc = c2
      if (cc >= rad.length) return
      if (!rad[cc].svart) return velg(flatIdx(rr, cc))
    }
  }
  const taste = (e: React.KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const piler: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
    if (piler[e.key]) {
      e.preventDefault()
      flytt(...piler[e.key])
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault()
      slett()
    } else if (e.key.length === 1 && (taster.includes(e.key) || (e.key === '-' && taster.includes(MINUS)))) {
      e.preventDefault()
      skriv(e.key)
    }
  }

  const bredde = kolonner <= 5 ? 72 : kolonner <= 9 ? 50 : 40
  const cellW = `min(${bredde}px, calc((100vw - 64px) / ${kolonner}))`
  const tykk = (t: boolean) => (t ? `3px solid ${PAL.blekk}` : `1px solid ${luft ? PAL.blekk : PAL.linje}`)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
      <Papir style={{ padding: 8 }}>
        <div role="grid" aria-label={navn} onKeyDown={taste} style={{ display: 'flex', flexDirection: 'column', gap: luft ? 4 : 0, alignItems: 'center' }}>
          {rader.map((rad, r) => (
            <div role="row" key={r} style={{ display: 'flex', gap: luft ? 4 : 0 }}>
              {rad.map((c, k) => {
                const i = flatIdx(r, k)
                const sisteK = k === rad.length - 1
                const sisteR = r === rader.length - 1
                const kant: CSSProperties = luft
                  ? { border: `2px solid ${PAL.blekk}`, borderRadius: 6 }
                  : {
                      borderTop: tykk(c.tykk[0]),
                      borderLeft: tykk(c.tykk[3]),
                      borderRight: sisteK ? tykk(c.tykk[1]) : 'none',
                      borderBottom: sisteR ? tykk(c.tykk[2]) : 'none',
                    }
                if (c.svart)
                  return <div key={k} role="gridcell" aria-hidden style={{ width: cellW, aspectRatio: '1', background: PAL.blekk, ...kant }} />
                const rettig = rettFlat[i]
                const tomt = flate[i] === ''
                const sjekket = vis && !fasit && !c.gitt && rettig !== null
                const verdi = c.gitt ?? (fasit ? c.sol! : flate[i])
                const valgtNå = valgt === i
                const bakgrunn = c.gitt ? PAL.petrol_l : sjekket ? (rettig ? '#CFEBD9' : PAL.sennep_l) : valgtNå ? PAL.sennep_l : '#fff'
                return (
                  <button
                    key={k}
                    ref={(el) => {
                      knapper.current[i] = el
                    }}
                    type="button"
                    role="gridcell"
                    tabIndex={valgtNå ? 0 : -1}
                    aria-label={`${navn}, rad ${r + 1}, kolonne ${k + 1}${c.etikett ? `, ${c.etikett}` : ''}: ${c.gitt ? `gitt ${c.gitt}` : verdi || 'tom'}${sjekket ? (rettig ? ', riktig' : ', feil') : ''}`}
                    aria-invalid={sjekket && !rettig ? true : undefined}
                    aria-selected={valgtNå}
                    onClick={() => velg(i)}
                    onFocus={() => {
                      if (valgt !== i) {
                        setValgt(i)
                        nytt.current = true
                      }
                    }}
                    style={{
                      all: 'unset',
                      boxSizing: 'border-box',
                      position: 'relative',
                      width: cellW,
                      aspectRatio: '1',
                      minHeight: 36,
                      display: 'grid',
                      placeItems: 'center',
                      cursor: c.gitt ? 'default' : 'pointer',
                      background: bakgrunn,
                      color: c.gitt ? PAL.blekk : fasit ? PAL.korall_t : PAL.petrol,
                      font: `${c.gitt ? 700 : 600} ${maksTegn > 1 ? 'clamp(16px, 4.4vw, 22px)' : 'clamp(18px, 5vw, 26px)'}/1 ${FONT}`,
                      outline: valgtNå ? `3px solid ${PAL.korall}` : sjekket && !rettig ? `2px dashed ${PAL.korall_t}` : 'none',
                      outlineOffset: valgtNå ? -3 : -2,
                      ...kant,
                    }}
                  >
                    {c.etikett && (
                      <span aria-hidden style={{ position: 'absolute', left: 3, top: 1, font: `700 clamp(10px, 2.6vw, 13px)/1.1 ${FONT}`, color: PAL.blekk }}>
                        {c.etikett}
                      </span>
                    )}
                    {verdi}
                    {sjekket && !rettig && !tomt && (
                      <span aria-hidden style={{ position: 'absolute', right: 3, bottom: 0, font: `800 11px/1 ${FONT}`, color: PAL.korall_t }}>
                        ✗
                      </span>
                    )}
                    {sjekket && rettig && (
                      <span aria-hidden style={{ position: 'absolute', right: 3, bottom: 0, font: `800 11px/1 ${FONT}`, color: '#1B6B3E' }}>
                        ✓
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </Papir>
      {!fasit && (
        <div role="group" aria-label="Tallpalett" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', maxWidth: 520 }}>
          {taster.map((t) => (
            <button key={t} type="button" style={{ ...trykk, minWidth: 48, minHeight: 48, fontSize: '1.15rem' }} onClick={() => skriv(t)} aria-label={t === MINUS ? 'minus' : t}>
              {t}
            </button>
          ))}
          <button type="button" style={{ ...trykk, minHeight: 48 }} onClick={slett} aria-label="Slett siste tegn i ruten">
            ⌫ Slett
          </button>
        </div>
      )}
    </div>
  )
}
