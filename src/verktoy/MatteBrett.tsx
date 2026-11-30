// Ett felles brett for alle rutenett-gåtene (sudoku, KenKen, magiske kvadrater, kryss-tall, tallpyramider, Futoshiki, skyskraper,
// Killer, Kakuro, Numbrix, nonogram og logikkgitter).
// Tallbrett: trykk på en rute og skriv tallet (tastatur eller paletten under brettet). Piltaster flytter, Backspace sletter.
// Merkebrett (nonogram, logikkgitter): velg penn under brettet og trykk på rutene. Trykk igjen for å fjerne merket.
import { useRef, useState, type CSSProperties } from 'react'
import { PAL } from '../features/mattehefte/farger'
import { rettBrett, type Brett, type BrettCelle } from '../features/mattehefte/rutenett'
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
  const veksle = brett.veksle
  const [penn, setPenn] = useState(veksle?.merker[0] ?? '')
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
  /** Merkebrett: sett pennen i ruta, eller fjern merket hvis ruta allerede har det. */
  const merk = (i: number, m: string = penn) => {
    if (!redigerbar(i) || fasit) return
    sett(i, flate[i] === m ? '' : m)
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
    } else if (veksle) {
      const m = e.key.toLowerCase()
      if (e.key.length === 1 && veksle.merker.includes(m)) {
        e.preventDefault()
        merk(valgt, m)
      }
    } else if (e.key.length === 1 && (taster.includes(e.key) || taster.includes(e.key.toUpperCase()) || (e.key === '-' && taster.includes(MINUS)))) {
      e.preventDefault()
      skriv(taster.includes(e.key) ? e.key : e.key.toUpperCase())
    }
  }

  const kant = brett.kant
  const bredde = kolonner <= 5 ? 72 : kolonner <= 6 ? 60 : kolonner <= 9 ? 50 : 40
  const forhold = brett.forhold ?? 1
  const sidebredde = (l?: string[]) => {
    if (!l) return 0
    const lengst = Math.max(...l.map((t) => Math.max(...t.split('\n').map((x) => x.length))))
    return Math.max(22, Math.ceil(lengst * 8) + 14)
  }
  const reserve = sidebredde(kant?.venstre) + sidebredde(kant?.hoyre)
  const minB = kolonner >= 8 ? 24 : 0
  const cellW = `min(${bredde}px, max(${minB}px, calc((100vw - ${64 + reserve}px) / ${kolonner})))`
  const cellH = `max(36px, calc(${cellW} / ${forhold}))`
  const tykk = (t: boolean) => (t ? `3px solid ${PAL.blekk}` : `1px solid ${luft ? PAL.blekk : PAL.linje}`)
  const hake = veksle?.visning === 'hake'
  const kantFont = `700 clamp(14px, 4vw, 19px)/1.15 ${FONT}`
  const kantFarge = PAL.petrol

  const tegnSvg = (tegn: '<' | '>', loddrett: boolean) => (
    <svg aria-hidden width="24" height="24" viewBox="0 0 18 18" style={{ display: 'block' }}>
      <polyline
        fill="none"
        stroke={PAL.korall_t}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={loddrett ? (tegn === '<' ? '4,12 9,6 14,12' : '4,6 9,12 14,6') : tegn === '<' ? '12,3 6,9 12,15' : '6,3 12,9 6,15'}
      />
    </svg>
  )

  const kakuroCelle = (c: BrettCelle, key: number) => (
    <div
      key={key}
      role="gridcell"
      aria-label={c.diag ? `Ledetall${c.diag.hoyre ? `, vannrett ${c.diag.hoyre}` : ''}${c.diag.ned ? `, loddrett ${c.diag.ned}` : ''}` : undefined}
      aria-hidden={c.diag ? undefined : true}
      style={{ width: cellW, height: cellH, background: PAL.blekk, position: 'relative', boxSizing: 'border-box', border: `1px solid ${PAL.linje}`, color: '#fff', font: `700 clamp(10px, 2.8vw, 14px)/1 ${FONT}` }}
    >
      {c.diag && (
        <>
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
            <line x1="0" y1="0" x2="100" y2="100" stroke="#fff" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          </svg>
          {c.diag.hoyre && <span style={{ position: 'absolute', right: 4, top: 3 }}>{c.diag.hoyre}</span>}
          {c.diag.ned && <span style={{ position: 'absolute', left: 4, bottom: 3 }}>{c.diag.ned}</span>}
        </>
      )}
    </div>
  )

  const kantTekst = (t: string, rad: boolean) => {
    const linjer = rad ? t.split(' ') : t.split('\n')
    return (
      <span style={{ display: 'flex', flexDirection: rad ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: rad ? 7 : 0, textAlign: 'center', font: kantFont, color: kantFarge }}>
        {linjer.map((l, k) => (
          <span key={k} style={hake && linjer.length > 1 && k === 0 ? { fontWeight: 600, fontSize: '.8em', color: PAL.dempet } : undefined}>
            {l}
          </span>
        ))}
      </span>
    )
  }

  const brettInnhold = (
    <div role="grid" aria-label={navn} onKeyDown={taste} style={{ display: 'flex', flexDirection: 'column', gap: luft ? 4 : 0, alignItems: 'center' }}>
      {rader.map((rad, r) => (
        <div role="row" key={r} style={{ display: 'flex', gap: luft ? 4 : 0 }}>
          {rad.map((c, k) => {
            const i = flatIdx(r, k)
            const sisteK = k === rad.length - 1
            const sisteR = r === rader.length - 1
            const kantStil: CSSProperties = luft
              ? { border: `2px solid ${PAL.blekk}`, borderRadius: 6 }
              : {
                  borderTop: tykk(c.tykk[0]),
                  borderLeft: tykk(c.tykk[3]),
                  borderRight: sisteK ? tykk(c.tykk[1]) : 'none',
                  borderBottom: sisteR ? tykk(c.tykk[2]) : 'none',
                }
            if (c.svart) {
              if (c.diag) return kakuroCelle(c, k)
              return <div key={k} role="gridcell" aria-hidden style={{ width: cellW, height: cellH, background: PAL.blekk, ...kantStil }} />
            }
            const rettig = rettFlat[i]
            const tomt = flate[i] === ''
            const sjekket = vis && !fasit && !c.gitt && rettig !== null
            const verdi = c.gitt ?? (fasit ? c.sol! : flate[i])
            const valgtNå = valgt === i
            const feil = sjekket && rettig === false
            const bakgrunn = c.gitt ? PAL.petrol_l : sjekket && (!veksle || feil) ? (rettig ? '#CFEBD9' : PAL.sennep_l) : valgtNå ? PAL.sennep_l : c.skygge ? '#F7D9CE' : '#fff'
            const fyllt = veksle?.visning === 'fyll' && verdi === '1'
            const innhold = veksle ? (veksle.visning === 'fyll' ? (verdi === 'x' ? '✕' : '') : verdi === '1' ? '✓' : verdi === 'x' ? '✗' : '') : verdi
            const farge = c.gitt ? PAL.blekk : veksle ? (verdi === 'x' ? PAL.dempet : feil ? PAL.korall_t : fasit ? PAL.korall_t : '#1B6B3E') : fasit ? PAL.korall_t : PAL.petrol
            return (
              <button
                key={k}
                ref={(el) => {
                  knapper.current[i] = el
                }}
                type="button"
                role="gridcell"
                tabIndex={valgtNå ? 0 : -1}
                aria-label={`${navn}, rad ${r + 1}, kolonne ${k + 1}${c.etikett ? `, ${c.etikett}` : ''}${c.skygge ? ', på diagonalen' : ''}${c.ulikhet?.h ? `, ${c.ulikhet.h === '<' ? 'mindre enn' : 'større enn'} ruta til høyre` : ''}${c.ulikhet?.v ? `, ${c.ulikhet.v === '<' ? 'mindre enn' : 'større enn'} ruta under` : ''}: ${c.gitt ? `gitt ${c.gitt}` : veksle ? (verdi === '1' ? (veksle.visning === 'fyll' ? 'fylt' : 'riktig') : verdi === 'x' ? (veksle.visning === 'fyll' ? 'krysset' : 'feil') : 'tom') : verdi || 'tom'}${sjekket ? (rettig ? ', riktig' : ', feil') : ''}`}
                aria-invalid={feil ? true : undefined}
                aria-selected={valgtNå}
                onClick={() => {
                  velg(i)
                  if (veksle) merk(i)
                }}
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
                  height: cellH,
                  display: 'grid',
                  placeItems: 'center',
                  cursor: c.gitt ? 'default' : 'pointer',
                  background: fyllt ? (feil ? PAL.korall : fasit ? PAL.korall_t : PAL.petrol) : bakgrunn,
                  color: farge,
                  font: `${c.gitt ? 700 : 600} ${veksle ? (hake ? 'clamp(18px, 5vw, 26px)' : 'clamp(12px, 3vw, 16px)') : maksTegn > 1 ? 'clamp(16px, 4.4vw, 22px)' : 'clamp(18px, 5vw, 26px)'}/1 ${FONT}`,
                  outline: valgtNå ? `3px solid ${PAL.korall}` : feil ? `2px dashed ${PAL.korall_t}` : 'none',
                  outlineOffset: valgtNå ? -3 : -2,
                  ...kantStil,
                }}
              >
                {c.bur && (
                  <span
                    aria-hidden
                    style={{
                      position: 'absolute',
                      pointerEvents: 'none',
                      inset: `${c.bur[0] ? 3 : 0}px ${c.bur[1] ? 3 : 0}px ${c.bur[2] ? 3 : 0}px ${c.bur[3] ? 3 : 0}px`,
                      borderStyle: 'dashed',
                      borderColor: PAL.korall_t,
                      borderWidth: `${c.bur[0] ? 1.5 : 0}px ${c.bur[1] ? 1.5 : 0}px ${c.bur[2] ? 1.5 : 0}px ${c.bur[3] ? 1.5 : 0}px`,
                    }}
                  />
                )}
                {c.etikett && (
                  <span aria-hidden style={{ position: 'absolute', left: c.bur ? 6 : 3, top: c.bur ? 4 : 1, font: `700 clamp(10px, 2.6vw, 13px)/1.1 ${FONT}`, color: c.bur ? PAL.korall_t : PAL.blekk }}>
                    {c.etikett}
                  </span>
                )}
                {innhold}
                {c.ulikhet?.h && (
                  <span aria-hidden style={{ position: 'absolute', right: -12, top: '50%', transform: 'translateY(-50%)', zIndex: 4, pointerEvents: 'none' }}>
                    {tegnSvg(c.ulikhet.h, false)}
                  </span>
                )}
                {c.ulikhet?.v && (
                  <span aria-hidden style={{ position: 'absolute', bottom: -12, left: '50%', transform: 'translateX(-50%)', zIndex: 4, pointerEvents: 'none' }}>
                    {tegnSvg(c.ulikhet.v, true)}
                  </span>
                )}
                {!veksle && sjekket && !rettig && !tomt && (
                  <span aria-hidden style={{ position: 'absolute', right: 3, bottom: 0, font: `800 11px/1 ${FONT}`, color: PAL.korall_t }}>
                    ✗
                  </span>
                )}
                {!veksle && sjekket && rettig && (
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
  )

  const medKant = kant && (kant.opp || kant.ned || kant.venstre || kant.hoyre)
  const kolonneRad = (l: string[]) => (
    <div style={{ display: 'flex' }}>
      {l.map((t, k) => (
        <div key={k} style={{ width: cellW, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', padding: '2px 0' }}>
          {t && kantTekst(t, false)}
        </div>
      ))}
    </div>
  )
  const nedRad = (l: string[]) => (
    <div style={{ display: 'flex' }}>
      {l.map((t, k) => (
        <div key={k} style={{ width: cellW, display: 'flex', justifyContent: 'center', padding: '2px 0' }}>
          {t && kantTekst(t, false)}
        </div>
      ))}
    </div>
  )
  const radKolonne = (l: string[], side: 'venstre' | 'hoyre') => (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {l.map((t, k) => (
        <div key={k} style={{ height: cellH, display: 'flex', alignItems: 'center', justifyContent: side === 'venstre' ? 'flex-end' : 'flex-start', padding: side === 'venstre' ? '0 8px 0 0' : '0 0 0 8px', whiteSpace: 'nowrap' }}>
          {t && kantTekst(t, side === 'venstre' && !hake)}
        </div>
      ))}
    </div>
  )

  const penner: Record<string, string> = veksle?.visning === 'fyll' ? { '1': '■ Fyll', x: '✕ Kryss' } : { x: '✗ Ikke', '1': '✓ Riktig' }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', maxWidth: '100%' }}>
      <Papir style={{ padding: 8, maxWidth: '100%', overflowX: 'auto', justifyContent: 'safe center' }}>
        {medKant ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'auto auto auto', alignItems: 'start', justifyContent: 'center' }}>
            <div />
            <div>{kant?.opp && kolonneRad(kant.opp)}</div>
            <div />
            <div>{kant?.venstre && radKolonne(kant.venstre, 'venstre')}</div>
            {brettInnhold}
            <div>{kant?.hoyre && radKolonne(kant.hoyre, 'hoyre')}</div>
            <div />
            <div>{kant?.ned && nedRad(kant.ned)}</div>
            <div />
          </div>
        ) : (
          brettInnhold
        )}
      </Papir>
      {!fasit && veksle && (
        <div role="group" aria-label="Penn" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          {veksle.merker.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={penn === m}
              onClick={() => setPenn(m)}
              style={{ ...trykk, minWidth: 112, minHeight: 48, fontSize: '1.05rem', fontWeight: 700, outline: penn === m ? `3px solid ${PAL.sennep}` : 'none', outlineOffset: 2 }}
            >
              {penner[m]}
            </button>
          ))}
        </div>
      )}
      {!fasit && !veksle && (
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
