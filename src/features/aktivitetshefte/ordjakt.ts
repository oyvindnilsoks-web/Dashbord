// Ordjakt: eleven velger første og siste bokstav. Linja mellom dem gir et ord – forlengs eller baklengs.
import type { OrdjaktData } from './typer'

export type Punkt = [number, number]

/** Rutene på en rett linje (vannrett, loddrett eller diagonalt) fra a til b, ellers `null`. */
export function linjeMellom(a: Punkt, b: Punkt): Punkt[] | null {
  const dr = b[0] - a[0]
  const dc = b[1] - a[1]
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null
  const n = Math.max(Math.abs(dr), Math.abs(dc))
  const sr = Math.sign(dr)
  const sc = Math.sign(dc)
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + sr * i, a[1] + sc * i] as Punkt)
}

/** Ordet i lista som ligger nøyaktig mellom a og b (i hvilken som helst retning), eller `null`. */
export function finnOrd(data: OrdjaktData, a: Punkt, b: Punkt): string | null {
  const linje = linjeMellom(a, b)
  if (!linje || linje.length < 2) return null
  const lik = (x: Punkt[], y: [number, number][]) => x.length === y.length && x.every((p, i) => p[0] === y[i][0] && p[1] === y[i][1])
  for (const o of data.ord) {
    if (lik(linje, o.ruter) || lik(linje, [...o.ruter].reverse())) return o.ord
  }
  return null
}

/** Bokstavene langs en linje (for å gi en vennlig melding når valget ikke er et ord i lista). */
export function bokstaverPaaLinje(data: OrdjaktData, linje: Punkt[]): string {
  return linje.map(([r, c]) => data.rutenett[r]?.[c] ?? '').join('')
}

/** Alle ruter som hører til funnede ord (til utheving). */
export function funnetRuter(data: OrdjaktData, funnet: readonly string[]): Set<string> {
  const ut = new Set<string>()
  for (const o of data.ord) if (funnet.includes(o.ord)) for (const [r, c] of o.ruter) ut.add(`${r},${c}`)
  return ut
}
