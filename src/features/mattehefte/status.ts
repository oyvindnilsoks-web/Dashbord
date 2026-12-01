// Fremdrift og status i matteheftet (ren logikk). Bruker samme tilstand som det engelske heftet, men egen nøkkel.
import { antallBingo } from '../ordbingo'
import { somBoolliste, type HefteTilstand, type Svarverdi } from '../aktivitetshefte/tilstand'
import { oppgaverPaaSiden } from './innhold'
import { antallFelter, erLukket, rett, type Oppgave } from './retting'
import type { Side } from './typer'

// Ny utgave av heftet (andre sider og oppgaver): egen nøkkel, så gamle svar ikke havner på feil oppgave.
export const NOKKEL = 'tavla.mattehefte7.utg2'

export interface Status {
  /** Antall delsvar i oppgaven (0 for åpne). */
  totalt: number
  riktige: number
  ferdig: boolean
}

/** Åpne oppgaver er ferdige når eleven har krysset av «Gjort». Lukkede er ferdige når alle felt er riktige. */
export function oppgaveStatus(o: Oppgave, t: HefteTilstand): Status {
  if (!erLukket(o)) return { totalt: 0, riktige: 0, ferdig: !!t.gjort[o.id] }
  const r = rett(o, t.svar[o.id])
  const riktige = r.filter(Boolean).length
  return { totalt: antallFelter(o), riktige, ferdig: riktige === antallFelter(o) }
}

export function sideStatus(s: Side, t: HefteTilstand) {
  const oppg = oppgaverPaaSiden(s)
  const st = oppg.map((o) => oppgaveStatus(o, t))
  const ferdige = st.filter((x) => x.ferdig).length
  return { antall: oppg.length, ferdige, ferdig: oppg.length > 0 && ferdige === oppg.length }
}

export function fremdrift(sider: readonly Side[], t: HefteTilstand) {
  const medOppgaver = sider.filter((s) => oppgaverPaaSiden(s).length)
  const ferdige = medOppgaver.filter((s) => sideStatus(s, t).ferdig).length
  return { antall: medOppgaver.length, ferdige, prosent: medOppgaver.length ? Math.round((ferdige / medOppgaver.length) * 100) : 0 }
}

/** Har eleven begynt på oppgaven? (Brukes til «påbegynt» i innholdslista.) */
export function harSvar(o: Oppgave, t: HefteTilstand): boolean {
  if (t.gjort[o.id]) return true
  const v: Svarverdi | undefined = t.svar[o.id]
  const rørt = (x: Svarverdi | undefined): boolean => (Array.isArray(x) ? x.some(rørt) : typeof x === 'string' ? x.trim() !== '' : x !== null && x !== undefined && x !== false)
  return rørt(v)
}

/** Antall ruter krysset av på bingobrettet (FREE teller) og hvor mange bingoer eleven har. */
export function bingoStatusMatte(ruter: string[], v: Svarverdi | undefined): { kryss: number; bingoer: number; totalt: number } {
  const kryss = somBoolliste(v, ruter.length).map((k, i) => k || ruter[i] === 'FREE')
  return { kryss: kryss.filter(Boolean).length, bingoer: antallBingo(kryss, 5), totalt: ruter.length }
}
