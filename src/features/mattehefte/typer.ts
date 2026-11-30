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
  kort: string
  tekst: string
}

/** Tekst i svar og spørsmål kan inneholde enkel HTML (<b>, brøker som <span class="fr">). */
export type Html = string

export interface Cellesvar {
  b: true
  e: string
  v: string
  /** fasit slik den står i heftet */
  a: string
}
export type TabellCelle = { t: string } | { g: string; e: string } | Cellesvar

export interface FigurFelles {
  kind: string
}
export type Figur =
  | { kind: 'bar'; title?: string; cats: string[]; vals: number[]; ymax: number; step: number; unit?: string; empty?: boolean }
  | { kind: 'line'; title?: string; cats: string[]; vals: number[]; ymin: number; ymax: number; step: number; unit?: string }
  | { kind: 'pie'; title?: string; cats: string[]; vals: number[] }
  | { kind: 'grids'; shaded: number[] }
  | { kind: 'grid_blank'; n: number }
  | { kind: 'tally'; cats: string[]; vals: number[] }
  | { kind: 'datatable'; head: string[]; rows: string[][] }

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
  | (Felles & { type: 'match'; pairs: { l: { t?: Html; e?: string }; r: { t?: Html; e?: string } }[]; order: number[]; a: string[] })
  | (Felles & { type: 'table'; head: string[]; rows: TabellCelle[][] })
  | (Felles & { type: 'equation'; items: { lhs: string; rhs: string; v: string; a: string }[]; balance?: boolean; check?: boolean; cols?: number })
  | (Felles & { type: 'eqword'; items: { q: Html; lhs: string; rhs: string; v: string; unit?: string; a: string }[] })
  | (Felles & { type: 'ineq'; mode: 'list' | 'line'; lo?: number; hi?: number; items: IneqPost[] })
  | (Felles & { type: 'ineqword'; items: (IneqPost & { q: Html; a: string; best: number })[] })
  | (Felles & { type: 'stat'; ask: string[]; unit?: string; items: { navn?: string; data: number[]; a: Record<string, string> }[] })
  | (Felles & { type: 'numline_read'; lo: number; hi: number; step?: number; items: { e: string; v: string; a: string; bokstav: string }[] })
  | (Felles & { type: 'numline_mark'; lo: number; hi: number; step?: number; items: { e: string; v: string; a: string }[] })
  | (Felles & { type: 'compare'; items: { l: string; r: string; a: '<' | '>' | '=' }[] })
  | (Felles & { type: 'order'; dirn: 'asc' | 'desc'; items: { es: string[]; a: string[]; vs: string[] }[] })
  | (Felles & { type: 'parens'; items: { plain: string; target: string; e: string }[] })
  | (Felles & { type: 'target'; items: { nums: number[]; target: number; e: string }[] })
  | (Felles & {
      type: 'open'
      lines?: number
      ex?: { e: string; v: string; target: string }[]
      ex_text?: Html
      ex_prog?: unknown
    })
  | (Felles & { type: 'program'; table: { cols: string[]; rows: (string | number)[][]; navn?: string }; items: { prog: Kode[]; q?: string; out: string[]; note?: string }[] })
  | (Felles & { type: 'riddle'; items: { q: Html; sol: number[]; a: string }[] })
  | (Felles & { type: 'sudoku'; n: 4 | 6 | 9; puz: number[][]; sol: number[][]; singles?: boolean; symbols?: string; diag?: boolean })
  | (Felles & { type: 'futoshiki'; n: number; givens: [number, number, number][]; ineq: [number, number, number, number][]; sol: number[][] })
  | (Felles & { type: 'skyscraper'; n: number; top: number[]; bottom: number[]; left: number[]; right: number[]; givens: [number, number, number][]; sol: number[][] })
  | (Felles & { type: 'killer'; n: number; box: [number, number]; cages: { cells: [number, number][]; sum: number }[]; givens: [number, number, number][]; sol: number[][] })
  | (Felles & { type: 'kakuro'; rows: number; cols: number; grid: string[][]; clues: { dir: 'r' | 'd'; r: number; c: number; len: number; sum: number }[]; sol: number[][] })
  | (Felles & { type: 'logic'; n: number; kinds: string[]; cats: { navn: string; items: string[] }[]; clues: { k: 'same' | 'diff' | 'left' | 'adj'; a: [number, number]; b: [number, number]; text: string }[]; sol: number[][] })
  | (Felles & { type: 'matchsticks'; items: { tokens: [number, string, number, number]; a: [number, string, number, number] }[] })
  | (Felles & { type: 'code'; L: number; clues: [string, [number, number]][]; a: string })
  | (Felles & { type: 'weights'; shapes: string[]; eqs: { terms: number[]; total: number }[]; q: number[]; sol: number[]; a: number })
  | (Felles & { type: 'nonogram'; n: number; rows: number[][]; cols: number[][]; sol: number[][] })
  | (Felles & { type: 'numbrix'; n: number; givens: [number, number, number][]; sol: number[][] })
  | (Felles & { type: 'kenken'; n: number; cages: Bur[]; sol: number[][] })
  | (Felles & { type: 'magic'; n: number; vals: number[]; S: number; puz: number[]; sol: number[] })
  | (Felles & {
      type: 'crossnumber'
      pattern: string[]
      entries: { dir: 'A' | 'D'; r: number; c: number; len: number; nr: number; e: string; a: number }[]
      numbers: Record<string, number>
      solution: number[][]
    })
  | (Felles & { type: 'pyramid'; rows: number; given: [number, number, number][]; sol: number[][] })
  | { type: 'info'; id: string; title: string; html: Html; span2?: boolean }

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

export type Kode = [string, ...unknown[]]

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
