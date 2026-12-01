// Tegneoppgaver i matteheftet: tall til tall (trykk prikkene i rekkefølge), speiling og tegning etter rutenett (trykk punkt til punkt)
// og fargelegg etter svar (velg farge og trykk ruta). Tegnet som SVG på «papir».
import { useRef, useState, type CSSProperties } from 'react'
import { somTekstliste, type Svarverdi } from '../features/aktivitetshefte/tilstand'
import { PAL, kontrast } from '../features/mattehefte/farger'
import { vis as visE } from '../features/mattehefte/notasjon'
import {
  erHvit,
  fasitStykker,
  grunnstykker,
  lesStykker,
  nesteVerdi,
  prikkEtiketter,
  prikkerFerdig,
  prikkLinjer,
  prikker,
  rettFargeCelle,
  rettLinjer,
  skrivStykker,
  vekslStykke,
  type Fargeoppgave,
  type Linjestykke,
  type Linjeoppgave,
  type Pkt,
  type Prikkoppgave,
} from '../features/mattehefte/tegning'
import type { Strek } from '../features/mattehefte/typer'
import { IGJEN, OK, trykk } from './HefteGrunn'
import { FONT, Html } from './MatteFigurer'

const PAPIRSTIL: CSSProperties = { background: '#fff', borderRadius: 14, padding: 8, overflowX: 'auto', display: 'flex', justifyContent: 'center' }
const FASIT = PAL.korall
const ELEV = '#1F7A8C'

// ---------- Tall til tall

const FIGURFARGE: Record<string, string> = { tree: '#2E9B57', star: '#F5C531', house: '#E58A6B', snow: '#BFE3F2', reindeer: '#B98255', ginger: '#C98A4B', gift: '#D6432A' }
const PAD = 16

export function PrikkerSvg({ o, n, onTrykk, feilIdx, zoom = 1 }: { o: Prikkoppgave; n: number; onTrykk?: (x: number, y: number) => void; feilIdx?: number | null; zoom?: number }) {
  const sc = o.px / o.w
  const Hh = o.h * sc
  const ps = prikker(o)
  const et = prikkEtiketter(o)
  const ferdig = prikkerFerdig(o, n)
  const linjer = prikkLinjer(o, n)
  const farge = FIGURFARGE[o.shape] ?? PAL.petrol_l
  const svg = useRef<SVGSVGElement>(null)
  return (
    <svg
      ref={svg}
      viewBox={`${-PAD} ${-PAD} ${o.px + 2 * PAD} ${Hh + 2 * PAD}`}
      role="img"
      aria-label={`Prikk til prikk: ${n} av ${ps.length} prikker koblet`}
      onClick={(e) => {
        if (!onTrykk) return
        const b = svg.current!.getBoundingClientRect()
        onTrykk(((e.clientX - b.left) / b.width) * (o.px + 2 * PAD) - PAD, ((e.clientY - b.top) / b.height) * (Hh + 2 * PAD) - PAD)
      }}
      style={{ width: `${zoom * 100}%`, maxWidth: (o.px + 2 * PAD) * zoom, height: 'auto', display: 'block', cursor: onTrykk ? 'pointer' : undefined, flex: 'none' }}
    >
      {ferdig &&
        o.strokes.map((s, i) =>
          s.closed ? <polygon key={i} points={s.pts.map(([x, y]) => `${x * sc},${y * sc}`).join(' ')} fill={farge} stroke="none" /> : null,
        )}
      {linjer.map((l, i) => (
        <polyline key={i} points={l.map(([x, y]) => `${x * sc},${y * sc}`).join(' ')} fill="none" stroke={ferdig ? PAL.blekk : ELEV} strokeWidth={ferdig ? 2.4 : 3} strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {ps.map((p, i) => {
        const tatt = i < n
        return (
          <g key={i}>
            {p.forste && <circle cx={p.x * sc} cy={p.y * sc} r={7.9} fill="none" stroke={PAL.korall} strokeWidth={2} />}
            <circle cx={p.x * sc} cy={p.y * sc} r={tatt ? 4.2 : 3.4} fill={tatt ? ELEV : PAL.blekk} />
            {feilIdx === i && <circle cx={p.x * sc} cy={p.y * sc} r={11} fill="none" stroke={IGJEN} strokeWidth={2.5} strokeDasharray="4 3" />}
          </g>
        )
      })}
      {!ferdig &&
        et.map((l, i) => (
          <text key={i} x={l.x} y={l.y + o.fs * 0.34} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={o.fs} fill={PAL.blekk} stroke="#fff" strokeWidth={3} paintOrder="stroke">
            {l.tekst}
          </text>
        ))}
    </svg>
  )
}

export function Prikker({ o, sv, sett, vis, fasit }: { o: Prikkoppgave; sv: Svarverdi | undefined; sett: (v: Svarverdi) => void; vis: boolean; fasit: boolean }) {
  const ps = prikker(o)
  const n = Math.max(0, Math.min(ps.length, Number(somTekstliste(sv, 1)[0]) || 0))
  const [melding, setMelding] = useState('')
  const [feil, setFeil] = useState<number | null>(null)
  const [zoom, setZoom] = useState(1)
  const ferdig = prikkerFerdig(o, n)
  const sc = o.px / o.w
  const trykkPaa = (x: number, y: number) => {
    if (ferdig) return
    let best = -1
    let avs = Infinity
    ps.forEach((p, i) => {
      const a = Math.hypot(p.x * sc - x, p.y * sc - y)
      if (a < avs) [best, avs] = [i, a]
    })
    if (best < 0 || avs > 26) return
    if (best === n) {
      setMelding('')
      setFeil(null)
      sett([String(n + 1)])
    } else if (best < n) {
      setMelding('Den prikken er allerede koblet.')
      setFeil(null)
    } else {
      setMelding(`Ikke den prikken. Se etter tallet ${nesteVerdi(o, n)}${o.mode === 'calc' ? ' (regn ut regnestykkene)' : ''}.`)
      setFeil(best)
    }
  }
  const kvitt = (
    <PrikkerSvg o={o} n={fasit ? ps.length : n} onTrykk={trykkPaa} feilIdx={feil} zoom={zoom} />
  )
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ ...PAPIRSTIL, justifyContent: zoom > 1 ? 'flex-start' : 'center' }}>{kvitt}</div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" style={trykk} disabled={n === 0} onClick={() => (sett([String(n - 1)]), setMelding(''), setFeil(null))}>
          ↶ Angre
        </button>
        <button type="button" style={trykk} disabled={n === 0} onClick={() => (sett(['0']), setMelding(''), setFeil(null))}>
          Start på nytt
        </button>
        <button type="button" style={trykk} onClick={() => setZoom(zoom >= 2 ? 1 : zoom + 0.5)} aria-label="Forstørr bildet">
          🔍 {zoom >= 2 ? 'Normal størrelse' : 'Forstørr'}
        </button>
        <span role="status" style={{ color: ferdig ? OK : melding ? IGJEN : 'var(--color-dempet)', fontWeight: ferdig ? 700 : 400 }}>
          {ferdig
            ? 'Flott! Alle prikkene er koblet, og figuren er ferdig.'
            : melding || (n === 0 ? `Trykk på prikken som viser ${nesteVerdi(o, 0)}${o.mode === 'calc' ? ' (regn ut regnestykkene)' : ''}.` : `${n} av ${ps.length} prikker. Finn nå: ${nesteVerdi(o, n)}`)}
        </span>
        {vis && !ferdig && <span style={{ color: IGJEN, fontWeight: 600 }}>Ikke ferdig ennå</span>}
      </div>
    </div>
  )
}

// ---------- Speiling og tegning etter rutenett

const PADG = 8

function Rutenett({
  o,
  linjer,
  elev,
  fasit,
  aktiv,
  onPunkt,
  bra,
  feil,
  etikett,
}: {
  o: Linjeoppgave
  linjer: readonly Strek[]
  elev?: readonly Linjestykke[]
  fasit?: readonly Linjestykke[]
  aktiv?: Pkt | null
  onPunkt?: (p: Pkt) => void
  bra?: Set<string>
  feil?: Set<string>
  etikett: string
}) {
  const { w, h, cell } = o
  const W = w * cell + 2 * PADG
  const H = h * cell + 2 * PADG
  const P = ([x, y]: Pkt) => `${PADG + x * cell},${PADG + y * cell}`
  const svg = useRef<SVGSVGElement>(null)
  const a = o.type === 'mirror' ? (o.axis.at ?? 0) : 0
  const ax = o.type === 'mirror' ? (o.axis.k === 'v' ? [a, 0, a, h] : o.axis.k === 'h' ? [0, a, w, a] : [0, 0, w, h]) : null
  const farge = (s: Linjestykke) => {
    if (!bra || !feil) return ELEV
    const deler = grunnstykker(s)
    return deler.every((d) => bra.has(d)) ? OK : IGJEN
  }
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${W} ${H}`}
      role={onPunkt ? 'application' : 'img'}
      aria-label={etikett}
      onClick={(e) => {
        if (!onPunkt) return
        const b = svg.current!.getBoundingClientRect()
        const x = Math.round((((e.clientX - b.left) / b.width) * W - PADG) / cell)
        const y = Math.round((((e.clientY - b.top) / b.height) * H - PADG) / cell)
        onPunkt([Math.max(0, Math.min(w, x)), Math.max(0, Math.min(h, y))])
      }}
      style={{ width: '100%', maxWidth: W * 1.45, height: 'auto', display: 'block', cursor: onPunkt ? 'crosshair' : undefined, flex: 'none' }}
    >
      <rect x={PADG} y={PADG} width={w * cell} height={h * cell} fill="#fff" />
      {Array.from({ length: w + 1 }, (_, i) => (
        <line key={`v${i}`} x1={PADG + i * cell} y1={PADG} x2={PADG + i * cell} y2={PADG + h * cell} stroke={PAL.linje} strokeWidth={i === 0 || i === w ? 1.6 : 0.9} />
      ))}
      {Array.from({ length: h + 1 }, (_, j) => (
        <line key={`h${j}`} x1={PADG} y1={PADG + j * cell} x2={PADG + w * cell} y2={PADG + j * cell} stroke={PAL.linje} strokeWidth={j === 0 || j === h ? 1.6 : 0.9} />
      ))}
      {fasit?.map((s, i) => (
        <polyline key={`f${i}`} points={`${P(s[0])} ${P(s[1])}`} stroke={FASIT} strokeWidth={3.4} strokeLinecap="round" opacity={0.75} fill="none" />
      ))}
      {linjer.map((l, i) => {
        const pts = l.pts.map(P).join(' ')
        return l.closed ? (
          <polygon key={i} points={pts} fill="none" stroke={PAL.blekk} strokeWidth={3.4} strokeLinejoin="round" />
        ) : (
          <polyline key={i} points={pts} fill="none" stroke={PAL.blekk} strokeWidth={3.4} strokeLinejoin="round" strokeLinecap="round" />
        )
      })}
      {elev?.map((s, i) => (
        <polyline key={`e${i}`} points={`${P(s[0])} ${P(s[1])}`} stroke={farge(s)} strokeWidth={3.4} strokeLinecap="round" fill="none" />
      ))}
      {ax && <line x1={PADG + ax[0] * cell} y1={PADG + ax[1] * cell} x2={PADG + ax[2] * cell} y2={PADG + ax[3] * cell} stroke={PAL.korall_t} strokeWidth={2.6} strokeDasharray="8 5" />}
      {onPunkt &&
        Array.from({ length: (w + 1) * (h + 1) }, (_, i) => {
          const x = i % (w + 1)
          const y = Math.floor(i / (w + 1))
          return <circle key={i} cx={PADG + x * cell} cy={PADG + y * cell} r={aktiv && aktiv[0] === x && aktiv[1] === y ? 6 : 1.8} fill={aktiv && aktiv[0] === x && aktiv[1] === y ? ELEV : PAL.dempet} opacity={aktiv && aktiv[0] === x && aktiv[1] === y ? 1 : 0.55} />
        })}
    </svg>
  )
}

export function Linjetegning({ o, sv, sett, vis, fasit }: { o: Linjeoppgave; sv: Svarverdi | undefined; sett: (v: Svarverdi) => void; vis: boolean; fasit: boolean }) {
  const tekst = somTekstliste(sv, 1)[0]
  const elev = lesStykker(tekst)
  const [aktiv, setAktiv] = useState<Pkt | null>(null)
  const res = rettLinjer(o, tekst)
  const punkt = (p: Pkt) => {
    if (!aktiv) return setAktiv(p)
    if (aktiv[0] === p[0] && aktiv[1] === p[1]) return setAktiv(null)
    const ny = vekslStykke(elev, [aktiv, p])
    sett([skrivStykker(ny)])
    setAktiv(p)
  }
  const sjekket = vis
  const note = o.type === 'mirror' ? { v: 'Symmetrilinja (loddrett)', h: 'Symmetrilinja (vannrett)', d: 'Symmetrilinja (på skrå)' }[o.axis.k] : ''
  const fasitStrek = fasit ? fasitStykker(o) : undefined
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ ...PAPIRSTIL, flexWrap: 'wrap', gap: 14, alignItems: 'flex-start', justifyContent: 'center' }}>
        {o.type === 'gridcopy' ? (
          <>
            <figure style={{ margin: 0, flex: '1 1 200px', maxWidth: o.w * o.cell * 1.45 + 16, color: PAL.blekk }}>
              <Rutenett o={o} linjer={o.lines} etikett="Figuren som skal tegnes av" />
              <figcaption style={{ textAlign: 'center', fontSize: '.85rem' }}>Figuren</figcaption>
            </figure>
            <figure style={{ margin: 0, flex: '1 1 200px', maxWidth: o.w * o.cell * 1.45 + 16, color: PAL.blekk }}>
              <Rutenett o={o} linjer={[]} elev={elev} fasit={fasitStrek} aktiv={aktiv} onPunkt={punkt} bra={sjekket ? res.bra : undefined} feil={sjekket ? res.feil : undefined} etikett="Din tegning. Trykk på ett punkt og så på neste punkt for å tegne en strek." />
              <figcaption style={{ textAlign: 'center', fontSize: '.85rem' }}>Din tegning</figcaption>
            </figure>
          </>
        ) : (
          <figure style={{ margin: 0, flex: '1 1 260px', maxWidth: o.w * o.cell * 1.45 + 16, color: PAL.blekk }}>
            <Rutenett o={o} linjer={o.lines} elev={elev} fasit={fasitStrek} aktiv={aktiv} onPunkt={punkt} bra={sjekket ? res.bra : undefined} feil={sjekket ? res.feil : undefined} etikett="Rutenett med halve figuren og symmetrilinja. Trykk på ett punkt og så på neste punkt for å tegne en strek." />
            <figcaption style={{ textAlign: 'center', fontSize: '.85rem', color: PAL.korall_t }}>
              <b>- - -</b> {note}
            </figcaption>
          </figure>
        )}
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" style={trykk} disabled={!elev.length} onClick={() => (sett([skrivStykker(elev.slice(0, -1))]), setAktiv(null))}>
          ↶ Angre
        </button>
        <button type="button" style={trykk} disabled={!elev.length} onClick={() => (sett(['']), setAktiv(null))}>
          Visk ut alt
        </button>
        <span role="status" style={{ color: 'var(--color-dempet)', fontSize: '.95rem' }}>
          {sjekket
            ? res.riktig
              ? 'Riktig! Tegningen stemmer.'
              : `${res.feil.size ? `${res.feil.size} ${res.feil.size === 1 ? 'del er' : 'deler er'} feil (røde). ` : ''}${res.mangler ? `${res.mangler} ${res.mangler === 1 ? 'del mangler' : 'deler mangler'}.` : ''}`
            : aktiv
              ? 'Trykk på neste punkt for å trekke en strek. Trykk på samme punkt igjen for å avslutte.'
              : 'Trykk på et punkt, og så på neste punkt, for å tegne en strek. Tegn en strek på nytt for å fjerne den.'}
        </span>
      </div>
    </div>
  )
}

/** Statisk figur for lærervisningen: speilbildet / avtegningen i korall. */
export function LinjeFasit({ o }: { o: Linjeoppgave }) {
  return (
    <div style={{ background: '#fff', borderRadius: 10, padding: 6, maxWidth: 300, display: 'flex' }}>
      <Rutenett o={o} linjer={o.type === 'mirror' ? o.lines : []} fasit={fasitStykker(o)} etikett="Fasit: tegningen i korall" />
    </div>
  )
}

// ---------- Fargelegg etter svar

const textFarge = (hex: string) => (kontrast(hex, '#12303A') >= kontrast(hex, '#ffffff') ? '#12303A' : '#ffffff')

export function FargeBilde({ o, cs = 20 }: { o: Fargeoppgave; cs?: number }) {
  const hex = Object.fromEntries(o.legend.map((l) => [l.key, l.hex]))
  const kol = o.pic[0].length
  return (
    <svg viewBox={`0 0 ${kol * cs} ${o.pic.length * cs}`} role="img" aria-label="Det ferdige bildet" style={{ width: '100%', maxWidth: kol * cs * 1.5, height: 'auto', display: 'block', border: `1px solid ${PAL.linje}` }}>
      {o.pic.map((rad, r) => [...rad].map((k, c) => <rect key={`${r},${c}`} x={c * cs} y={r * cs} width={cs} height={cs} fill={hex[k]} />))}
    </svg>
  )
}

export function Fargelegg({ o, sv, sett, vis, fasit }: { o: Fargeoppgave; sv: Svarverdi | undefined; sett: (v: Svarverdi) => void; vis: boolean; fasit: boolean }) {
  const kol = o.pic[0].length
  const rader = o.pic.length
  const s = somTekstliste(sv, kol * rader)
  const farger = o.legend.filter((l) => !erHvit(o, l.key))
  const [valgt, setValgt] = useState<string>(farger[0]?.key ?? '')
  const hex = Object.fromEntries(o.legend.map((l) => [l.key, l.hex]))
  const fyll = (i: number, k: string) => {
    if (s[i] === k) return
    sett(s.map((x, q) => (q === i ? k : x)))
  }
  const trykkRute = (i: number) => sett(s.map((x, q) => (q === i ? (x === valgt ? '' : valgt) : x)))
  const alleRette = s.every((v, i) => rettFargeCelle(o, Math.floor(i / kol), i % kol, v)) && s.some(Boolean)
  const feilAntall = s.filter((v, i) => !rettFargeCelle(o, Math.floor(i / kol), i % kol, v)).length
  const cs = Math.max(34, Math.min(o.cs, 64))
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div role="group" aria-label="Fargekode. Velg en farge, og trykk på ruter som skal ha den." style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', background: PAL.sennep_l, color: PAL.blekk, borderRadius: 12, padding: '8px 10px' }}>
        <strong style={{ fontSize: '.95rem' }}>Fargekode:</strong>
        {o.legend.map((l) =>
          erHvit(o, l.key) ? (
            <span key={l.key} style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0 8px', color: PAL.dempet }}>
              <span aria-hidden style={{ width: 22, height: 22, borderRadius: 5, border: `1.5px dashed ${PAL.blekk}`, background: '#fff' }} />
              <b>{l.v}</b> = hvit (ingen farge)
            </span>
          ) : (
            <button
              key={l.key}
              type="button"
              aria-pressed={valgt === l.key}
              onClick={() => setValgt(l.key)}
              style={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0 10px', borderRadius: 10, border: `2.5px solid ${valgt === l.key ? PAL.blekk : 'transparent'}`, background: valgt === l.key ? '#fff' : 'transparent', fontWeight: 600 }}
            >
              <span aria-hidden style={{ width: 24, height: 24, borderRadius: 6, border: `1.5px solid ${PAL.blekk}`, background: l.hex }} />
              <b>{l.v}</b> = {l.navn}
            </button>
          ),
        )}
      </div>
      <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
        <div role="group" aria-label="Rutene som skal fargelegges" style={{ display: 'grid', gridTemplateColumns: `repeat(${kol}, minmax(0, 1fr))`, width: '100%', maxWidth: kol * cs, margin: '0 auto', border: `1px solid ${PAL.blekk}` }}>
          {s.map((v, i) => {
            const r = Math.floor(i / kol)
            const c = i % kol
            const bg = v ? hex[v] : '#ffffff'
            const galt = vis && !rettFargeCelle(o, r, c, v)
            const uttrykk = visE(o.cells[r][c])
            return (
              <button
                key={i}
                type="button"
                aria-label={`Rute ${r + 1}, ${c + 1}: ${o.cells[r][c].replace(/\*/g, ' ganger ').replace(/-/g, ' minus ')}${v ? `, farget ${o.legend.find((l) => l.key === v)?.navn}` : ''}`}
                onClick={() => trykkRute(i)}
                onPointerEnter={(e) => e.buttons === 1 && e.pointerType === 'mouse' && valgt && fyll(i, valgt)}
                style={{ all: 'unset', boxSizing: 'border-box', minWidth: 0, aspectRatio: '1 / 1', overflow: 'hidden', border: `1px solid ${PAL.blekk}55`, background: bg, color: textFarge(bg), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: `clamp(8px, 2.4vw, ${Math.min(o.fs, cs * 0.3)}px)`, fontFamily: FONT, whiteSpace: 'nowrap', cursor: 'pointer', outlineOffset: -3, boxShadow: galt ? `inset 0 0 0 3px ${IGJEN}` : undefined }}
              >
                <Html h={uttrykk} />
              </button>
            )
          })}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" style={trykk} disabled={!s.some(Boolean)} onClick={() => sett(s.map(() => ''))}>
          Start på nytt
        </button>
        <span role="status" style={{ color: 'var(--color-dempet)', fontSize: '.95rem' }}>
          {vis ? (alleRette ? 'Alle rutene er riktige! Se bildet under.' : `${feilAntall} ruter er ikke riktige ennå (rød kant, eller de mangler farge).`) : 'Regn ut svaret i ruta, finn svaret i fargekoden, og trykk på ruta med den fargen. Trykk på en farget rute igjen for å fjerne fargen.'}
        </span>
      </div>
      {((vis && alleRette) || fasit) && (
        <figure style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 4, maxWidth: 320 }}>
          <FargeBilde o={o} />
          <figcaption style={{ fontSize: '.85rem', color: 'var(--color-dempet)' }}>{fasit && !alleRette ? 'Fasit: slik skal bildet se ut.' : 'Det ferdige bildet'}</figcaption>
        </figure>
      )}
    </div>
  )
}
