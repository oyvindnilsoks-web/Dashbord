// Tegneoppgaver i matteheftet: tall til tall (dots), speiling og tegning (mirror, gridcopy) og fargelegg etter svar (colorcode).
// Ren logikk uten DOM. Koordinater: `dots` bruker tegnefelt 0-100, `mirror`/`gridcopy` hele rutenettpunkter [x, y].
import { regn } from './uttrykk'
import type { Oppg, Strek } from './typer'

type G<T extends Oppg['type']> = Extract<Oppg, { type: T }>
export type Prikkoppgave = G<'dots'>
export type Speiloppgave = G<'mirror'>
export type Rutenettoppgave = G<'gridcopy'>
export type Fargeoppgave = G<'colorcode'>
export type Linjeoppgave = Speiloppgave | Rutenettoppgave

// ---------- Tall til tall

export interface Prikk {
  /** Nummer i rekken, 1..N. */
  k: number
  x: number
  y: number
  strek: number
  /** Første prikk i streken (ringes rundt). */
  forste: boolean
  /** Teksten ved prikken (tallet eller regnestykket). */
  tekst: string
  /** Tallet prikken står for. */
  verdi: number
}

export function prikker(o: Prikkoppgave): Prikk[] {
  const ut: Prikk[] = []
  o.strokes.forEach((s, si) =>
    s.pts.forEach(([x, y], i) => {
      const k = ut.length + 1
      ut.push({ k, x, y, strek: si, forste: i === 0, tekst: o.labels[k - 1], verdi: o.vals[k - 1] })
    }),
  )
  return ut
}

/** Tallet eleven skal lete etter som neste prikk (etter at `n` prikker er koblet). */
export const nesteVerdi = (o: Prikkoppgave, n: number): number => o.vals[n]

/** Linjestykkene som er tegnet etter at `n` prikker er koblet. Lukkede streker kobles tilbake til start når alle prikkene i streken er tatt. */
export function prikkLinjer(o: Prikkoppgave, n: number): [number, number][][] {
  const ut: [number, number][][] = []
  let start = 0
  for (const s of o.strokes) {
    const tatt = Math.max(0, Math.min(s.pts.length, n - start))
    const pts = s.pts.slice(0, tatt)
    if (pts.length >= 2) ut.push(s.closed && tatt === s.pts.length ? [...pts, pts[0]] : pts)
    start += s.pts.length
  }
  return ut
}

export const prikkerFerdig = (o: Prikkoppgave, n: number) => n >= o.vals.length

/** Er veien rett? Eleven har koblet alle prikkene i rekkefølge. */
export const rettPrikker = (o: Prikkoppgave, svar: string) => Number(svar) === o.vals.length

/** Plasserer tallene ved prikkene så de ikke havner oppå andre prikker eller tall (samme regler som i papirheftet). Koordinater i tegnefelt × (px / w). */
export interface Etikett {
  x: number
  y: number
  tekst: string
}

function innenfor(poly: readonly (readonly [number, number])[], p: readonly [number, number]): boolean {
  const [x, y] = p
  let c = false
  const n = poly.length
  for (let i = 0; i < n; i++) {
    const [x1, y1] = poly[i]
    const [x2, y2] = poly[(i + 1) % n]
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) c = !c
  }
  return c
}

export function prikkEtiketter(o: Prikkoppgave, rdot = 3.4, pad = 16): Etikett[] {
  const sc = o.px / o.w
  const hoyde = o.h * sc
  const alle = o.strokes.flatMap((s) => s.pts.map(([x, y]) => [x * sc, y * sc] as [number, number]))
  const plassert: [number, number, number, number][] = []
  const ledig = (bx: number, by: number, hw: number, hh: number, eier: number) => {
    if (bx - hw < -pad || bx + hw > o.px + pad || by - hh < -pad || by + hh > hoyde + pad) return false
    for (let j = 0; j < alle.length; j++) {
      if (j === eier) continue
      const [dx, dy] = alle[j]
      if (bx - hw - rdot < dx && dx < bx + hw + rdot && by - hh - rdot < dy && dy < by + hh + rdot) return false
    }
    return !plassert.some(([ox, oy, ow, oh]) => Math.abs(bx - ox) < hw + ow && Math.abs(by - oy) < hh + oh)
  }
  const ut: Etikett[] = []
  let k = 0
  let forsteIdx = 0
  for (const s of o.strokes) {
    const P = s.pts.map(([x, y]) => [x * sc, y * sc] as [number, number])
    const n = P.length
    const cx = P.reduce((a, p) => a + p[0], 0) / n
    const cy = P.reduce((a, p) => a + p[1], 0) / n
    for (let i = 0; i < n; i++) {
      k++
      const [x, y] = P[i]
      const a = s.closed ? P[(i - 1 + n) % n] : P[Math.max(i - 1, 0)]
      const b = s.closed ? P[(i + 1) % n] : P[Math.min(i + 1, n - 1)]
      const tx = b[0] - a[0]
      const ty = b[1] - a[1]
      const L = Math.hypot(tx, ty) || 1
      let nx = ty / L
      let ny = -tx / L
      if (s.closed) {
        if (innenfor(P, [x + nx * 6, y + ny * 6])) [nx, ny] = [-nx, -ny]
      } else if (nx * (x - cx) + ny * (y - cy) < 0) [nx, ny] = [-nx, -ny]
      const txt = o.labels[k - 1]
      const hw = (3.7 * txt.length * o.fs) / 12
      const hh = (6.2 * o.fs) / 12
      const eier = forsteIdx + i
      const base = Math.atan2(ny, nx)
      let best: [number, number] | null = null
      for (const distF of [1.0, 1.5, 2.1]) {
        for (const da of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4, 3.14159]) {
          const ca = Math.cos(base + da)
          const sa = Math.sin(base + da)
          const d = (rdot + 3.5 + Math.abs(ca) * hw + Math.abs(sa) * hh) * distF
          const lx = x + ca * d
          const ly = y + sa * d
          if (ledig(lx, ly, hw, hh, eier)) {
            best = [lx, ly]
            break
          }
        }
        if (best) break
      }
      if (!best) {
        const d = rdot + 3.5 + Math.abs(nx) * hw + Math.abs(ny) * hh
        best = [x + nx * d, y + ny * d]
      }
      plassert.push([best[0], best[1], hw, hh])
      ut.push({ x: best[0], y: best[1], tekst: txt })
    }
    forsteIdx += n
  }
  return ut
}

// ---------- Speiling og tegning etter rutenett

export type Pkt = [number, number]
export type Linjestykke = [Pkt, Pkt]

/** Speilbildet av et punkt om symmetrilinja. */
export function speil(p: Pkt, axis: Speiloppgave['axis']): Pkt {
  const a = axis.at ?? 0
  return axis.k === 'v' ? [2 * a - p[0], p[1]] : axis.k === 'h' ? [p[0], 2 * a - p[1]] : [p[1], p[0]]
}

/** Streker som linjestykker mellom hjørner (lukkede streker kobles tilbake til første punkt). */
export function stykker(linjer: readonly Strek[]): Linjestykke[] {
  const ut: Linjestykke[] = []
  for (const l of linjer) {
    const n = l.pts.length
    for (let i = 0; i + 1 < n; i++) ut.push([l.pts[i], l.pts[i + 1]])
    if (l.closed && n > 2) ut.push([l.pts[n - 1], l.pts[0]])
  }
  return ut
}

export const speilLinjer = (o: Speiloppgave): Strek[] => o.lines.map((l) => ({ closed: l.closed, pts: l.pts.map((p) => speil(p, o.axis)) }))

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b))
const nokkelPkt = (p: Pkt) => `${p[0]},${p[1]}`

/** Deler et linjestykke i de minste delene mellom rutenettpunkter, så en lang strek og flere korte er det samme. Nøkler uavhengig av retning. */
export function grunnstykker(s: Linjestykke): string[] {
  const [a, b] = s
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const g = gcd(dx, dy)
  if (g === 0) return []
  const ut: string[] = []
  for (let i = 0; i < g; i++) {
    const p: Pkt = [a[0] + (dx / g) * i, a[1] + (dy / g) * i]
    const q: Pkt = [a[0] + (dx / g) * (i + 1), a[1] + (dy / g) * (i + 1)]
    ut.push(nokkelPkt(p) < nokkelPkt(q) ? `${nokkelPkt(p)}-${nokkelPkt(q)}` : `${nokkelPkt(q)}-${nokkelPkt(p)}`)
  }
  return ut
}

export const grunnmengde = (s: readonly Linjestykke[]): Set<string> => new Set(s.flatMap(grunnstykker))

/** Lagret svar: «x,y-x,y;x,y-x,y». */
export function skrivStykker(s: readonly Linjestykke[]): string {
  return s.map(([a, b]) => `${nokkelPkt(a)}-${nokkelPkt(b)}`).join(';')
}
export function lesStykker(t: string): Linjestykke[] {
  if (!t) return []
  const ut: Linjestykke[] = []
  for (const del of t.split(';')) {
    const m = /^(-?\d+),(-?\d+)-(-?\d+),(-?\d+)$/.exec(del)
    if (m) ut.push([[Number(m[1]), Number(m[2])], [Number(m[3]), Number(m[4])]])
  }
  return ut
}

/** Legger til linjestykket, eller fjerner det hvis det allerede er tegnet (samme to punkter, uansett retning). */
export function vekslStykke(s: readonly Linjestykke[], ny: Linjestykke): Linjestykke[] {
  const nokkel = (x: Linjestykke) => grunnstykker(x).sort().join('|')
  const k = nokkel(ny)
  if (s.some((x) => nokkel(x) === k)) return s.filter((x) => nokkel(x) !== k)
  return [...s, ny]
}

/** Fasiten som linjestykker: speilbildet (mirror) eller selve figuren (gridcopy). */
export const fasitStykker = (o: Linjeoppgave): Linjestykke[] => stykker(o.type === 'mirror' ? speilLinjer(o) : o.lines)
/** Det som allerede står tegnet i oppgaven og ikke teller med i elevens svar (halvdelen i mirror). */
export const gittStykker = (o: Linjeoppgave): Linjestykke[] => (o.type === 'mirror' ? stykker(o.lines) : [])

export interface LinjeResultat {
  riktig: boolean
  /** Elevens streker som er riktige / ikke hører til. */
  bra: Set<string>
  feil: Set<string>
  mangler: number
}

export function rettLinjer(o: Linjeoppgave, svar: string): LinjeResultat {
  const gitt = grunnmengde(gittStykker(o))
  const fasit = new Set([...grunnmengde(fasitStykker(o))].filter((x) => !gitt.has(x)))
  const elev = new Set([...grunnmengde(lesStykker(svar))].filter((x) => !gitt.has(x)))
  const bra = new Set([...elev].filter((x) => fasit.has(x)))
  const feil = new Set([...elev].filter((x) => !fasit.has(x)))
  const mangler = [...fasit].filter((x) => !elev.has(x)).length
  return { riktig: feil.size === 0 && mangler === 0 && fasit.size > 0, bra, feil, mangler }
}

// ---------- Fargelegg etter svar

/** Verdien av regnestykket i ruta (mini-notasjon), som heltall. */
export function celleVerdi(e: string): number | null {
  const v = regn(e)
  return v && v.n !== 0 && v.t % v.n === 0 ? v.t / v.n : null
}

/** Fargen (nøkkelen) som hører til svaret i fargekoden. */
export const fargeForVerdi = (o: Fargeoppgave, v: number | null) => o.legend.find((l) => l.v === v)?.key ?? null

export const erHvit = (o: Fargeoppgave, key: string) => o.legend.find((l) => l.key === key)?.hex.toUpperCase() === '#FFFFFF'

/** Hvilken farge (nøkkel) en rute skal ha. Hvit skal ikke fargelegges (tom rute). */
export const fasitFarge = (o: Fargeoppgave, r: number, c: number): string => (erHvit(o, o.pic[r][c]) ? '' : o.pic[r][c])

export const antallCeller = (o: Fargeoppgave) => o.pic.length * o.pic[0].length

/** Er ruta riktig? Hvit rute: tom (eller hvit). Ellers må fargen være den fargekoden gir. */
export function rettFargeCelle(o: Fargeoppgave, r: number, c: number, valgt: string): boolean {
  if (erHvit(o, o.pic[r][c])) return valgt === '' || erHvit(o, valgt)
  return valgt === o.pic[r][c]
}
