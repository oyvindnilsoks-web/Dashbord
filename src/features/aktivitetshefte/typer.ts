// Typer for den digitale utgaven av «Word Explorers – Aktivitetshefte 5» (7. trinn).
// Innholdet er på engelsk som i boka; feltnavn og typer er på norsk.
// Tekstfelt kan ha enkel formatering: **fet** og *kursiv*.

export type Nivaa = 1 | 2 | 3

export type SeksjonId =
  | 'bingo'
  | 'start'
  | 'talk'
  | 'gram'
  | 'read'
  | 'world'
  | 'write'
  | 'xmas'
  | 'colour'
  | 'cross'
  | 'ws'
  | 'fun'

export interface Seksjon {
  id: SeksjonId
  navn: string
  /** Kort beskrivelse på norsk til innholdslista. */
  om: string
  farge: string
  bilde?: string
}

/** Fargene som brukes i «read and colour»-oppgavene. */
export type Fargenavn =
  | 'red'
  | 'blue'
  | 'green'
  | 'yellow'
  | 'brown'
  | 'orange'
  | 'pink'
  | 'purple'
  | 'grey'
  | 'black'

// ---------- Blokker: tekst og støtte som ikke er svarfelt

export type Blokk =
  | { type: 'tekst'; tekst: string }
  | { type: 'boks'; tittel?: string; tekst: string | string[] }
  | { type: 'ordbank'; ord: string[] }
  | { type: 'lesetekst'; avsnitt: string[]; lytt?: string }
  | { type: 'bilde'; src: string; alt: string }
  | { type: 'liste'; punkter: string[]; nummerert?: boolean }
  | { type: 'tabell'; kolonner: string[]; rader: string[][] }
  | { type: 'kort'; kort: { tittel: string; sitat?: string; tekst: string }[] }
  | { type: 'brett'; ruter: string[] }

// ---------- Oppgaver

interface Felles {
  /** Nummer på siden («1», «2» …). Hele id-en blir `<side>.<id>`. */
  id: string
  tittel: string
  nivaa?: Nivaa
  /** Instruksjon til eleven, på engelsk som i boka. */
  instruks?: string
  blokker?: Blokk[]
  /** Fasit eller eksempelsvar som vises med «Vis fasit» (for åpne oppgaver og forklaringer). */
  fasit?: string
}

/** Luker: `{svar|alternativ}` er en luke med fasit, `{}` er en åpen luke. */
export interface LukeOppgave extends Felles {
  type: 'luker'
  linjer: string[]
  /** Store/små bokstaver og tegnsetting teller (oppgaver om nettopp det). */
  streng?: boolean
  /** Brede felt for hele setninger. */
  lange?: boolean
  nummerert?: boolean
  /** Ett bilde per linje (bildeoppgaver), med alt-tekst. */
  bilder?: { src: string; alt: string }[]
}

export interface ValgOppgave extends Felles {
  type: 'valg'
  /** `svar` mangler = ingen fasit (meningsspørsmål eller egenvurdering). */
  sporsmal: { tekst: string; alternativer: string[]; svar?: number }[]
}

export interface ParOppgave extends Felles {
  type: 'par'
  venstre: string[]
  /** I samme rekkefølge som i boka. */
  hoyre: string[]
  /** For hvert ord til venstre: indeksen i `hoyre`. */
  svar: number[]
}

export interface SorterOppgave extends Felles {
  type: 'sorter'
  ord: string[]
  kolonner: string[]
  /** For hvert ord: kolonnen det hører til. */
  svar: number[]
}

export interface NummererOppgave extends Felles {
  type: 'nummerer'
  linjer: string[]
  /** For hver linje: riktig plass (1, 2, 3 …). */
  svar: number[]
}

/** Trykk på ord for å merke dem. `[ord|K]` skal merkes med kategori K, `[flere ord]` er ett trykkfelt. */
export interface MerkOppgave extends Felles {
  type: 'merk'
  kategorier: { kode: string; navn: string; farge: string }[]
  tekster: string[]
  /** Del ordene opp i bokstaver (stumme bokstaver). */
  bokstaver?: boolean
}

export type Celle = string | { svar?: string[]; plass?: string } | { stjerner: true }

export interface TabellOppgave extends Felles {
  type: 'tabell'
  kolonner: string[]
  rader: Celle[][]
}

export interface SkrivOppgave extends Felles {
  type: 'skriv'
  /** Omtrent hvor mange linjer eleven bør skrive. */
  linjer?: number
  plassholder?: string
}

export interface MuntligOppgave extends Felles {
  type: 'muntlig'
}

export interface PapirOppgave extends Felles {
  type: 'papir'
  /** Hva eleven gjør i stedet på skjermen, hvis noe. */
  merknad?: string
}

export interface AvkrysningOppgave extends Felles {
  type: 'avkrysning'
  punkter: string[]
  /** Hvor mange som må krysses av før oppgaven er ferdig (standard: alle). */
  minst?: number
}

export interface FargeleggOppgave extends Felles {
  type: 'fargelegg'
  bilde: string
  bildeAlt: string
  /** `farger: null` = eleven velger selv. */
  punkter: { tekst: string; farger: Fargenavn[] | null }[]
}

export interface KryssordOppgave extends Felles {
  type: 'kryssord'
  ordbank?: boolean
}

export interface OrdjaktOppgave extends Felles {
  type: 'ordjakt'
  bilde?: string
}

export interface FargeruteOppgave extends Felles {
  type: 'fargerute'
}

export interface BingoOppgave extends Felles {
  type: 'bingo'
  /** 25 ruter; «FREE» er alltid krysset av. */
  ruter: string[]
}

export type Oppgave =
  | LukeOppgave
  | ValgOppgave
  | ParOppgave
  | SorterOppgave
  | NummererOppgave
  | MerkOppgave
  | TabellOppgave
  | SkrivOppgave
  | MuntligOppgave
  | PapirOppgave
  | AvkrysningOppgave
  | FargeleggOppgave
  | KryssordOppgave
  | OrdjaktOppgave
  | FargeruteOppgave
  | BingoOppgave

export interface Side {
  id: string
  tittel: string
  seksjon: SeksjonId
  /** Learning goal fra boka (engelsk). */
  mal?: string
  /** Utfordringssider (Challenge Zone i boka). */
  ekspert?: boolean
  intro?: Blokk[]
  oppgaver: Oppgave[]
}

// ---------- Puslespill eksportert fra hefte-generatoren

export interface KryssordData {
  rader: number
  kolonner: number
  ord: { nr: number; ord: string; hint: string; rad: number; kol: number; retning: 'vannrett' | 'loddrett' }[]
}

export interface OrdjaktData {
  storrelse: number
  rutenett: string[]
  ord: { ord: string; ruter: [number, number][] }[]
}

export interface FargeruteData {
  kolonner: number
  ruter: { ord: string; klasse: 'noun' | 'verb' | 'adjective' | 'number' }[]
}

export interface Puslespill {
  kryssord: Record<string, KryssordData>
  ordjakt: Record<string, OrdjaktData>
  fargerute: FargeruteData
}
