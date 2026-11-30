// «Lever til læreren»: elevens fremgang som en kort kode i en lenke (ingen server).
// Ren logikk, ingen DOM. Koden er bitpakket og base64url, med versjon, utgave-fingeravtrykk og sjekksum.
// Skriv-svar følger IKKE med i koden; de kopieres separat som tekst.
import { erApen, harSvar, oppgaveNokkel, oppgaveStatus, sideStatus } from './sjekk'
import { somTekst, somTekstliste, type HefteTilstand } from './tilstand'
import { alleLuker } from './tekst'
import type { Puslespill, Side, SeksjonId } from './typer'

export const FORMAT_VERSJON = 1
export const NOKKEL_LEVERINGER = 'tavla.aktivitetshefte7.leveringer'
export const NOKKEL_ELEVNAVN = 'tavla.aktivitetshefte7.elevnavn'
export const MAKS_NAVN = 24
const EPOKE_MS = Date.UTC(2024, 0, 1)
const MAKS_KODE = 1500

/** 0 = ikke startet, 1 = påbegynt, 2 = ferdig. */
export type SideStatus = 0 | 1 | 2

export interface SideResultat {
  status: SideStatus
  /** Riktige / totalt for oppgaver som rettes automatisk. 0/0 = ingen slike. */
  riktige: number
  totalt: number
}

export interface Levering {
  navn: string
  /** Millisekunder siden 1970, avrundet til minutt. */
  tid: number
  /** Én per side som har oppgaver, i bokas rekkefølge. */
  sider: SideResultat[]
}

export type Resultat<T> = { ok: true; verdi: T } | { ok: false; feil: string }

const medOppgaver = (sider: readonly Side[]) => sider.filter((s) => s.oppgaver.length > 0)

export function renskNavn(navn: string): string {
  // eslint-disable-next-line no-control-regex
  return Array.from(navn.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, MAKS_NAVN).join('')
}

// ---------- Sammendrag fra tilstand

export function lagLevering(navn: string, tid: number, sider: readonly Side[], t: HefteTilstand, p: Puslespill): Levering {
  return {
    navn: renskNavn(navn),
    tid: Math.floor(tid / 60000) * 60000,
    sider: medOppgaver(sider).map((s) => {
      const st = sideStatus(s, t, p)
      const paabegynt = s.oppgaver.some((o) => harSvar(s.id, o, t))
      let riktige = 0
      let totalt = 0
      for (const o of s.oppgaver) {
        if (!harSvar(s.id, o, t)) continue // urørte «merk»-oppgaver ville ellers telle uskyldige ikke-valg som riktige
        const x = oppgaveStatus(s.id, o, t, p)
        riktige += x.riktige
        totalt += x.totalt
      }
      return { status: st.ferdig ? 2 : paabegynt ? 1 : 0, riktige, totalt }
    }),
  }
}

// ---------- Binærformat

function fingeravtrykk(sider: readonly Side[]): number {
  let h = 0x811c9dc5
  for (const ch of medOppgaver(sider).map((s) => s.id).join('|')) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h & 0xffff
}

function sjekksum(b: readonly number[]): number {
  let h = 0x811c9dc5
  for (const x of b) {
    h ^= x
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return (h ^ (h >>> 16)) & 0xffff
}

function skrivVarint(ut: number[], n: number) {
  let v = Math.max(0, Math.floor(n))
  while (v >= 0x80) {
    ut.push((v & 0x7f) | 0x80)
    v = Math.floor(v / 128)
  }
  ut.push(v)
}

function tilBase64url(b: Uint8Array): string {
  let s = ''
  for (const x of b) s += String.fromCharCode(x)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fraBase64url(kode: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(kode) || kode.length > MAKS_KODE) return null
  try {
    const s = atob(kode.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (kode.length % 4)) % 4))
    return Uint8Array.from(s, (c) => c.charCodeAt(0))
  } catch {
    return null
  }
}

/** Koden (uten lenke). `sider` er hele boka; bare sider med oppgaver tas med. */
export function kodLevering(l: Levering, sider: readonly Side[]): string {
  const ut: number[] = [FORMAT_VERSJON]
  skrivVarint(ut, Math.max(0, (l.tid - EPOKE_MS) / 60000))
  const fp = fingeravtrykk(sider)
  ut.push(fp >> 8, fp & 0xff)
  const navn = Array.from(new TextEncoder().encode(renskNavn(l.navn)))
  ut.push(navn.length, ...navn)
  for (const s of l.sider) {
    const auto = s.totalt > 0
    ut.push(s.status | (auto ? 4 : 0))
    if (auto) {
      skrivVarint(ut, s.riktige)
      skrivVarint(ut, s.totalt)
    }
  }
  const sum = sjekksum(ut)
  ut.push(sum >> 8, sum & 0xff)
  return tilBase64url(Uint8Array.from(ut))
}

const FEIL = {
  ugyldig: 'Koden ser ikke riktig ut. Er hele lenken eller koden med?',
  versjon: 'Koden er laget med en annen versjon av heftet. Be eleven åpne heftet på nytt og lage ny kode.',
  utgave: 'Koden hører til en annen utgave av heftet enn denne.',
}

export function lesLevering(kode: string, sider: readonly Side[]): Resultat<Levering> {
  const feil = (f: string): Resultat<Levering> => ({ ok: false, feil: f })
  try {
    const b = fraBase64url(kode.trim())
    if (!b || b.length < 8) return feil(FEIL.ugyldig)
    const data = Array.from(b)
    const kropp = data.slice(0, -2)
    if (sjekksum(kropp) !== ((data[data.length - 2] << 8) | data[data.length - 1])) return feil(FEIL.ugyldig)
    let i = 0
    if (kropp[i++] !== FORMAT_VERSJON) return feil(FEIL.versjon)
    const les = () => {
      let n = 0
      let mul = 1
      for (let k = 0; k < 5; k++) {
        if (i >= kropp.length) throw new Error('slutt')
        const x = kropp[i++]
        n += (x & 0x7f) * mul
        if (!(x & 0x80)) return n
        mul *= 128
      }
      throw new Error('for langt tall')
    }
    const min = les()
    if (i + 3 > kropp.length) return feil(FEIL.ugyldig)
    const fp = (kropp[i] << 8) | kropp[i + 1]
    i += 2
    if (fp !== fingeravtrykk(sider)) return feil(FEIL.utgave)
    const nl = kropp[i++]
    if (nl > MAKS_NAVN * 4 || i + nl > kropp.length) return feil(FEIL.ugyldig)
    const navn = renskNavn(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(kropp.slice(i, i + nl))))
    i += nl
    if (!navn) return feil(FEIL.ugyldig)
    const resultat: SideResultat[] = []
    for (const _ of medOppgaver(sider)) {
      if (i >= kropp.length) return feil(FEIL.ugyldig)
      const f = kropp[i++]
      const status = f & 3
      if (status > 2 || f > 7) return feil(FEIL.ugyldig)
      let riktige = 0
      let totalt = 0
      if (f & 4) {
        riktige = les()
        totalt = les()
        if (riktige > totalt || totalt > 5000) return feil(FEIL.ugyldig)
      }
      resultat.push({ status: status as SideStatus, riktige, totalt })
    }
    if (i !== kropp.length) return feil(FEIL.ugyldig)
    return { ok: true, verdi: { navn, tid: EPOKE_MS + min * 60000, sider: resultat } }
  } catch {
    return feil(FEIL.ugyldig)
  }
}

// ---------- Lenke

/** Fullstendig lenke. `grunn` er `location.origin + location.pathname`. */
export const leveringLenke = (grunn: string, kode: string) => `${grunn}#aktivitetshefte/levering/${kode}`

/** Henter koden ut av en innlimt lenke eller en ren kode. */
export function trekkUtKode(tekst: string): string {
  const t = tekst.trim()
  const m = t.match(/levering\/([A-Za-z0-9_-]+)/)
  return m ? m[1] : t.replace(/\s+/g, '')
}

// ---------- Klasseliste (lærerens enhet)

export type Klasseliste = Levering[]

const nokkelNavn = (n: string) => n.trim().toLocaleLowerCase('nb')

export type Utfall = 'ny' | 'erstattet' | 'beholdt'

/** Legger til en innlevering. Nyeste fra samme navn vinner; er den nye eldre, beholdes den gamle. */
export function leggTilLevering(liste: Klasseliste, ny: Levering): { liste: Klasseliste; utfall: Utfall } {
  const k = nokkelNavn(ny.navn)
  const gammel = liste.find((x) => nokkelNavn(x.navn) === k)
  if (!gammel) return { liste: sorterEtterNavn([...liste, ny]), utfall: 'ny' }
  if (ny.tid < gammel.tid) return { liste, utfall: 'beholdt' }
  return { liste: sorterEtterNavn(liste.map((x) => (x === gammel ? ny : x))), utfall: 'erstattet' }
}

export const fjernLevering = (liste: Klasseliste, navn: string): Klasseliste => liste.filter((x) => nokkelNavn(x.navn) !== nokkelNavn(navn))

export const sorterEtterNavn = (liste: Klasseliste): Klasseliste => [...liste].sort((a, b) => a.navn.localeCompare(b.navn, 'nb'))

/** Leser lagret klasseliste defensivt. */
export function lesKlasseliste(data: unknown, sider: readonly Side[]): Klasseliste {
  if (!Array.isArray(data)) return []
  const antall = medOppgaver(sider).length
  const ut: Klasseliste = []
  for (const d of data.slice(0, 500)) {
    if (!d || typeof d !== 'object') continue
    const x = d as Record<string, unknown>
    if (typeof x.navn !== 'string' || typeof x.tid !== 'number' || !Number.isFinite(x.tid) || !Array.isArray(x.sider) || x.sider.length !== antall) continue
    const ok = x.sider.every(
      (s) => s && typeof s === 'object' && [0, 1, 2].includes((s as SideResultat).status) && Number.isInteger((s as SideResultat).riktige) && Number.isInteger((s as SideResultat).totalt) && (s as SideResultat).riktige >= 0 && (s as SideResultat).riktige <= (s as SideResultat).totalt,
    )
    const navn = renskNavn(x.navn)
    if (ok && navn && !ut.some((y) => nokkelNavn(y.navn) === nokkelNavn(navn))) {
      ut.push({ navn, tid: x.tid, sider: (x.sider as SideResultat[]).map((s) => ({ status: s.status, riktige: s.riktige, totalt: s.totalt })) })
    }
  }
  return sorterEtterNavn(ut)
}

// ---------- Oppsummering per seksjon

export interface SeksjonSum {
  ferdige: number
  antall: number
  riktige: number
  totalt: number
}

export function oppsummer(l: Levering, sider: readonly Side[]): { perSeksjon: Partial<Record<SeksjonId, SeksjonSum>>; sum: SeksjonSum } {
  const perSeksjon: Partial<Record<SeksjonId, SeksjonSum>> = {}
  const sum: SeksjonSum = { ferdige: 0, antall: 0, riktige: 0, totalt: 0 }
  medOppgaver(sider).forEach((s, i) => {
    const r = l.sider[i]
    if (!r) return
    const a = (perSeksjon[s.seksjon] ??= { ferdige: 0, antall: 0, riktige: 0, totalt: 0 })
    for (const m of [a, sum]) {
      m.antall++
      if (r.status === 2) m.ferdige++
      m.riktige += r.riktige
      m.totalt += r.totalt
    }
  })
  return { perSeksjon, sum }
}

export const prosent = (s: { riktige: number; totalt: number }): number | null => (s.totalt > 0 ? Math.round((s.riktige / s.totalt) * 100) : null)

// ---------- Skrivesvar som tekst

export function skrivesvarTekst(navn: string, sider: readonly Side[], t: HefteTilstand): string {
  const biter: string[] = []
  for (const s of sider) {
    for (const o of s.oppgaver) {
      const v = t.svar[oppgaveNokkel(s.id, o)]
      let tekst = ''
      if (o.type === 'skriv') tekst = somTekst(v).trim()
      else if (o.type === 'luker' && erApen(o)) tekst = somTekstliste(v, alleLuker(o.linjer).length).map((x) => x.trim()).filter(Boolean).join('\n')
      if (tekst) biter.push(`${renskNavn(navn) || '(uten navn)'} | ${s.tittel} | ${o.tittel}\n${tekst}`)
    }
  }
  return biter.join('\n\n')
}
