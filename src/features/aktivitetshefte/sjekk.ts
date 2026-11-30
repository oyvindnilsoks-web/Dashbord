// Retting og fremgang. Ren logikk: tar oppgaven og elevens lagrede svar, gir riktig/feil per del.
import { antallBingo } from '../ordbingo'
import { kryssordFerdig } from './kryssord'
import { alleLuker, erRiktig, merkFelt } from './tekst'
import {
  somBoolliste,
  somListeliste,
  somTekst,
  somTekstliste,
  somTallliste,
  somValgliste,
  type HefteTilstand,
  type Svarverdi,
} from './tilstand'
import type { Celle, FargeleggOppgave, Oppgave, Puslespill, Side } from './typer'

/** `true` riktig, `false` feil, `null` ikke svart / ingen fasit. */
export type Del = boolean | null

export function oppgaveNokkel(side: Side | string, oppgave: Oppgave | string): string {
  return `${typeof side === 'string' ? side : side.id}.${typeof oppgave === 'string' ? oppgave : oppgave.id}`
}

/** Åpne oppgaver har ingen fasit; der krysser eleven av «Gjort». */
export function erApen(o: Oppgave): boolean {
  switch (o.type) {
    case 'skriv':
    case 'muntlig':
    case 'papir':
      return true
    case 'luker':
      return alleLuker(o.linjer).every((l) => l.svar.length === 0)
    case 'valg':
      return o.sporsmal.every((s) => s.svar === undefined)
    case 'tabell':
      return !o.rader.flat().some((c) => typeof c === 'object' && 'svar' in c && c.svar?.length)
    default:
      return false
  }
}

// ---------- Per type

export function rettLuker(linjer: readonly string[], svar: readonly string[], streng = false): Del[] {
  return alleLuker(linjer).map((l, i) => (l.svar.length === 0 ? null : svar[i]?.trim() ? erRiktig(svar[i], l.svar, streng) : null))
}

export function rettIndekser(fasit: readonly (number | undefined)[], svar: readonly (number | null)[]): Del[] {
  return fasit.map((f, i) => (f === undefined || svar[i] === null || svar[i] === undefined ? null : svar[i] === f))
}

export function tabellCeller(rader: readonly Celle[][]): Celle[] {
  return rader.flat().filter((c) => typeof c === 'object')
}

export function rettTabell(rader: readonly Celle[][], svar: readonly string[]): Del[] {
  return tabellCeller(rader).map((c, i) => {
    if (typeof c !== 'object' || !('svar' in c) || !c.svar?.length) return null
    return svar[i]?.trim() ? erRiktig(svar[i], c.svar) : null
  })
}

export function rettMerk(tekster: readonly string[], bokstaver: boolean | undefined, svar: readonly (string | null)[]): boolean[] {
  return merkFelt(tekster, bokstaver)
    .flat()
    .map((f, i) => (svar[i] ?? null) === f.fasit)
}

export function rettFarger(o: FargeleggOppgave, svar: readonly string[][]): Del[] {
  return o.punkter.map((p, i) => {
    const valgt = svar[i] ?? []
    if (!valgt.length) return null
    if (p.farger === null) return true
    return valgt.length === p.farger.length && p.farger.every((f) => valgt.includes(f))
  })
}

// ---------- Status for en hel oppgave

export interface Status {
  ferdig: boolean
  /** Antall deler med fasit som er riktige / totalt. 0/0 for åpne oppgaver. */
  riktige: number
  totalt: number
}

const tell = (deler: Del[], totalt = deler.filter((d) => d !== null).length) => ({ riktige: deler.filter((d) => d === true).length, totalt })

export function oppgaveStatus(sideId: string, o: Oppgave, t: HefteTilstand, p: Puslespill): Status {
  const n = oppgaveNokkel(sideId, o)
  const v: Svarverdi | undefined = t.svar[n]
  const gjort = !!t.gjort[n]
  const medFasit = (deler: Del[], antallMedFasit: number): Status => {
    const { riktige } = tell(deler)
    return { ferdig: antallMedFasit > 0 ? riktige === antallMedFasit : gjort, riktige, totalt: antallMedFasit }
  }
  switch (o.type) {
    case 'skriv':
    case 'muntlig':
    case 'papir':
      return { ferdig: gjort, riktige: 0, totalt: 0 }
    case 'luker': {
      const luker = alleLuker(o.linjer)
      const deler = rettLuker(o.linjer, somTekstliste(v, luker.length), o.streng)
      const antall = luker.filter((l) => l.svar.length).length
      if (antall === 0) return { ferdig: gjort, riktige: 0, totalt: 0 }
      return medFasit(deler, antall)
    }
    case 'valg': {
      const fasit = o.sporsmal.map((s) => s.svar)
      const svar = somTallliste(v, fasit.length)
      const antall = fasit.filter((f) => f !== undefined).length
      if (antall === 0) return { ferdig: svar.every((s) => s !== null), riktige: 0, totalt: 0 }
      return medFasit(rettIndekser(fasit, svar), antall)
    }
    case 'par':
    case 'sorter':
    case 'nummerer': {
      const fasit = o.svar
      return medFasit(rettIndekser(fasit, somTallliste(v, fasit.length)), fasit.length)
    }
    case 'merk': {
      const felt = merkFelt(o.tekster, o.bokstaver).flat()
      const deler = rettMerk(o.tekster, o.bokstaver, somValgliste(v, felt.length))
      const riktige = deler.filter(Boolean).length
      return { ferdig: riktige === felt.length, riktige, totalt: felt.length }
    }
    case 'tabell': {
      const celler = tabellCeller(o.rader)
      const antall = celler.filter((c) => typeof c === 'object' && 'svar' in c && c.svar?.length).length
      if (antall === 0) return { ferdig: gjort, riktige: 0, totalt: 0 }
      return medFasit(rettTabell(o.rader, somTekstliste(v, celler.length)), antall)
    }
    case 'avkrysning': {
      const kryss = somBoolliste(v, o.punkter.length).filter(Boolean).length
      return { ferdig: kryss >= (o.minst ?? o.punkter.length), riktige: 0, totalt: 0 }
    }
    case 'fargelegg':
      return medFasit(rettFarger(o, somListeliste(v, o.punkter.length)), o.punkter.length)
    case 'kryssord': {
      const k = p.kryssord[sideId]
      const svar = somTekstliste(v, k.rader * k.kolonner)
      return { ferdig: kryssordFerdig(k, svar), riktige: 0, totalt: 0 }
    }
    case 'ordjakt': {
      const d = p.ordjakt[sideId]
      const funnet = Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
      const riktige = d.ord.filter((o) => funnet.includes(o.ord)).length
      return { ferdig: riktige === d.ord.length, riktige, totalt: d.ord.length }
    }
    case 'fargerute': {
      const fasit = p.fargerute.ruter.map((r) => KLASSER.indexOf(r.klasse))
      return medFasit(rettIndekser(fasit, somTallliste(v, fasit.length)), fasit.length)
    }
    case 'bingo': {
      const kryss = somBoolliste(v, 25).map((x, i) => x || o.ruter[i] === 'FREE')
      return { ferdig: antallBingo(kryss, 5) > 0, riktige: 0, totalt: 0 }
    }
  }
}

/** Hvor mange ruter som er krysset av (FREE teller med) og hvor mange bingoer eleven har på bingobrettet. */
export function bingoStatus(ruter: string[], v: Svarverdi | undefined): { kryss: number; bingoer: number; totalt: number } {
  const kryss = somBoolliste(v, ruter.length).map((x, i) => x || ruter[i] === 'FREE')
  return { kryss: kryss.filter(Boolean).length, bingoer: antallBingo(kryss, 5), totalt: ruter.length }
}

export const KLASSER = ['noun', 'verb', 'adjective', 'number'] as const

// ---------- Sider og hele heftet

export function sideStatus(s: Side, t: HefteTilstand, p: Puslespill) {
  const statuser = s.oppgaver.map((o) => oppgaveStatus(s.id, o, t, p))
  const ferdige = statuser.filter((x) => x.ferdig).length
  return { ferdige, antall: s.oppgaver.length, ferdig: s.oppgaver.length > 0 && ferdige === s.oppgaver.length }
}

/** Sider med oppgaver teller; rene informasjonssider (regler, kort, lærerside) gjør det ikke. */
export function fremdrift(sider: readonly Side[], t: HefteTilstand, p: Puslespill) {
  const medOppgaver = sider.filter((s) => s.oppgaver.length > 0)
  const ferdige = medOppgaver.filter((s) => sideStatus(s, t, p).ferdig).length
  return { ferdige, antall: medOppgaver.length, prosent: medOppgaver.length ? Math.round((ferdige / medOppgaver.length) * 100) : 0 }
}

/** Har eleven begynt på oppgaven? (brukes for å vise «påbegynt» i innholdslista) */
export function harSvar(sideId: string, o: Oppgave, t: HefteTilstand): boolean {
  const n = oppgaveNokkel(sideId, o)
  const v = t.svar[n]
  if (t.gjort[n]) return true
  const noe = (x: Svarverdi | undefined): boolean =>
    Array.isArray(x) ? x.some(noe) : typeof x === 'string' ? x.trim() !== '' : x !== null && x !== undefined && x !== false
  return noe(v) || somTekst(v) !== ''
}
