// Strekfigur med ledd (som i Pivot Animator): et skjelett av «bein» der hvert bein har en
// vinkel i forhold til beinet det henger på. Drar man i et ledd, roterer beinet, og alt som
// henger på det følger med. Ren logikk uten DOM.

export type BenId = 'rygg' | 'hode' | 'overarmV' | 'underarmV' | 'overarmH' | 'underarmH' | 'larV' | 'leggV' | 'larH' | 'leggH'

export interface Ben {
  id: BenId
  /** Beinet det henger på. Uten forelder starter beinet i hoften. */
  forelder: BenId | null
  lengde: number
  /** Startvinkel i grader (absolutt, 0 = mot høyre, 90 = ned). */
  start: number
}

/** Skjelettet i tegnerekkefølge (forelder før barn). Lengder for størrelse 1 på et 640×480-lerret. */
export const SKJELETT: Ben[] = [
  { id: 'rygg', forelder: null, lengde: 60, start: -90 },
  { id: 'hode', forelder: 'rygg', lengde: 22, start: -90 },
  { id: 'overarmV', forelder: 'rygg', lengde: 34, start: 120 },
  { id: 'underarmV', forelder: 'overarmV', lengde: 32, start: 100 },
  { id: 'overarmH', forelder: 'rygg', lengde: 34, start: 60 },
  { id: 'underarmH', forelder: 'overarmH', lengde: 32, start: 80 },
  { id: 'larV', forelder: null, lengde: 38, start: 110 },
  { id: 'leggV', forelder: 'larV', lengde: 36, start: 95 },
  { id: 'larH', forelder: null, lengde: 38, start: 70 },
  { id: 'leggH', forelder: 'larH', lengde: 36, start: 85 },
]

export const HODE_RADIUS = 15

export interface Strekfigur {
  id: string
  /** Hoften (roten i skjelettet). */
  x: number
  y: number
  storrelse: number
  farge: string
  tykkelse: number
  /** Vinkel i grader for hvert bein, i forhold til forelderen (absolutt for beina uten forelder). */
  vinkler: Record<BenId, number>
}

export type Punkt = { x: number; y: number }
export type Ledd = 'hofte' | BenId

const grad = (r: number) => (r * 180) / Math.PI
const rad = (g: number) => (g * Math.PI) / 180
/** Vinkel normalisert til (-180, 180]. */
export function normaliser(g: number): number {
  let v = ((g % 360) + 360) % 360
  if (v > 180) v -= 360
  return v
}

const benMap = new Map(SKJELETT.map((b) => [b.id, b]))

export function nyStrekfigur(id: string, x: number, y: number, farge = '#1b1b1b', tykkelse = 6, storrelse = 1): Strekfigur {
  const vinkler = {} as Record<BenId, number>
  for (const b of SKJELETT) vinkler[b.id] = normaliser(b.start - (b.forelder ? benMap.get(b.forelder)!.start : 0))
  return { id, x, y, storrelse, farge, tykkelse, vinkler }
}

/** Absolutt vinkel (grader) for hvert bein. */
export function absolutteVinkler(f: Strekfigur): Record<BenId, number> {
  const ut = {} as Record<BenId, number>
  for (const b of SKJELETT) ut[b.id] = (b.forelder ? ut[b.forelder] : 0) + f.vinkler[b.id]
  return ut
}

/** Hvor hvert bein starter og slutter. «hofte» er roten. */
export function leddPosisjoner(f: Strekfigur): { hofte: Punkt; start: Record<BenId, Punkt>; slutt: Record<BenId, Punkt> } {
  const abs = absolutteVinkler(f)
  const hofte = { x: f.x, y: f.y }
  const start = {} as Record<BenId, Punkt>
  const slutt = {} as Record<BenId, Punkt>
  for (const b of SKJELETT) {
    const s = b.forelder ? slutt[b.forelder] : hofte
    const l = b.lengde * f.storrelse
    start[b.id] = s
    slutt[b.id] = { x: s.x + Math.cos(rad(abs[b.id])) * l, y: s.y + Math.sin(rad(abs[b.id])) * l }
  }
  return { hofte, start, slutt }
}

/**
 * Drar et ledd til punktet p. Hoften flytter hele figuren; et beinledd roterer beinet
 * (lengden er fast), og alt som henger på beinet følger med.
 */
export function draLedd(f: Strekfigur, ledd: Ledd, p: Punkt): Strekfigur {
  if (ledd === 'hofte') return { ...f, x: p.x, y: p.y }
  const b = benMap.get(ledd)
  if (!b) return f
  const { start } = leddPosisjoner(f)
  const s = start[ledd]
  if (Math.hypot(p.x - s.x, p.y - s.y) < 0.5) return f
  const abs = absolutteVinkler(f)
  const ny = grad(Math.atan2(p.y - s.y, p.x - s.x))
  const forelder = b.forelder ? abs[b.forelder] : 0
  return { ...f, vinkler: { ...f.vinkler, [ledd]: normaliser(ny - forelder) } }
}

/** Snur figuren (speiler den), så den går den andre veien. */
export function snuFigur(f: Strekfigur): Strekfigur {
  const abs = absolutteVinkler(f)
  const speilet = {} as Record<BenId, number>
  for (const b of SKJELETT) speilet[b.id] = 180 - abs[b.id]
  const vinkler = {} as Record<BenId, number>
  for (const b of SKJELETT) vinkler[b.id] = normaliser(speilet[b.id] - (b.forelder ? speilet[b.forelder] : 0))
  return { ...f, vinkler }
}

export function skalerFigur(f: Strekfigur, faktor: number): Strekfigur {
  return { ...f, storrelse: Math.min(3, Math.max(0.4, Math.round(f.storrelse * faktor * 100) / 100)) }
}

/** Finner nærmeste ledd innenfor `radius` (til å treffe med mus eller finger). */
export function nærmesteLedd(figurer: Strekfigur[], p: Punkt, radius: number): { figur: string; ledd: Ledd } | null {
  let best: { figur: string; ledd: Ledd } | null = null
  let bestAvstand = radius
  for (const f of figurer) {
    const pos = leddPosisjoner(f)
    const kandidater: [Ledd, Punkt][] = [['hofte', pos.hofte], ...SKJELETT.map((b): [Ledd, Punkt] => [b.id, pos.slutt[b.id]])]
    for (const [ledd, q] of kandidater) {
      const d = Math.hypot(q.x - p.x, q.y - p.y)
      if (d <= bestAvstand) {
        bestAvstand = d
        best = { figur: f.id, ledd }
      }
    }
  }
  return best
}

/** Leser tilbake en lagret figur og gjør den gyldig (eller null). */
export function rensFigur(d: unknown): Strekfigur | null {
  if (typeof d !== 'object' || d === null) return null
  const f = d as Partial<Strekfigur>
  const tall = (n: unknown, std: number) => (typeof n === 'number' && Number.isFinite(n) ? n : std)
  if (typeof f.id !== 'string' || !f.id) return null
  const ny = nyStrekfigur(f.id.slice(0, 40), tall(f.x, 320), tall(f.y, 300))
  for (const b of SKJELETT) ny.vinkler[b.id] = normaliser(tall(f.vinkler?.[b.id], ny.vinkler[b.id]))
  return {
    ...ny,
    storrelse: Math.min(3, Math.max(0.4, tall(f.storrelse, 1))),
    farge: typeof f.farge === 'string' && /^#[0-9a-f]{6}$/i.test(f.farge) ? f.farge : '#1b1b1b',
    tykkelse: Math.min(24, Math.max(2, tall(f.tykkelse, 6))),
  }
}
