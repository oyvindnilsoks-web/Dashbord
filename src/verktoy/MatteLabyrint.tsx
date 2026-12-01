// Labyrinter i matteheftet. Rutelabyrint og matte-labyrint løses på skjermen: eleven drar (mus) eller trykker (touch) gjennom rutene.
// Sirkellabyrinten er «Gjør på papir» med «Vis fasit» som tegner veien.
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { somTekstliste, type Svarverdi } from '../features/aktivitetshefte/tilstand'
import { FONT } from './MatteFigurer'
import { PAL } from '../features/mattehefte/farger'
import { apneKanter, feilRute, lesVei, rettVei, sirkelVei, skrivVei, steg, trykkSteg, type Avvist, type GaaLabyrint, type MatteLabyrint, type Rute, type RuteLabyrint, type SirkelLabyrint } from '../features/mattehefte/labyrint'
import { vis as visE, htmlTilTekst } from '../features/mattehefte/notasjon'
import { IGJEN, trykk } from './HefteGrunn'

const VEGG = PAL.blekk
const SVAR = PAL.petrol
const FASIT = PAL.korall

const tekstAv = (e: string) => htmlTilTekst(visE(e))

interface Geometri {
  W: number
  H: number
  /** Senter av rute (r, c). */
  senter: (r: number, c: number) => [number, number]
  /** Rute under et punkt i svg-koordinater, eller null. */
  rute: (x: number, y: number) => Rute | null
}

function geometri(o: GaaLabyrint): Geometri {
  if (o.type === 'maze_sq') {
    const m = 22
    return {
      W: o.cols * o.cs + 2 * m,
      H: o.rows * o.cs + 2 * m,
      senter: (r, c) => [m + c * o.cs + o.cs / 2, m + r * o.cs + o.cs / 2],
      rute: (x, y) => {
        const c = Math.floor((x - m) / o.cs)
        const r = Math.floor((y - m) / o.cs)
        return r >= 0 && c >= 0 && r < o.rows && c < o.cols ? [r, c] : null
      },
    }
  }
  const m = 38
  const topp = 10
  return {
    W: o.cols * o.cs + 2 * m,
    H: o.rows * o.cs + 20,
    senter: (r, c) => [m + c * o.cs + o.cs / 2, topp + r * o.cs + o.cs / 2],
    rute: (x, y) => {
      const c = Math.floor((x - m) / o.cs)
      const r = Math.floor((y - topp) / o.cs)
      return r >= 0 && c >= 0 && r < o.rows && c < o.cols ? [r, c] : null
    },
  }
}

const linje = (pts: [number, number][]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

function RuteVegger({ o }: { o: RuteLabyrint }) {
  const m = 22
  const { rows: R, cols: C, cs } = o
  const apne = apneKanter(o)
  const d: string[] = []
  const seg = (x1: number, y1: number, x2: number, y2: number) => d.push(`M${x1},${y1}L${x2},${y2}`)
  for (let c = 0; c < C; c++) {
    if (c !== o.start[1]) seg(m + c * cs, m, m + (c + 1) * cs, m)
    if (c !== o.end[1]) seg(m + c * cs, m + R * cs, m + (c + 1) * cs, m + R * cs)
  }
  for (let r = 0; r < R; r++) {
    seg(m, m + r * cs, m, m + (r + 1) * cs)
    seg(m + C * cs, m + r * cs, m + C * cs, m + (r + 1) * cs)
  }
  const par = (a: Rute, b: Rute) => `${a[0]},${a[1]}` < `${b[0]},${b[1]}` ? `${a[0]},${a[1]}|${b[0]},${b[1]}` : `${b[0]},${b[1]}|${a[0]},${a[1]}`
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) {
      if (r + 1 < R && !apne.has(par([r, c], [r + 1, c]))) seg(m + c * cs, m + (r + 1) * cs, m + (c + 1) * cs, m + (r + 1) * cs)
      if (c + 1 < C && !apne.has(par([r, c], [r, c + 1]))) seg(m + (c + 1) * cs, m + r * cs, m + (c + 1) * cs, m + (r + 1) * cs)
    }
  return (
    <>
      <path d={d.join('')} stroke={VEGG} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      <text x={m + o.start[1] * cs + cs / 2} y={m - 6} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={13} fill={PAL.korall_t}>START</text>
      <text x={m + o.end[1] * cs + cs / 2} y={m + R * cs + 17} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={13} fill={PAL.korall_t}>MÅL</text>
    </>
  )
}

function MatteRuter({ o, vei, feil }: { o: MatteLabyrint; vei: readonly Rute[]; feil: Rute | null }) {
  const m = 38
  const topp = 10
  const pa = new Set(vei.map((p) => `${p[0]},${p[1]}`))
  const rader = []
  for (let r = 0; r < o.rows; r++)
    for (let c = 0; c < o.cols; c++) {
      const x = m + c * o.cs
      const y = topp + r * o.cs
      const ende = (r === o.start[0] && c === o.start[1]) || (r === o.end[0] && c === o.end[1])
      const v = o.cells[r][c]
      rader.push(
        <g key={`${r},${c}`}>
          <rect x={x} y={y} width={o.cs} height={o.cs} fill={pa.has(`${r},${c}`) ? '#CDE7EC' : ende ? PAL.sennep_l : '#fff'} stroke={PAL.linje} strokeWidth={1.2} />
          <text x={x + o.cs / 2} y={y + o.cs / 2 + 5} textAnchor="middle" fontFamily={FONT} fontSize={o.rule === 'e24' ? 11.5 : 15} fontWeight={500} fill={PAL.blekk}>
            {o.rule === 'e24' ? tekstAv(v) : v}
          </text>
        </g>,
      )
    }
  return (
    <>
      {rader}
      <text x={m - 5} y={topp + o.start[0] * o.cs + o.cs / 2 - 3} textAnchor="end" fontFamily={FONT} fontWeight={700} fontSize={9.5} fill={PAL.korall_t}>START</text>
      <text x={m - 5} y={topp + o.start[0] * o.cs + o.cs / 2 + 10} textAnchor="end" fontFamily={FONT} fontWeight={700} fontSize={11} fill={PAL.korall_t}>▶</text>
      <text x={m + o.cols * o.cs + 5} y={topp + o.end[0] * o.cs + o.cs / 2 - 3} textAnchor="start" fontFamily={FONT} fontWeight={700} fontSize={9.5} fill={PAL.korall_t}>MÅL</text>
      <text x={m + o.cols * o.cs + 5} y={topp + o.end[0] * o.cs + o.cs / 2 + 10} textAnchor="start" fontFamily={FONT} fontWeight={700} fontSize={11} fill={PAL.korall_t}>▶</text>
      {feil && <rect x={m + feil[1] * o.cs + 1.5} y={topp + feil[0] * o.cs + 1.5} width={o.cs - 3} height={o.cs - 3} fill="none" stroke={IGJEN} strokeWidth={3} strokeDasharray="5 3" />}
    </>
  )
}

function Veistrek({ g, vei, farge, bredde, opacity = 0.85 }: { g: Geometri; vei: readonly Rute[]; farge: string; bredde: number; opacity?: number }) {
  if (!vei.length) return null
  const pts = vei.map(([r, c]) => g.senter(r, c))
  return pts.length > 1 ? (
    <polyline points={linje(pts)} fill="none" stroke={farge} strokeWidth={bredde} strokeLinejoin="round" strokeLinecap="round" opacity={opacity} />
  ) : (
    <circle cx={pts[0][0]} cy={pts[0][1]} r={bredde / 2} fill={farge} opacity={opacity} />
  )
}

const MELDING: Record<Avvist, string> = {
  start: 'Begynn ved START.',
  vegg: 'Der er det en vegg. Prøv en annen vei.',
  ikkeNabo: 'Gå til ruta ved siden av den du står i.',
  brukt: 'Du har vært i den ruta. Trykk på forrige rute for å gå et steg tilbake.',
}

/** Rutelabyrint og matte-labyrint: dra (mus) eller trykk (touch) gjennom rutene, fra START til MÅL. */
export function Labyrint({ o, sv, sett, vis, fasit }: { o: GaaLabyrint; sv: Svarverdi | undefined; sett: (v: Svarverdi) => void; vis: boolean; fasit: boolean }) {
  const vei = lesVei(somTekstliste(sv, 1)[0])
  const g = geometri(o)
  const apne = o.type === 'maze_sq' ? apneKanter(o) : undefined
  const svg = useRef<SVGSVGElement>(null)
  const drar = useRef(false)
  const sistePeker = useRef<string>('mus')
  const [melding, setMelding] = useState('')
  const bruk = (r: Rute | null, linjeSteg: boolean) => {
    if (!r) return
    const s = (linjeSteg ? trykkSteg : steg)(o, vei, r, apne)
    if (s.vei.length !== vei.length || s.vei.some((p, i) => p !== vei[i])) sett([skrivVei(s.vei)])
    setMelding(s.avvist ? MELDING[s.avvist] : '')
  }
  const rutePaaPeker = (e: PointerEvent | { clientX: number; clientY: number }): Rute | null => {
    const b = svg.current!.getBoundingClientRect()
    return g.rute(((e.clientX - b.left) * g.W) / b.width, ((e.clientY - b.top) * g.H) / b.height)
  }
  const feil = vis ? feilRute(o, vei) : null
  const framme = vei.length > 0 && vei[vei.length - 1][0] === o.end[0] && vei[vei.length - 1][1] === o.end[1]
  const riktig = rettVei(o, vei)
  const taster = (e: KeyboardEvent) => {
    const d: Record<string, Rute> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
    const k = d[e.key]
    if (!k) return
    e.preventDefault()
    const siste = vei[vei.length - 1] ?? o.start
    bruk(vei.length ? [siste[0] + k[0], siste[1] + k[1]] : o.start, false)
  }
  const bredde = o.type === 'maze_sq' ? Math.max(2.5, o.cs * 0.2) : Math.max(3, o.cs * 0.22)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ background: '#fff', borderRadius: 14, padding: 8, overflowX: 'auto', display: 'flex' }}>
        <svg
          ref={svg}
          viewBox={`0 0 ${g.W} ${g.H}`}
          role="application"
          aria-label={o.type === 'maze_sq' ? 'Labyrint. Dra eller trykk gjennom rutene fra START til MÅL. Piltastene flytter.' : 'Matte-labyrint. Gå fra START til MÅL gjennom rutene som passer med regelen. Piltastene flytter.'}
          tabIndex={0}
          onKeyDown={taster}
          onPointerDown={(e) => {
            sistePeker.current = e.pointerType
            if (e.pointerType === 'touch') return
            drar.current = true
            svg.current!.setPointerCapture(e.pointerId)
            bruk(rutePaaPeker(e), false)
          }}
          onPointerMove={(e) => {
            if (!drar.current || e.pointerType === 'touch') return
            bruk(rutePaaPeker(e), false)
          }}
          onPointerUp={() => (drar.current = false)}
          onPointerCancel={() => (drar.current = false)}
          onClick={(e) => {
            if (sistePeker.current === 'touch') bruk(rutePaaPeker(e), true)
          }}
          style={{ width: '100%', maxWidth: g.W * 1.25, minWidth: o.type === 'maze_math' ? Math.min(g.W, o.cols * 28 + 76) : undefined, height: 'auto', display: 'block', margin: '0 auto', flex: 'none', touchAction: 'pan-x pan-y', userSelect: 'none' }}
        >
          {o.type === 'maze_sq' ? <RuteVegger o={o} /> : <MatteRuter o={o} vei={vei} feil={feil} />}
          {fasit && <Veistrek g={g} vei={o.path} farge={FASIT} bredde={bredde} opacity={0.7} />}
          <Veistrek g={g} vei={vei} farge={SVAR} bredde={bredde} opacity={0.8} />
        </svg>
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" style={trykk} disabled={!vei.length} onClick={() => sett([skrivVei(vei.slice(0, -1))])}>
          ↶ Angre
        </button>
        <button type="button" style={trykk} disabled={!vei.length} onClick={() => (sett(['']), setMelding(''))}>
          Start på nytt
        </button>
        <span role="status" style={{ color: 'var(--color-dempet)', fontSize: '.95rem' }}>
          {melding ||
            (vis
              ? riktig
                ? 'Du fant veien!'
                : !vei.length
                  ? 'Du har ikke begynt ennå.'
                  : feil
                    ? 'Ruta med rød ring passer ikke med regelen.'
                    : framme
                      ? 'Noe er ikke helt riktig på veien.'
                      : 'Du er ikke framme ved MÅL ennå.'
              : vei.length
                ? `${vei.length} ruter${framme ? ' – du er ved MÅL. Trykk «Sjekk svar».' : ''}`
                : o.type === 'maze_sq'
                  ? 'Begynn ved START. Dra gjennom rutene, eller trykk på ruta du vil til (også langt unna, på rett linje).'
                  : 'Begynn i ruta ved START. Gå bare gjennom ruter som passer med regelen.')}
        </span>
      </div>
    </div>
  )
}

// ---------- Sirkellabyrint

export function SirkelFigur({ o, fasit }: { o: SirkelLabyrint; fasit: boolean }) {
  const R = o.rings
  const S = o.sectors
  const w = o.w
  const r0 = 36
  const m = 40
  const Rut = r0 + R * w
  const Wd = 2 * (Rut + m)
  const cx = Rut + m
  const cy = Rut + m
  const apne = apneKanter(o)
  const pt = (r: number, a: number): [number, number] => [cx + r * Math.cos(a), cy + r * Math.sin(a)]
  const ang = (s: number) => -Math.PI / 2 + (s * 2 * Math.PI) / S
  const par = (a: Rute, b: Rute) => (`${a[0]},${a[1]}` < `${b[0]},${b[1]}` ? `${a[0]},${a[1]}|${b[0]},${b[1]}` : `${b[0]},${b[1]}|${a[0]},${a[1]}`)
  const d: string[] = []
  const strek = (r1: number, a1: number, r2: number, a2: number) => {
    const [x1, y1] = pt(r1, a1)
    const [x2, y2] = pt(r2, a2)
    d.push(`M${x1.toFixed(1)},${y1.toFixed(1)}L${x2.toFixed(1)},${y2.toFixed(1)}`)
  }
  const bue = (r: number, a1: number, a2: number) => {
    const [x1, y1] = pt(r, a1)
    const [x2, y2] = pt(r, a2)
    d.push(`M${x1.toFixed(1)},${y1.toFixed(1)}A${r},${r} 0 0 1 ${x2.toFixed(1)},${y2.toFixed(1)}`)
  }
  for (let r = 0; r < R; r++) {
    const ri = r0 + r * w
    const ro = r0 + (r + 1) * w
    for (let s = 0; s < S; s++) {
      const a0 = ang(s)
      const a1 = ang(s + 1)
      if (!apne.has(par([r, s], [r, (s + 1) % S]))) strek(ri, a1, ro, a1)
      if (r < R - 1) {
        if (!apne.has(par([r, s], [r + 1, s]))) bue(ro, a0, a1)
      } else if (s !== o.start[1]) bue(ro, a0, a1)
      if (r === 0 && s !== o.center[1]) bue(ri, a0, a1)
    }
  }
  const stjerne = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const rr = i % 2 === 0 ? 18 : 8
    return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`
  }).join(' ')
  const sa = (ang(o.start[1]) + ang(o.start[1] + 1)) / 2
  const vei: [number, number][] = [
    pt(Rut + 12, sa),
    ...sirkelVei(o).map(([r, s]) => pt(r0 + (r + 0.5) * w, (ang(s) + ang(s + 1)) / 2)),
    [cx, cy],
  ]
  const [sx, sy] = pt(Rut + 15, sa)
  return (
    <div style={{ background: '#fff', borderRadius: 14, padding: 8, overflowX: 'auto', display: 'flex', justifyContent: 'center' }}>
      <svg viewBox={`0 0 ${Wd} ${Wd}`} role="img" aria-label="Sirkellabyrint. Finn veien fra START på utsiden inn til stjernen i midten." style={{ width: '100%', maxWidth: Wd, height: 'auto' }}>
        <path d={d.join('')} stroke={VEGG} strokeWidth={2.4} strokeLinecap="round" fill="none" />
        <polygon points={stjerne} fill={PAL.sennep} stroke={PAL.blekk} strokeWidth={1.6} />
        {fasit ? (
          <polyline points={linje(vei)} fill="none" stroke={FASIT} strokeWidth={3.6} strokeLinejoin="round" strokeLinecap="round" />
        ) : (
          <text x={sx} y={sy + 4} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={13} fill={PAL.korall_t}>START</text>
        )}
      </svg>
    </div>
  )
}

/** Statisk figur for lærervisningen: labyrinten med fasitveien. */
export function LabyrintFasit({ o }: { o: GaaLabyrint | SirkelLabyrint }) {
  if (o.type === 'maze_circle') return <SirkelFigur o={o} fasit />
  const g = geometri(o)
  return (
    <div style={{ background: '#fff', borderRadius: 10, padding: 6, maxWidth: Math.min(g.W, 420) }}>
      <svg viewBox={`0 0 ${g.W} ${g.H}`} role="img" aria-label="Labyrint med fasitveien" style={{ width: '100%', height: 'auto', display: 'block' }}>
        {o.type === 'maze_sq' ? <RuteVegger o={o} /> : <MatteRuter o={o} vei={[]} feil={null} />}
        <Veistrek g={g} vei={o.path} farge={FASIT} bredde={o.type === 'maze_sq' ? Math.max(2.5, o.cs * 0.2) : Math.max(3, o.cs * 0.22)} opacity={0.8} />
      </svg>
    </div>
  )
}
