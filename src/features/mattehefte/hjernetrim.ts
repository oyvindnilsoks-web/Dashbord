// Regneoppgaver med oppstilling (arith), gangetabell (multable) og hjernetrim (finddiff, shapecount, oddone). Ren logikk uten DOM.
import scene from '../../data/mattehefte-scene.json'
import type { Forskjell, Oppg } from './typer'

type G<T extends Oppg['type']> = Extract<Oppg, { type: T }>
export type Regneoppgave = G<'arith'>
export type Gangetabell = G<'multable'>

// ---------- arith og multable

export const MINUS = '−'
export const opTegn = (op: string) => (op === '-' ? MINUS : op === '*' ? '·' : op === '/' ? ':' : '+')

/** Fasiten (tallene som skal inn i svarfeltene), i rekkefølgen feltene står i. */
export function arithFasit(o: Regneoppgave): string[] {
  switch (o.mode) {
    case 'stack':
    case 'gap':
      return o.items.map((it) => String(it.v))
    case 'div':
      return o.items.flatMap((it) => (o.rest ? [String(it.q), String(it.r)] : [String(it.q)]))
  }
}

/** Gangetabellen: hvilke ruter eleven fyller ut (rad for rad), og fasiten for dem. */
export function multableFelt(o: Gangetabell): { i: number; j: number; fasit: number }[] {
  const gitt = new Set(o.given.map(([i, j]) => `${i},${j}`))
  return o.rows.flatMap((r, i) => o.cols.flatMap((c, j) => (gitt.has(`${i},${j}`) ? [] : [{ i, j, fasit: r * c }])))
}

// ---------- finddiff

export interface Element {
  id: string
  k: 'rect' | 'circle' | 'tri'
  f: string
  x?: number
  y?: number
  w?: number
  h?: number
  r?: number
  pts?: [number, number][]
}
export const SCENE_FARGER = scene.farger as Record<string, string>
export const GRUNNSCENE = scene.elementer as unknown as Element[]

/** Bilde B: grunnscenen med endringene (samme regler som generatoren). */
export function medForskjeller(diffs: readonly Forskjell[], E: readonly Element[] = GRUNNSCENE): Element[] {
  let ut = E.map((e) => ({ ...e, pts: e.pts?.map((p) => [...p] as [number, number]) }))
  for (const d of diffs) {
    const e = ut.find((x) => x.id === d[1])
    if (!e) continue
    if (d[0] === 'remove') ut = ut.filter((x) => x !== e)
    else if (d[0] === 'recolor') e.f = d[2]
    else if (d[0] === 'move') {
      if (e.k === 'tri') e.pts = e.pts!.map(([x, y]) => [x + d[2][0], y + d[2][1]])
      else {
        e.x! += d[2][0]
        e.y! += d[2][1]
      }
    } else if (d[0] === 'scale') e.r = Math.round(e.r! * d[2] * 10) / 10
  }
  return ut
}

export function senter(e: Element): [number, number] {
  if (e.k === 'tri') return [e.pts!.reduce((a, p) => a + p[0], 0) / 3, e.pts!.reduce((a, p) => a + p[1], 0) / 3]
  if (e.k === 'circle') return [e.x!, e.y!]
  return [e.x! + e.w! / 2, e.y! + e.h! / 2]
}

function ramme(e: Element): [number, number, number, number] {
  if (e.k === 'tri') {
    const xs = e.pts!.map((p) => p[0])
    const ys = e.pts!.map((p) => p[1])
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
  }
  if (e.k === 'circle') return [e.x! - e.r!, e.y! - e.r!, e.x! + e.r!, e.y! + e.r!]
  return [e.x!, e.y!, e.x! + e.w!, e.y! + e.h!]
}

const avstandTilRamme = (r: [number, number, number, number], p: readonly [number, number]) => Math.hypot(Math.max(r[0] - p[0], 0, p[0] - r[2]), Math.max(r[1] - p[1], 0, p[1] - r[3]))

/** Midtpunktene som ringes rundt i fasiten (elementet slik det står i bilde A). */
export const forskjellSentre = (diffs: readonly Forskjell[]): [number, number][] => diffs.map((d) => senter(GRUNNSCENE.find((e) => e.id === d[1])!))

/**
 * Hvilken forskjell ligger et trykk i bilde B på? Gir nummeret (0-basert) eller -1.
 * Treffet er elementets område i bilde A eller B (pluss en liten margin). Nærmeste forskjell vinner.
 */
export function finnForskjell(diffs: readonly Forskjell[], p: readonly [number, number], margin = 7): number {
  const B = medForskjeller(diffs)
  let best = -1
  let bestAvstand = Infinity
  diffs.forEach((d, i) => {
    const a = GRUNNSCENE.find((e) => e.id === d[1])!
    const b = B.find((e) => e.id === d[1])
    const avs = Math.min(avstandTilRamme(ramme(a), p), b ? avstandTilRamme(ramme(b), p) : Infinity)
    if (avs <= margin && avs < bestAvstand) {
      best = i
      bestAvstand = avs
    }
  })
  return best
}

// ---------- shapecount

export function formSvar(it: G<'shapecount'>['items'][number]): number {
  if (it.kind === 'fan') return (it.k! * (it.k! + 1)) / 2
  const C = (n: number) => (n * (n - 1)) / 2
  if (it.kind === 'grid') return C(it.cols! + 1) * C(it.rows! + 1)
  let sum = 0
  for (let i = 1; i <= it.n!; i++) sum += (it.n! - i + 1) ** 2
  return sum
}
