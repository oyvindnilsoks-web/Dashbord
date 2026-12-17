export const FEM_MINUTTER_MS = 5 * 60 * 1000
export const MAKS_OPPGAVE_LENGDE = 240
export const STANDARD_OPPGAVE = 'Skriv ned én ting du husker fra forrige time, og ett spørsmål du har.'

export interface DagensOppgave {
  dato: string
  tekst: string
}

export function lokalDato(na: Date): string {
  const toSifre = (tall: number) => String(tall).padStart(2, '0')
  return `${na.getFullYear()}-${toSifre(na.getMonth() + 1)}-${toSifre(na.getDate())}`
}

export function lesDagensOppgave(lagret: unknown, dato: string): string {
  if (typeof lagret !== 'object' || lagret === null) return STANDARD_OPPGAVE
  const oppgave = lagret as Partial<DagensOppgave>
  if (oppgave.dato !== dato || typeof oppgave.tekst !== 'string') return STANDARD_OPPGAVE
  return oppgave.tekst.slice(0, MAKS_OPPGAVE_LENGDE).trim() || STANDARD_OPPGAVE
}

export interface Nedtelling {
  restMs: number
  slutt: number | null
}

export function startNedtelling(na: number, restMs = FEM_MINUTTER_MS): Nedtelling {
  return { restMs, slutt: na + restMs }
}

export function tidIgjen(tid: Nedtelling, na: number): number {
  return tid.slutt === null ? tid.restMs : Math.max(0, tid.slutt - na)
}

export function pauseNedtelling(tid: Nedtelling, na: number): Nedtelling {
  return { restMs: tidIgjen(tid, na), slutt: null }
}
