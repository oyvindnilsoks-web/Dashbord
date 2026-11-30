// Elevens svar og fremgang. Alt ligger under én nøkkel i localStorage på denne enheten – ingen navn, ingen nettverk.

export const NOKKEL = 'tavla.aktivitetshefte7'

export type Svarverdi = string | number | boolean | null | Svarverdi[]

export interface HefteTilstand {
  versjon: 1
  /** Nøkkel: `<side>.<oppgave>`. Formen på verdien avhenger av oppgavetypen. */
  svar: Record<string, Svarverdi>
  /** Åpne oppgaver eleven har krysset av som gjort. */
  gjort: Record<string, true>
  /** Oppgaver der eleven har trykket «Sjekk svar» (da vises riktig/prøv igjen). */
  sjekket: Record<string, true>
  /** Lærervalg: vis fasit på alle oppgaver. */
  visFasit?: boolean
}

export const tomTilstand = (): HefteTilstand => ({ versjon: 1, svar: {}, gjort: {}, sjekket: {} })

function erSvarverdi(v: unknown, dybde = 0): v is Svarverdi {
  if (v === null || ['string', 'number', 'boolean'].includes(typeof v)) return typeof v !== 'number' || Number.isFinite(v)
  return dybde < 3 && Array.isArray(v) && v.length <= 400 && v.every((x) => erSvarverdi(x, dybde + 1))
}

function sannKart(v: unknown): Record<string, true> {
  const ut: Record<string, true> = {}
  if (v && typeof v === 'object' && !Array.isArray(v)) for (const [k, x] of Object.entries(v)) if (x === true) ut[k] = true
  return ut
}

/** Leser lagret tilstand defensivt. Ugyldige deler forkastes, resten beholdes. */
export function lesTilstand(data: unknown): HefteTilstand {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return tomTilstand()
  const d = data as Record<string, unknown>
  if (d.versjon !== 1) return tomTilstand()
  const svar: Record<string, Svarverdi> = {}
  if (d.svar && typeof d.svar === 'object' && !Array.isArray(d.svar)) {
    for (const [k, v] of Object.entries(d.svar)) {
      if (typeof k === 'string' && k.length < 80 && erSvarverdi(v)) svar[k] = typeof v === 'string' ? v.slice(0, 5000) : v
    }
  }
  return { versjon: 1, svar, gjort: sannKart(d.gjort), sjekket: sannKart(d.sjekket), visFasit: d.visFasit === true || undefined }
}

// ---------- Hjelpere for å lese verdier trygt

export function somTekst(v: Svarverdi | undefined): string {
  return typeof v === 'string' ? v : ''
}

export function somTekstliste(v: Svarverdi | undefined, lengde: number): string[] {
  const l = Array.isArray(v) ? v : []
  return Array.from({ length: lengde }, (_, i) => (typeof l[i] === 'string' ? (l[i] as string) : ''))
}

export function somTallliste(v: Svarverdi | undefined, lengde: number): (number | null)[] {
  const l = Array.isArray(v) ? v : []
  return Array.from({ length: lengde }, (_, i) => (typeof l[i] === 'number' ? (l[i] as number) : null))
}

export function somValgliste(v: Svarverdi | undefined, lengde: number): (string | null)[] {
  const l = Array.isArray(v) ? v : []
  return Array.from({ length: lengde }, (_, i) => (typeof l[i] === 'string' ? (l[i] as string) : null))
}

export function somBoolliste(v: Svarverdi | undefined, lengde: number): boolean[] {
  const l = Array.isArray(v) ? v : []
  return Array.from({ length: lengde }, (_, i) => l[i] === true)
}

export function somListeliste(v: Svarverdi | undefined, lengde: number): string[][] {
  const l = Array.isArray(v) ? v : []
  return Array.from({ length: lengde }, (_, i) => {
    const x = l[i]
    return Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string') : []
  })
}

/** Ny tilstand med én verdi endret (uten å endre den gamle). */
export function medSvar(t: HefteTilstand, nokkel: string, verdi: Svarverdi): HefteTilstand {
  return { ...t, svar: { ...t.svar, [nokkel]: verdi } }
}

export function medFlagg(t: HefteTilstand, felt: 'gjort' | 'sjekket', nokkel: string, pa: boolean): HefteTilstand {
  const kopi = { ...t[felt] }
  if (pa) kopi[nokkel] = true
  else delete kopi[nokkel]
  return { ...t, [felt]: kopi }
}
