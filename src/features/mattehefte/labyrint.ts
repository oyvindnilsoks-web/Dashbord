// Labyrinter i matteheftet (rutelabyrint, matte-labyrint og sirkellabyrint). Ren logikk uten DOM.
// Eleven går fra rute til rute. Veien lagres som tekst «rad,kolonne;rad,kolonne;…» (null-indeksert).
// Labyrintene er maskinkontrollert til å ha nøyaktig én vei, så «rett» betyr at eleven har gått den veien.
import { regn } from './uttrykk'
import type { Oppg } from './typer'

type G<T extends Oppg['type']> = Extract<Oppg, { type: T }>
export type RuteLabyrint = G<'maze_sq'>
export type MatteLabyrint = G<'maze_math'>
export type SirkelLabyrint = G<'maze_circle'>
export type GaaLabyrint = RuteLabyrint | MatteLabyrint
export type Rute = [number, number]

export const erLabyrint = (o: Oppg): o is RuteLabyrint | MatteLabyrint | SirkelLabyrint => o.type === 'maze_sq' || o.type === 'maze_math' || o.type === 'maze_circle'
/** Rute- og matte-labyrintene løses på skjermen. Sirkellabyrinten er «Gjør på papir» med «Vis fasit». */
export const erGaaLabyrint = (o: Oppg): o is GaaLabyrint => o.type === 'maze_sq' || o.type === 'maze_math'

const nokkel = (p: readonly number[]) => `${p[0]},${p[1]}`
const rutePar = (a: readonly number[], b: readonly number[]) => (nokkel(a) < nokkel(b) ? `${nokkel(a)}|${nokkel(b)}` : `${nokkel(b)}|${nokkel(a)}`)

export const skrivVei = (v: readonly Rute[]) => v.map(nokkel).join(';')
export function lesVei(s: string): Rute[] {
  if (!s) return []
  return s
    .split(';')
    .map((x) => x.split(',').map(Number))
    .filter((x): x is Rute => x.length === 2 && x.every(Number.isInteger))
}

/** Åpne passasjer som mengde (rutelabyrint og sirkellabyrint). */
export function apneKanter(o: RuteLabyrint | SirkelLabyrint): Set<string> {
  return new Set(o.edges.map((e) => rutePar([e[0], e[1]], [e[2], e[3]])))
}

/** Passer ruta med regelen i matte-labyrinten? (7-gangen, partall, uttrykk med svar 24). */
export function passerRegel(o: MatteLabyrint, r: number, c: number): boolean {
  const v = o.cells[r]?.[c]
  if (v === undefined) return false
  if (o.rule === 'g7') return Number(v) % 7 === 0
  if (o.rule === 'partall') return Number(v) % 2 === 0
  const x = regn(v)
  return !!x && x.t === 24 * x.n
}

const nabo4 = (a: Rute, b: Rute) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1

/** Kan eleven gå fra a til b? Rutelabyrint: bare gjennom åpne passasjer. Matte-labyrint: til alle naborutene (regelen sjekkes ved «Sjekk»). */
export function kanGaa(o: GaaLabyrint, a: Rute, b: Rute, apne?: Set<string>): boolean {
  if (!nabo4(a, b)) return false
  if (o.type === 'maze_math') return b[0] >= 0 && b[0] < o.rows && b[1] >= 0 && b[1] < o.cols
  return (apne ?? apneKanter(o)).has(rutePar(a, b))
}

export type Avvist = 'start' | 'vegg' | 'ikkeNabo' | 'brukt'
export interface Steg {
  vei: Rute[]
  avvist?: Avvist
}

/** Ett trykk eller drag til ruta `til`: legger til, angrer ett steg (trykk på forrige rute) eller avviser med grunn. */
export function steg(o: GaaLabyrint, vei: readonly Rute[], til: Rute, apne?: Set<string>): Steg {
  if (!vei.length) return nokkel(til) === nokkel(o.start) ? { vei: [o.start] } : { vei: [...vei], avvist: 'start' }
  const siste = vei[vei.length - 1]
  if (nokkel(til) === nokkel(siste)) return { vei: [...vei] }
  if (vei.length >= 2 && nokkel(til) === nokkel(vei[vei.length - 2])) return { vei: vei.slice(0, -1) }
  if (vei.some((x) => nokkel(x) === nokkel(til))) return { vei: [...vei], avvist: 'brukt' }
  if (!kanGaa(o, siste, til, apne)) return { vei: [...vei], avvist: nabo4(siste, til) ? 'vegg' : 'ikkeNabo' }
  return { vei: [...vei, til] }
}

/** Trykk på en rute som ligger på rett linje fra enden av veien: går gjennom rutene på linja til første vegg. */
export function trykkSteg(o: GaaLabyrint, vei: readonly Rute[], til: Rute, apne?: Set<string>): Steg {
  const s0 = steg(o, vei, til, apne)
  if (!s0.avvist || !vei.length) return s0
  const siste = vei[vei.length - 1]
  const dr = Math.sign(til[0] - siste[0])
  const dc = Math.sign(til[1] - siste[1])
  if ((dr !== 0 && dc !== 0) || (dr === 0 && dc === 0)) return s0
  let ut: Rute[] = [...vei]
  let r = siste[0]
  let c = siste[1]
  let avvist: Avvist | undefined
  while (r !== til[0] || c !== til[1]) {
    r += dr
    c += dc
    const s = steg(o, ut, [r, c], apne)
    if (s.avvist) {
      avvist = s.avvist
      break
    }
    ut = s.vei
  }
  return ut.length > vei.length ? { vei: ut, avvist } : { vei: [...vei], avvist: avvist ?? s0.avvist }
}

/** Er veien riktig: fra start til mål, bare gjennom lovlige ruter? */
export function rettVei(o: GaaLabyrint, vei: readonly Rute[]): boolean {
  if (vei.length < 2) return false
  if (nokkel(vei[0]) !== nokkel(o.start) || nokkel(vei[vei.length - 1]) !== nokkel(o.end)) return false
  const apne = o.type === 'maze_sq' ? apneKanter(o) : undefined
  if (new Set(vei.map(nokkel)).size !== vei.length) return false
  for (let i = 0; i < vei.length; i++) {
    if (o.type === 'maze_math' && !passerRegel(o, vei[i][0], vei[i][1])) return false
    if (i > 0 && !kanGaa(o, vei[i - 1], vei[i], apne)) return false
  }
  return true
}

/** Første rute på veien som bryter regelen i matte-labyrinten (til tilbakemelding), ellers null. */
export function feilRute(o: GaaLabyrint, vei: readonly Rute[]): Rute | null {
  if (o.type !== 'maze_math') return null
  return vei.find((p) => !passerRegel(o, p[0], p[1])) ?? null
}

/** Alle enkle veier fra start til mål (for testene: skal være nøyaktig én). */
export function alleVeier(o: GaaLabyrint, grense = 3): Rute[][] {
  const apne = o.type === 'maze_sq' ? apneKanter(o) : undefined
  const ut: Rute[][] = []
  const gaa = (vei: Rute[]) => {
    if (ut.length >= grense) return
    const p = vei[vei.length - 1]
    if (nokkel(p) === nokkel(o.end)) return void ut.push([...vei])
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const q: Rute = [p[0] + dr, p[1] + dc]
      if (q[0] < 0 || q[1] < 0 || q[0] >= o.rows || q[1] >= o.cols) continue
      if (vei.some((x) => nokkel(x) === nokkel(q))) continue
      if (o.type === 'maze_math' ? !passerRegel(o, q[0], q[1]) : !apne!.has(rutePar(p, q))) continue
      vei.push(q)
      gaa(vei)
      vei.pop()
    }
  }
  if (o.type !== 'maze_math' || passerRegel(o, o.start[0], o.start[1])) gaa([o.start])
  return ut
}

// ---------- Sirkellabyrint (bare fasit og tegning)

/** Veien i sirkellabyrinten uten markøren for sentrum ([-1, -1]). */
export const sirkelVei = (o: SirkelLabyrint): Rute[] => o.path.filter((p) => p[0] >= 0)

/** Alle enkle veier fra ytterste ring til midten (skal være én). */
export function alleSirkelVeier(o: SirkelLabyrint, grense = 3): Rute[][] {
  const apne = apneKanter(o)
  const ut: Rute[][] = []
  const gaa = (vei: Rute[]) => {
    if (ut.length >= grense) return
    const p = vei[vei.length - 1]
    if (p[0] === 0 && p[1] === o.center[1]) return void ut.push([...vei])
    const kandidater: Rute[] = [[p[0] - 1, p[1]], [p[0] + 1, p[1]], [p[0], (p[1] + 1) % o.sectors], [p[0], (p[1] + o.sectors - 1) % o.sectors]]
    for (const q of kandidater) {
      if (q[0] < 0 || q[0] >= o.rings || vei.some((x) => nokkel(x) === nokkel(q)) || !apne.has(rutePar(p, q))) continue
      vei.push(q)
      gaa(vei)
      vei.pop()
    }
  }
  gaa([o.start])
  return ut
}

/** Fasiten som lagret svar (for «fyll inn fasit» og testene). */
export function fasitVei(o: GaaLabyrint): string {
  return skrivVei(o.path)
}
