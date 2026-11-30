// Sjakkmotor for Tavla: alfa-beta-søk med rolig søk over et raskt 0x88-brett (brett.ts), ti nivåer.
// Ren logikk uten DOM, så den kan testes og kjøres i en Web Worker.
import { Chess, type PieceSymbol } from 'chess.js'
import { Brett, trekkTilUci, type Trekk as InternTrekk } from './brett'
import type { Rng } from '../tilfeldig'

export interface Nivaa {
  nr: number
  navn: string
  beskrivelse: string
  /** Hvor mange halvtrekk motoren regner frem (maks ved iterativ fordypning). */
  dybde: number
  /** Regn videre på slag til stillingen er rolig, så motoren ikke overser enkel taktikk. */
  rolig: boolean
  /** Tilfeldig støy i vurderingen av hvert trekk, i bønder × 100. */
  stoy: number
  /** Sannsynlighet for å spille et helt tilfeldig lovlig trekk. */
  tilfeldig: number
  /** Tidsgrense i millisekunder. Motoren regner én dybde om gangen og bruker siste ferdige. */
  tidMs?: number
}

export const NIVAAER: Nivaa[] = [
  { nr: 1, navn: 'Nybegynner', beskrivelse: 'Flytter nesten tilfeldig', dybde: 1, rolig: false, stoy: 300, tilfeldig: 0.6 },
  { nr: 2, navn: 'Lærling', beskrivelse: 'Tar brikker når den ser dem', dybde: 1, rolig: false, stoy: 150, tilfeldig: 0.25 },
  { nr: 3, navn: 'Hobbyspiller', beskrivelse: 'Tenker ett trekk frem', dybde: 1, rolig: false, stoy: 50, tilfeldig: 0.08 },
  { nr: 4, navn: 'Klubbspiller', beskrivelse: 'Ser svaret ditt', dybde: 2, rolig: false, stoy: 40, tilfeldig: 0.04, tidMs: 600 },
  { nr: 5, navn: 'Erfaren', beskrivelse: 'Gir sjelden bort brikker', dybde: 3, rolig: false, stoy: 25, tilfeldig: 0, tidMs: 800 },
  { nr: 6, navn: 'Taktiker', beskrivelse: 'Regner ut slagserier', dybde: 3, rolig: true, stoy: 12, tilfeldig: 0, tidMs: 1000 },
  { nr: 7, navn: 'Ekspert', beskrivelse: 'Tenker fire trekk frem', dybde: 4, rolig: true, stoy: 8, tilfeldig: 0, tidMs: 1500 },
  { nr: 8, navn: 'Mester', beskrivelse: 'Fem trekk og skarp taktikk', dybde: 5, rolig: true, stoy: 3, tilfeldig: 0, tidMs: 2500 },
  { nr: 9, navn: 'Internasjonal mester', beskrivelse: 'Seks trekk frem', dybde: 6, rolig: true, stoy: 0, tilfeldig: 0, tidMs: 3500 },
  { nr: 10, navn: 'Stormester', beskrivelse: 'Regner så dypt den rekker', dybde: 10, rolig: true, stoy: 0, tilfeldig: 0, tidMs: 5000 },
]

export function hentNivaa(nr: number): Nivaa {
  return NIVAAER[Math.min(Math.max(Math.round(nr), 1), NIVAAER.length) - 1]
}

// ---- Vurdering: materiell + brikke-felt-tabeller (fra hvits side, a8 først).

export const VERDI: Record<PieceSymbol, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }

const TABELL: Record<PieceSymbol, number[]> = {
  p: [
    0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0,
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20,
    15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30,
    -30, -30, -30, -40, -50,
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5,
    -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10,
    -10, -10, -20,
  ],
  r: [
    0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0,
    0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0,
  ],
  q: [
    -20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0,
    0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20,
  ],
  k: [
    -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20,
    20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20,
  ],
}

/** Stillingsvurdering sett fra siden som skal trekke (positivt = bra for den). */
export function vurder(spill: Chess | Brett): number {
  const b = spill instanceof Brett ? spill : new Brett(spill.fen())
  let sum = 0
  for (let f = 0; f < 128; f++) {
    if (f & 0x88) { f += 7; continue }
    const p = b.felt[f]
    if (!p) continue
    const t = TYPE[Math.abs(p)]
    const r = f >> 4, k = f & 7
    const v = VERDI[t] + TABELL[t][p > 0 ? r * 8 + k : (7 - r) * 8 + k]
    sum += p > 0 ? v : -v
  }
  return b.side === 1 ? sum : -sum
}

const TYPE: PieceSymbol[] = ['p', 'p', 'n', 'b', 'r', 'q', 'k']
const MATT = 100_000

/** Slag først (mest verdifulle offer med billigste angriper), så forvandlinger. */
function sorter(trekk: InternTrekk[]): InternTrekk[] {
  const poeng = (t: InternTrekk) =>
    (t.slag ? 10 * VERDI[TYPE[Math.abs(t.slag)]] - VERDI[TYPE[Math.abs(t.brikke)]] + 10_000 : 0) + (t.forvandling ? 8000 + Math.abs(t.forvandling) : 0)
  return trekk.map((t) => [poeng(t), t] as const).sort((a, b) => b[0] - a[0]).map(([, t]) => t)
}

interface Sok {
  noder: number
  stopp: number
  avbrutt: boolean
  naa: () => number
}

function sjekkTid(sok: Sok) {
  if ((++sok.noder & 1023) === 0 && sok.naa() > sok.stopp) sok.avbrutt = true
}

function roligSok(b: Brett, alfa: number, beta: number, dypde: number, sok: Sok): number {
  sjekkTid(sok)
  const staa = vurder(b)
  if (staa >= beta) return beta
  if (staa > alfa) alfa = staa
  if (dypde <= 0 || sok.avbrutt) return alfa
  for (const t of sorter(b.trekk(true))) {
    if (!b.gjor(t)) continue
    const v = -roligSok(b, -beta, -alfa, dypde - 1, sok)
    b.angre()
    if (v >= beta) return beta
    if (v > alfa) alfa = v
  }
  return alfa
}

function negamax(b: Brett, dybde: number, alfa: number, beta: number, rolig: boolean, ply: number, sok: Sok): number {
  sjekkTid(sok)
  if (sok.avbrutt) return 0
  if (b.halv >= 100) return 0
  if (dybde === 0) return rolig ? roligSok(b, alfa, beta, 8, sok) : vurder(b)
  let best = -Infinity
  let lovlige = 0
  for (const t of sorter(b.trekk())) {
    if (!b.gjor(t)) continue
    lovlige++
    const v = -negamax(b, dybde - 1, -beta, -alfa, rolig, ply + 1, sok)
    b.angre()
    if (v > best) best = v
    if (v > alfa) alfa = v
    if (alfa >= beta) break
  }
  if (lovlige === 0) return b.iSjakk() ? -MATT + ply : 0
  return best
}

export interface MotorTrekk {
  from: string
  to: string
  promotion?: string
  san: string
  /** Vurdering fra motorens side etter beste søk (for testing og visning). */
  vurdering: number
  dybde: number
}

/**
 * Velger motorens trekk i stillingen `fen` på valgt nivå. `naa` brukes for tidsgrensen
 * (kan byttes ut i tester). Returnerer null hvis spillet er over.
 */
export function velgTrekk(fen: string, nivaaNr: number, rng: Rng = Math.random, naa: () => number = Date.now): MotorTrekk | null {
  return sokTrekk(fen, hentNivaa(nivaaNr), rng, naa)
}

/** Søket bak tipset om beste trekk: uten støy og tilfeldige trekk, med kort tidsgrense. */
export const TIPS_SOK: Nivaa = { nr: 0, navn: 'Tips', beskrivelse: 'Beste trekk', dybde: 5, rolig: true, stoy: 0, tilfeldig: 0, tidMs: 800 }

/** Beste trekk for den som skal trekke, til «beste trekk»-markeringen på nivå 1. */
export function besteTrekk(fen: string, naa: () => number = Date.now): MotorTrekk | null {
  return sokTrekk(fen, TIPS_SOK, Math.random, naa)
}

/** Hvilken hjelp spilleren får på hvert nivå. */
export function hjelpPaaNivaa(nivaaNr: number): { visMuligeTrekk: boolean; visBesteTrekk: boolean } {
  const nr = hentNivaa(nivaaNr).nr
  return { visMuligeTrekk: nr <= 4, visBesteTrekk: nr === 1 }
}

function sokTrekk(fen: string, nivaa: Nivaa, rng: Rng, naa: () => number): MotorTrekk | null {
  const b = new Brett(fen)
  const lovlige = b.lovlige()
  if (lovlige.length === 0) return null
  const tilTrekk = (t: InternTrekk, vurdering: number, dybde: number): MotorTrekk => {
    const u = trekkTilUci(t)
    const san = new Chess(fen).move(u).san
    return { ...u, san, vurdering, dybde }
  }

  if (rng() < nivaa.tilfeldig) return tilTrekk(lovlige[Math.floor(rng() * lovlige.length)], 0, 0)

  const sok: Sok = { noder: 0, stopp: nivaa.tidMs ? naa() + nivaa.tidMs : Infinity, avbrutt: false, naa }
  let rekkefolge = sorter(lovlige)
  let resultat: { t: InternTrekk; v: number }[] = rekkefolge.map((t) => ({ t, v: 0 }))
  let naddDybde = 0
  const start = nivaa.tidMs ? 1 : nivaa.dybde

  for (let d = start; d <= nivaa.dybde; d++) {
    const runde: { t: InternTrekk; v: number }[] = []
    let alfa = -Infinity
    for (const t of rekkefolge) {
      b.gjor(t)
      // Smalt vindu bare når det ikke er støy; med støy trengs ærlige tall for alle trekk.
      const nedre = nivaa.stoy > 0 ? -Infinity : alfa
      const v = -negamax(b, d - 1, -Infinity, -nedre, nivaa.rolig, 1, sok)
      b.angre()
      if (sok.avbrutt) break
      runde.push({ t, v })
      if (v > alfa) alfa = v
    }
    if (sok.avbrutt) break
    resultat = runde
    naddDybde = d
    // Neste runde begynner med beste trekk, så alfa-beta kutter mer.
    rekkefolge = [...runde].sort((a, b2) => b2.v - a.v).map((x) => x.t)
    if (runde.some((x) => x.v > MATT - 1000)) break // fant matt
  }

  let best = resultat[0]
  let bestMedStoy = -Infinity
  for (const r of resultat) {
    const s2 = r.v + (nivaa.stoy ? (rng() * 2 - 1) * nivaa.stoy : 0)
    if (s2 > bestMedStoy) {
      bestMedStoy = s2
      best = r
    }
  }
  return tilTrekk(best.t, best.v, naddDybde)
}
