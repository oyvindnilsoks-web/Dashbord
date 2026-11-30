// Kryssord: ruter, nummer, navigasjon og retting. Svarene lagres som én streng per rute (rad for rad).
import type { KryssordData } from './typer'

export type Retning = 'vannrett' | 'loddrett'

export interface Kryssordrute {
  bokstav: string
  nr?: number
}

/** Rutenettet som en liste (rad for rad); `null` = svart/tom rute. */
export function lagRutenett(k: KryssordData): (Kryssordrute | null)[] {
  const ruter: (Kryssordrute | null)[] = Array.from({ length: k.rader * k.kolonner }, () => null)
  for (const o of k.ord) {
    for (let i = 0; i < o.ord.length; i++) {
      const [r, c] = o.retning === 'vannrett' ? [o.rad, o.kol + i] : [o.rad + i, o.kol]
      const idx = r * k.kolonner + c
      const eks = ruter[idx]
      if (eks && eks.bokstav !== o.ord[i]) throw new Error(`Kryssord: ${o.ord} krasjer i rute ${r},${c}`)
      ruter[idx] = { bokstav: o.ord[i], nr: eks?.nr }
    }
    const start = o.rad * k.kolonner + o.kol
    ruter[start] = { ...ruter[start]!, nr: o.nr }
  }
  return ruter
}

/** Rutene (indekser) et ord dekker. */
export function ordRuter(k: KryssordData, o: KryssordData['ord'][number]): number[] {
  return Array.from({ length: o.ord.length }, (_, i) =>
    o.retning === 'vannrett' ? o.rad * k.kolonner + o.kol + i : (o.rad + i) * k.kolonner + o.kol,
  )
}

/** Ordet som går gjennom en rute i ønsket retning, eller i den andre retningen hvis det ikke finnes. */
export function ordGjennom(k: KryssordData, idx: number, retning: Retning) {
  const treff = k.ord.filter((o) => ordRuter(k, o).includes(idx))
  return treff.find((o) => o.retning === retning) ?? treff[0] ?? null
}

/** Neste rute i samme ord (for auto-hopp), eller `null` på siste bokstav. */
export function nesteRute(k: KryssordData, idx: number, retning: Retning, steg = 1): number | null {
  const o = ordGjennom(k, idx, retning)
  if (!o) return null
  const ruter = ordRuter(k, o)
  const neste = ruter[ruter.indexOf(idx) + steg]
  return neste ?? null
}

/** Piltaster: nærmeste rute med bokstav i den retningen. */
export function flytt(k: KryssordData, idx: number, dr: number, dc: number): number {
  const ruter = lagRutenett(k)
  let r = Math.floor(idx / k.kolonner) + dr
  let c = (idx % k.kolonner) + dc
  while (r >= 0 && r < k.rader && c >= 0 && c < k.kolonner) {
    const i = r * k.kolonner + c
    if (ruter[i]) return i
    r += dr
    c += dc
  }
  return idx
}

/** Status per rute: `null` = tom eller ikke en rute, ellers om bokstaven er riktig. */
export function rettKryssord(k: KryssordData, svar: readonly string[]): (boolean | null)[] {
  return lagRutenett(k).map((rute, i) => {
    if (!rute) return null
    const s = (svar[i] ?? '').trim().toUpperCase()
    return s ? s === rute.bokstav : null
  })
}

export function kryssordFerdig(k: KryssordData, svar: readonly string[]): boolean {
  return lagRutenett(k).every((rute, i) => !rute || (svar[i] ?? '').toUpperCase() === rute.bokstav)
}

/** Ord der alle bokstavene er riktige (for å krysse av i hintlista). */
export function lostOrd(k: KryssordData, svar: readonly string[]): Set<string> {
  return new Set(
    k.ord.filter((o) => ordRuter(k, o).every((i, n) => (svar[i] ?? '').toUpperCase() === o.ord[n])).map((o) => `${o.retning}-${o.nr}`),
  )
}
