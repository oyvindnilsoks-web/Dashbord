// Brett i matteheftet: sudoku, KenKen, magiske kvadrater, kryss-tall og tallpyramider.
// Ett felles brettformat (rader av celler) brukes både til visning og retting. Ren logikk.
import type { Bur, Oppg } from './typer'

export interface BrettCelle {
  /** Ferdig utfylt i oppgaven (kan ikke endres). */
  gitt?: string
  /** Fasit for cellen. Svarte ruter (kryss-tall) har ingen. */
  sol?: string
  svart?: boolean
  /** Lite tall i hjørnet (KenKen: «8+», kryss-tall: oppgavenummer). */
  etikett?: string
  /** Tykk kant: [opp, høyre, ned, venstre]. */
  tykk: [boolean, boolean, boolean, boolean]
  /** Stiplet kant inne i ruta (Killer-bur): [opp, høyre, ned, venstre]. */
  bur?: [boolean, boolean, boolean, boolean]
  /** Svart rute med ledetrekant (Kakuro): sum til høyre (øverst til høyre) og nedover (nederst til venstre). */
  diag?: { hoyre?: string; ned?: string }
  /** Markert rute (diagonal-sudoku). */
  skygge?: boolean
  /** Ulikhetstegn på kanten mot ruta til høyre (`h`) eller ruta under (`v`). Spissen peker mot den minste. */
  ulikhet?: { h?: '<' | '>'; v?: '<' | '>' }
}

export interface Brett {
  rader: BrettCelle[][]
  /** Hvor mange tegn en rute tar (1 for sudoku, 2 for magiske kvadrater …). */
  maksTegn: number
  /** Tastene på tallpaletten. */
  taster: string[]
  /** Ruter som kan fylles ut (for brett med `felter`: antall delsvar). */
  antallFelt: number
  /** Ledetall utenfor brettet. Opp/ned: én tekst per kolonne (linjeskift = under hverandre). Venstre/høyre: én per rad. */
  kant?: { opp?: string[]; ned?: string[]; venstre?: string[]; hoyre?: string[] }
  /**
   * Brett der eleven trykker for å sette merker i stedet for å skrive tall (nonogram, logikkgitter).
   * `merker` er tegnene en rute kan ha i tillegg til tom; `sol` er '1' der ruta skal ha hovedmerket (fylt / ✓), ellers ''.
   */
  veksle?: { merker: string[]; visning: 'fyll' | 'hake' }
  /** Bredde / høyde på rutene (standard 1 = kvadrat). */
  forhold?: number
  /** Egen retting per delsvar (f.eks. én per rad i nonogram). Lengden skal være `antallFelt`. */
  felter?: (verdier: readonly string[]) => boolean[]
}

type GammelBrett = Extract<Oppg, { type: 'sudoku' | 'kenken' | 'magic' | 'crossnumber' | 'pyramid' }>
export type BrettOppgave = Extract<
  Oppg,
  { type: 'sudoku' | 'kenken' | 'magic' | 'crossnumber' | 'pyramid' | 'futoshiki' | 'skyscraper' | 'killer' | 'kakuro' | 'logic' | 'nonogram' | 'numbrix' }
>

/**
 * Rutenett-gåter bygges av en funksjon per oppgavetype. Nye gåtetyper (Futoshiki, Skyskraper, Kakuro …) legges til
 * ved å registrere en bygger her: den gir ruter med fasit, gitte tall og små ledetråder (`etikett`), og resten
 * (tastatur, retting, «Sjekk», fasit) følger av det felles brettformatet. Typer uten bygger vises som «Gjør på papir».
 */
export type BrettBygger = (o: never) => Brett
const BYGGERE: Record<string, BrettBygger> = {}
export const registrerBrett = (type: string, bygger: (o: any) => Brett) => {
  BYGGERE[type] = bygger as BrettBygger
}
export const erBrett = (o: Oppg): o is BrettOppgave => o.type in BYGGERE

const siffer = (n: number) => Array.from({ length: n }, (_, i) => String(i + 1))
const INGEN: [boolean, boolean, boolean, boolean] = [false, false, false, false]

export function sudokuBoks(n: number): [number, number] {
  return n === 4 ? [2, 2] : n === 6 ? [2, 3] : [3, 3]
}

export function lagBrett(o: BrettOppgave): Brett {
  return (BYGGERE[o.type] as (o: BrettOppgave) => Brett)(o)
}

function lagSudoku(o: Extract<BrettOppgave, { type: 'sudoku' }>): Brett { return bygg(o) }
function lagKenken(o: Extract<BrettOppgave, { type: 'kenken' }>): Brett { return bygg(o) }
function lagMagisk(o: Extract<BrettOppgave, { type: 'magic' }>): Brett { return bygg(o) }
function lagKryss(o: Extract<BrettOppgave, { type: 'crossnumber' }>): Brett { return bygg(o) }
function lagPyramide(o: Extract<BrettOppgave, { type: 'pyramid' }>): Brett { return bygg(o) }

function bygg(o: GammelBrett): Brett {
  let rader: BrettCelle[][]
  let maksTegn = 1
  let taster: string[]
  switch (o.type) {
    case 'sudoku': {
      const [br, bc] = sudokuBoks(o.n)
      const sym = (v: number) => (o.symbols ? o.symbols[v - 1] : String(v))
      rader = o.puz.map((rad, r) =>
        rad.map((v, c) => ({
          gitt: v ? sym(v) : undefined,
          sol: sym(o.sol[r][c]),
          skygge: o.diag ? r === c || r + c === o.n - 1 : undefined,
          tykk: [r % br === 0, (c + 1) % bc === 0, (r + 1) % br === 0, c % bc === 0],
        })),
      )
      taster = o.symbols ? [...o.symbols.slice(0, o.n)] : siffer(o.n)
      break
    }
    case 'kenken': {
      const bur = new Map<string, number>()
      o.cages.forEach((b, i) => b.cells.forEach(([r, c]) => bur.set(`${r},${c}`, i)))
      const id = (r: number, c: number) => bur.get(`${r},${c}`)
      rader = Array.from({ length: o.n }, (_, r) =>
        Array.from({ length: o.n }, (_, c) => {
          const mine = id(r, c)
          const anderledes = (rr: number, cc: number) => id(rr, cc) !== mine
          const b: Bur = o.cages[mine!]
          const forste = b.cells.reduce((a, x) => (x[0] < a[0] || (x[0] === a[0] && x[1] < a[1]) ? x : a))
          return {
            sol: String(o.sol[r][c]),
            etikett: forste[0] === r && forste[1] === c ? `${b.t}${b.op === '=' ? '' : b.op}` : undefined,
            tykk: [anderledes(r - 1, c), anderledes(r, c + 1), anderledes(r + 1, c), anderledes(r, c - 1)],
          }
        }),
      )
      taster = siffer(o.n)
      break
    }
    case 'magic': {
      rader = Array.from({ length: o.n }, (_, r) =>
        Array.from({ length: o.n }, (_, c) => {
          const v = o.puz[r * o.n + c]
          return { gitt: v ? String(v) : undefined, sol: String(o.sol[r * o.n + c]), tykk: INGEN }
        }),
      )
      maksTegn = Math.max(...o.sol.map((v) => String(v).length))
      taster = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '−']
      break
    }
    case 'crossnumber': {
      rader = o.pattern.map((rad, r) =>
        [...rad].map((ch, c) =>
          ch === '#'
            ? { svart: true, tykk: INGEN }
            : { sol: String(o.solution[r][c]), etikett: o.numbers[`${r},${c}`] ? String(o.numbers[`${r},${c}`]) : undefined, tykk: INGEN },
        ),
      )
      taster = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
      break
    }
    case 'pyramid': {
      const gitt = new Set(o.given.map(([r, i]) => `${r},${i}`))
      rader = o.sol.map((rad, r) => rad.map((v, i) => ({ gitt: gitt.has(`${r},${i}`) ? String(v) : undefined, sol: String(v), tykk: INGEN })))
      maksTegn = Math.max(...o.sol.flat().map((v) => String(v).length))
      taster = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
      break
    }
  }
  const antallFelt = rader.flat().filter((c) => !c.svart && !c.gitt).length
  return { rader, maksTegn, taster, antallFelt }
}

/** Retter brettet. `verdier` har én tekst per rute i rekkefølge (rad for rad). Gir én verdi per ruteslik: true/false/null (ikke fylt ut). */
export function rettBrett(b: Brett, verdier: readonly string[]): (boolean | null)[] {
  const ut: (boolean | null)[] = []
  let k = 0
  for (const rad of b.rader)
    for (const c of rad) {
      const v = (verdier[k++] ?? '').replace(/\s/g, '').replace('-', '−')
      if (c.svart || c.gitt) continue
      if (b.veksle) {
        // Hovedmerket skal stå der sol er '1'. Andre merker (kryss) er riktige på ruter som skal være tomme.
        ut.push(v === '' ? null : v === '1' ? c.sol === '1' : c.sol !== '1')
        continue
      }
      ut.push(v === '' ? null : v === c.sol!.replace('-', '−'))
    }
  return ut
}

/** Retting per delsvar: egen `felter` hvis brettet har det, ellers én per rute. */
export function rettFelter(b: Brett, verdier: readonly string[]): boolean[] {
  return b.felter ? b.felter(verdier) : rettBrett(b, verdier).map((x) => x === true)
}

registrerBrett('sudoku', lagSudoku)
registrerBrett('kenken', lagKenken)
registrerBrett('magic', lagMagisk)
registrerBrett('crossnumber', lagKryss)
registrerBrett('pyramid', lagPyramide)

// ---------- Regler (brukes til å kontrollere at fasiten er gyldig og entydig)

/** Ruter som bryter sudokureglene (samme tall to ganger i rad, kolonne eller boks). */
export function sudokuKonflikter(n: number, v: readonly (readonly number[])[], diag = false): boolean[][] {
  const [br, bc] = sudokuBoks(n)
  const feil = v.map((r) => r.map(() => false))
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      if (!v[r][c]) continue
      for (let r2 = 0; r2 < n; r2++)
        for (let c2 = 0; c2 < n; c2++) {
          if (r2 === r && c2 === c) continue
          const dr = diag && ((r === c && r2 === c2) || (r + c === n - 1 && r2 + c2 === n - 1))
          const samme = dr || r2 === r || c2 === c || (Math.floor(r2 / br) === Math.floor(r / br) && Math.floor(c2 / bc) === Math.floor(c / bc))
          if (samme && v[r2][c2] === v[r][c]) feil[r][c] = true
        }
    }
  return feil
}

/** Teller løsninger (stopper ved `grense`). 1 = brettet har nøyaktig én løsning. */
export function antallSudokuLosninger(n: number, puz: readonly (readonly number[])[], grense = 2, diag = false): number {
  const [br, bc] = sudokuBoks(n)
  const g = puz.map((r) => [...r])
  let antall = 0
  const kandidater = (r: number, c: number) => {
    const brukt = new Set<number>()
    for (let k = 0; k < n; k++) {
      brukt.add(g[r][k])
      brukt.add(g[k][c])
    }
    const r0 = Math.floor(r / br) * br
    const c0 = Math.floor(c / bc) * bc
    for (let i = 0; i < br; i++) for (let j = 0; j < bc; j++) brukt.add(g[r0 + i][c0 + j])
    if (diag && r === c) for (let k = 0; k < n; k++) brukt.add(g[k][k])
    if (diag && r + c === n - 1) for (let k = 0; k < n; k++) brukt.add(g[k][n - 1 - k])
    return Array.from({ length: n }, (_, i) => i + 1).filter((x) => !brukt.has(x))
  }
  const rek = () => {
    if (antall >= grense) return
    let best: [number, number, number[]] | null = null
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++)
        if (!g[r][c]) {
          const k = kandidater(r, c)
          if (!best || k.length < best[2].length) best = [r, c, k]
        }
    if (!best) {
      antall++
      return
    }
    const [r, c, k] = best
    for (const x of k) {
      g[r][c] = x
      rek()
    }
    g[r][c] = 0
  }
  rek()
  return antall
}

/** Stemmer tallene i buret med regnetegnet og målet? */
export function kenkenBurOk(b: Bur, verdier: readonly number[]): boolean {
  const v = [...verdier]
  switch (b.op) {
    case '=':
      return v.length === 1 && v[0] === b.t
    case '+':
      return v.reduce((a, x) => a + x, 0) === b.t
    case '·':
      return v.reduce((a, x) => a * x, 1) === b.t
    case '−':
      return v.length === 2 && Math.abs(v[0] - v[1]) === b.t
    case ':':
      return v.length === 2 && (v[0] / v[1] === b.t || v[1] / v[0] === b.t)
  }
}

export function kenkenOk(o: Extract<Oppg, { type: 'kenken' }>, g: readonly (readonly number[])[]): boolean {
  const n = o.n
  for (let i = 0; i < n; i++) {
    const rad = new Set(g[i])
    const kol = new Set(g.map((r) => r[i]))
    if (rad.size !== n || kol.size !== n) return false
  }
  return o.cages.every((b) => kenkenBurOk(b, b.cells.map(([r, c]) => g[r][c])))
}

/** Teller løsninger av et KenKen-brett (stopper ved `grense`). */
export function antallKenkenLosninger(o: Extract<Oppg, { type: 'kenken' }>, grense = 2): number {
  const n = o.n
  const g = Array.from({ length: n }, () => Array<number>(n).fill(0))
  const burAv = new Map<string, Bur>()
  o.cages.forEach((b) => b.cells.forEach(([r, c]) => burAv.set(`${r},${c}`, b)))
  let antall = 0
  const rek = (k: number) => {
    if (antall >= grense) return
    if (k === n * n) {
      antall++
      return
    }
    const r = Math.floor(k / n)
    const c = k % n
    for (let x = 1; x <= n; x++) {
      if (g[r].slice(0, c).includes(x)) continue
      if (g.slice(0, r).some((rad) => rad[c] === x)) continue
      g[r][c] = x
      const b = burAv.get(`${r},${c}`)!
      const alle = b.cells.map(([rr, cc]) => g[rr][cc])
      const ferdig = alle.every((v) => v > 0)
      if ((ferdig && kenkenBurOk(b, alle)) || (!ferdig && (b.op !== '+' || alle.reduce((a, v) => a + v, 0) < b.t) && (b.op !== '·' || alle.filter(Boolean).reduce((a, v) => a * v, 1) <= b.t))) rek(k + 1)
      g[r][c] = 0
    }
  }
  rek(0)
  return antall
}

/** Alle rader, kolonner og begge diagonaler har summen S, og tallene i listen brukes én gang hver. */
export function magiskOk(n: number, v: readonly number[], S: number, tillatte?: readonly number[]): boolean {
  const sum = (idx: number[]) => idx.reduce((a, i) => a + v[i], 0)
  const rad = (r: number) => Array.from({ length: n }, (_, c) => r * n + c)
  const kol = (c: number) => Array.from({ length: n }, (_, r) => r * n + c)
  for (let i = 0; i < n; i++) if (sum(rad(i)) !== S || sum(kol(i)) !== S) return false
  if (sum(Array.from({ length: n }, (_, i) => i * n + i)) !== S) return false
  if (sum(Array.from({ length: n }, (_, i) => i * n + (n - 1 - i))) !== S) return false
  if (tillatte && [...v].sort((a, b) => a - b).join() !== [...tillatte].sort((a, b) => a - b).join()) return false
  return true
}

/** Hvert tall i en tallpyramide er summen av de to under. */
export const pyramideOk = (sol: readonly (readonly number[])[]) =>
  sol.every((rad, r) => r === sol.length - 1 || rad.every((v, i) => v === sol[r + 1][i] + sol[r + 1][i + 1]))

/** Kryss-tall: hvert svar står riktig i rutene sine, og regnestykkene gir svaret. */
export function kryssTallOk(o: Extract<Oppg, { type: 'crossnumber' }>, regn: (e: string) => number | null): boolean {
  return o.entries.every((e) => {
    const sifre = Array.from({ length: e.len }, (_, i) => (e.dir === 'A' ? o.solution[e.r][e.c + i] : o.solution[e.r + i][e.c])).join('')
    return sifre === String(e.a) && regn(e.e) === e.a
  })
}
