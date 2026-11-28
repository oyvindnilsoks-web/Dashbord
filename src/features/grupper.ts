import { stokk, type Rng } from './tilfeldig'

export type Par = [string, string]

export interface Gruppedeling {
  grupper: string[][]
  /** Antall par som havnet i samme gruppe selv om de ikke skulle. 0 = alle regler oppfylt. */
  brudd: number
}

export function tellBrudd(grupper: string[][], ikkeSammen: Par[]): number {
  return ikkeSammen.filter(([a, b]) => grupper.some((g) => g.includes(a) && g.includes(b))).length
}

/**
 * Deler elevene i `antall` grupper så jevnt som mulig (størrelsene skiller seg med maks 1).
 * Prøver mange stokkinger og beholder den med færrest brudd på «ikke sammen»-reglene.
 */
export function delIGrupper(elever: string[], antall: number, ikkeSammen: Par[] = [], rng: Rng = Math.random, forsok = 400): Gruppedeling {
  const n = Math.max(1, Math.min(Math.floor(antall) || 1, elever.length || 1))
  let best: Gruppedeling | null = null
  for (let i = 0; i < forsok; i++) {
    const s = stokk(elever, rng)
    const grupper: string[][] = Array.from({ length: n }, () => [])
    s.forEach((e, idx) => grupper[idx % n].push(e))
    const brudd = tellBrudd(grupper, ikkeSammen)
    if (!best || brudd < best.brudd) best = { grupper, brudd }
    if (brudd === 0 || !ikkeSammen.length) break
  }
  return best!
}

/** Antall grupper som trengs for at ingen gruppe blir større enn `storrelse`. */
export function antallForStorrelse(elever: number, storrelse: number): number {
  return Math.max(1, Math.ceil(elever / Math.max(1, Math.floor(storrelse))))
}
