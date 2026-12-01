// Typer for den digitale utgaven av «Aktivitetshefte matematikk 7 – Tallknusere».
// Dataene kommer fra det trykte heftet (src/data/mattehefte.json, laget av scripts/eksporter-mattehefte.py).

export type Tone = 'petrol' | 'korall' | 'sennep' | 'blekk'

export interface Seksjon {
  id: string
  nr: string
  navn: string
  tone: Tone
}

export interface Maal {
  id: number
  /** `full`, `delvis` (mål 2: bare hele tall) eller `ingen` (vises som «Ikke dekket i denne utgaven»). */
  dekning: 'full' | 'delvis' | 'ingen'
  kort: string
  tekst: string
}

/** Tekst i svar og spørsmål kan inneholde enkel HTML (<b>, brøker som <span class="fr">). */
export type Html = string

export interface FigurFelles {
  kind: string
}
export type Figur =
  | { kind: 'bar'; title?: string; cats: string[]; vals: number[]; ymax: number; step: number; unit?: string; empty?: boolean }

interface Felles {
  id: string
  nr?: number
  title: string
  instr?: Html
  level?: 1 | 2 | 3
  hint?: string | null
  figure?: Figur
}

export interface Post {
  /** Spørsmålstekst som HTML (bare der teksten er skrevet inn i boka). */
  q?: Html
  e: string
  v: string
  a: string
  unit?: string
  fmt?: string
  shown?: string
}

export type Oppg =
  | (Felles & { type: 'calc' | 'word'; items: Post[]; cols?: number })
  | (Felles & { type: 'tf'; items: { e: string; v: string; a: 'sant' | 'usant'; q?: Html }[] })
  | (Felles & { type: 'mc'; items: { q: Html; opts: { t?: Html; e?: string }[]; k: number; a: string }[] })
  | (Felles & { type: 'equation'; items: { lhs: string; rhs: string; v: string; a: string }[]; balance?: boolean; check?: boolean; cols?: number })
  | (Felles & { type: 'eqword'; items: { q: Html; lhs: string; rhs: string; v: string; unit?: string; a: string }[] })
  | (Felles & { type: 'ineq'; mode: 'list' | 'line'; lo?: number; hi?: number; items: IneqPost[] })
  | (Felles & { type: 'numline_read'; lo: number; hi: number; step?: number; items: { e: string; v: string; a: string; bokstav: string }[] })
  | (Felles & { type: 'numline_mark'; lo: number; hi: number; step?: number; items: { e: string; v: string; a: string }[] })
  | (Felles & { type: 'compare'; items: { l: string; r: string; a: '<' | '>' | '=' }[] })
  | (Felles & { type: 'order'; dirn: 'asc' | 'desc'; items: { es: string[]; a: string[]; vs: string[] }[] })
  | (Felles & { type: 'parens'; items: { plain: string; target: string; e: string }[] })
  | (Felles & {
      type: 'open'
      lines?: number
      ex?: { e: string; v: string; target: string }[]
      ex_text?: Html
    })
  | (Felles & { type: 'sudoku'; n: 4 | 6 | 9; puz: number[][]; sol: number[][]; singles?: boolean; symbols?: string; diag?: boolean })
  | (Felles & { type: 'futoshiki'; n: number; givens: [number, number, number][]; ineq: [number, number, number, number][]; sol: number[][] })
  | (Felles & { type: 'skyscraper'; n: number; top: number[]; bottom: number[]; left: number[]; right: number[]; givens: [number, number, number][]; sol: number[][] })
  | (Felles & { type: 'killer'; n: number; box: [number, number]; cages: { cells: [number, number][]; sum: number }[]; givens: [number, number, number][]; sol: number[][] })
  | (Felles & { type: 'logic'; n: number; kinds: string[]; cats: { navn: string; items: string[] }[]; clues: { k: 'same' | 'diff' | 'left' | 'adj'; a: [number, number]; b: [number, number]; text: string }[]; sol: number[][] })
  | (Felles & { type: 'matchsticks'; items: { tokens: [number, string, number, number]; a: [number, string, number, number] }[] })
  | (Felles & { type: 'code'; L: number; clues: [string, [number, number]][]; a: string })
  | (Felles & { type: 'nonogram'; n: number; rows: number[][]; cols: number[][]; sol: number[][] })
  | (Felles & { type: 'kenken'; n: number; cages: Bur[]; sol: number[][] })
  | (Felles & { type: 'arith'; mode: 'stack'; items: { a: number; op: '+' | '-' | '*'; b: number; v: number; extra?: number }[]; cols?: number; w?: number })
  | (Felles & { type: 'arith'; mode: 'div'; items: { a: number; b: number; q: number; r: number; work?: number }[]; cols?: number; rest?: boolean })
  | (Felles & { type: 'arith'; mode: 'gap'; items: { op: '+' | '-' | '*' | '/'; terms: (number | null)[]; v: number }[]; cols?: number })
  | (Felles & { type: 'multable'; rows: number[]; cols: number[]; given: [number, number][] })
  | (Felles & { type: 'maze_sq'; rows: number; cols: number; edges: Kant[]; start: [number, number]; end: [number, number]; path: [number, number][]; cs: number; fcs?: number })
  | (Felles & { type: 'maze_circle'; rings: number; sectors: number; edges: Kant[]; start: [number, number]; center: [number, number]; path: [number, number][]; w: number })
  | (Felles & { type: 'maze_math'; rows: number; cols: number; rule: 'g7' | 'partall' | 'e24'; cells: string[][]; start: [number, number]; end: [number, number]; path: [number, number][]; cs: number })
  | (Felles & { type: 'dots'; w: number; h: number; strokes: Strek[]; mode: 'count' | 'skip' | 'calc'; step: number; labels: string[]; vals: number[]; exprs?: string[]; px: number; fs: number; fpx: number; shape: string })
  | (Felles & { type: 'mirror'; w: number; h: number; cell: number; axis: { k: 'v' | 'h' | 'd'; at?: number }; lines: Strek[] })
  | (Felles & { type: 'gridcopy'; w: number; h: number; cell: number; lines: Strek[] })
  | (Felles & { type: 'colorcode'; pic: string[]; legend: { key: string; v: number; navn: string; hex: string }[]; cells: string[][]; cs: number; fs: number })
  | (Felles & { type: 'finddiff'; diffs: Forskjell[]; a: string })
  | (Felles & { type: 'shapecount'; items: { kind: 'fan' | 'grid' | 'sq'; q: string; ans: number; cs?: number; k?: number; cols?: number; rows?: number; n?: number }[] })
  | (Felles & { type: 'oddone'; items: { nums: number[]; regel: string; a: number }[] })
  | { type: 'info'; id: string; title: string; html: Html; span2?: boolean }

/** Åpen passasje mellom to naborutene: [rad, kolonne, rad, kolonne] (labyrint). */
export type Kant = [number, number, number, number]
/** En strek gjennom punkter [x, y]: åpen eller lukket. */
export interface Strek {
  pts: [number, number][]
  closed: boolean
}
/** Endring i bilde B (finn-feil): fjern, ny farge, flytt eller skaler et element i grunnscenen. */
export type Forskjell = ['remove', string] | ['recolor', string, string] | ['move', string, [number, number]] | ['scale', string, number]

export type IneqPost = {
  lhs: string
  op: string
  rhs: string
  dom: [number, number]
  sol: number[]
  /** grensen (kan være brøk i teksten) */
  b: string
  right: boolean
  incl: boolean
}

export interface Bur {
  cells: [number, number][]
  op: '+' | '·' | '−' | ':' | '='
  t: number
}

export type Sidetype = 'forside' | 'bingo' | 'laerer' | 'bruk' | 'innhold'

export interface Side {
  id: string
  /** Sidetall i papirheftet (1-basert). */
  nr: number
  sec: string
  title: string
  goals: number[]
  kind: Sidetype
  tasks: Oppg[]
  kjerne?: string
  intro?: Html
  goal_text?: Html
  tips?: Html[]
  bingo?: { t: string; mal: number | string }[]
  nivaa?: [string, string][]
  nivaatekst?: string
  oppgaveord?: [string, string, string][]
  tegn?: string[]
}

export interface Meta {
  tittel: string
  undertittel: string
  trinn: string
  laereplan: string
  palett: Record<string, string>
  seksjoner: Seksjon[]
  maal: Maal[]
}
