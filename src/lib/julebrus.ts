// Nettverk og lokal lagring for Julebrustest. Serverlogikken ligger i supabase/julebrustest.sql.
// Fornavnene lagres i Supabase (EU) etter Øyvinds ønske, og testen slettes etter 90 dager uten bruk.
import type { Tilstand } from '../features/julebrus'

const SUPABASE_URL = 'https://ifsjiuyfblsfozmvdett.supabase.co'
const SUPABASE_KEY = 'sb_publishable_9Eos2KhmOqSL8-LJs8Yxgw_MCPRHTU-' // offentlig nøkkel (med vilje; sikkerhet = RLS + funksjoner)

export interface Svar {
  ok: boolean
  feil?: string
  [nokkel: string]: unknown
}

async function rpc<T extends Svar>(navn: string, args: Record<string, unknown>): Promise<T> {
  const svar = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${navn}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  })
  if (!svar.ok) throw new Error(`Serverfeil ${svar.status}`)
  return (await svar.json()) as T
}

export const opprettTest = (navn: string, passord: string) =>
  rpc<Svar & { kode: string; vert: string; id: number; token: string }>('tavla_brus_opprett', { p_navn: navn, p_passord: passord })

/** fortsett: navnet finnes fra før (del 2 på en ny telefon), fortsett som den deltakeren. */
export const bliMed = (kode: string, navn: string, fortsett = false) =>
  rpc<Svar & { id: number; token: string; navn?: string }>('tavla_brus_bli_med', { p_kode: kode, p_navn: navn, p_fortsett: fortsett })

/** Åpne en tidligere test som vert (del 2), også fra en annen telefon. Krever startpassordet. */
export const taOver = (kode: string, navn: string, passord: string) =>
  rpc<Svar & { kode: string; vert: string; id: number; token: string; navn: string }>('tavla_brus_ta_over', { p_kode: kode, p_navn: navn, p_passord: passord })

export type HentSvar = (Svar & { uendret: true; versjon: number }) | (Svar & Tilstand & { uendret?: undefined })

export const hentTest = (kode: string, versjon: number, token: string | null) =>
  rpc<HentSvar>('tavla_brus_hent', { p_kode: kode, p_versjon: versjon, p_token: token })

export const hentSkjult = (kode: string, vert: string) =>
  rpc<Svar & { skjult: Record<string, string> | null; uten_telefon: Record<string, number> }>('tavla_brus_vert', { p_kode: kode, p_vert: vert })

export const nyRunde = (kode: string, vert: string, navn: string) =>
  rpc<Svar & { nr: number }>('tavla_brus_ny_runde', { p_kode: kode, p_vert: vert, p_navn: navn })

export const stem = (kode: string, token: string, nr: number, karakter: number) =>
  rpc<Svar>('tavla_brus_stem', { p_kode: kode, p_token: token, p_nr: nr, p_karakter: karakter })

/** Verten legger til en deltaker uten telefon. */
export const vertLeggTil = (kode: string, vert: string, navn: string) =>
  rpc<Svar & { id: number }>('tavla_brus_vert_legg_til', { p_kode: kode, p_vert: vert, p_navn: navn })

/** Verten setter eller retter en karakter for en deltaker (null fjerner den). */
export const vertStem = (kode: string, vert: string, id: number, nr: number, karakter: number | null) =>
  rpc<Svar>('tavla_brus_vert_stem', { p_kode: kode, p_vert: vert, p_id: id, p_nr: nr, p_karakter: karakter })

export const avslor = (kode: string, vert: string) => rpc<Svar>('tavla_brus_avslor', { p_kode: kode, p_vert: vert })

/** Verten avslutter testen (alle ser sluttresultatet) eller åpner den igjen. */
export const avslutt = (kode: string, vert: string, avslutt: boolean) =>
  rpc<Svar>('tavla_brus_avslutt', { p_kode: kode, p_vert: vert, p_avslutt: avslutt })

export const settAktiv = (kode: string, vert: string, id: number, aktiv: boolean) =>
  rpc<Svar>('tavla_brus_sett_aktiv', { p_kode: kode, p_vert: vert, p_id: id, p_aktiv: aktiv })

// ---- Lokal lagring: hvem jeg er i hver test ----

export interface MinPlass {
  id: number
  token: string
  navn: string
  vert?: string
}

const NOKKEL = 'tavla.julebrus'

function lesAlle(): Record<string, MinPlass & { tid: number }> {
  try {
    const data = JSON.parse(localStorage.getItem(NOKKEL) ?? '{}')
    return data && typeof data === 'object' ? data : {}
  } catch {
    return {}
  }
}

export function minPlass(kode: string): MinPlass | null {
  return lesAlle()[kode] ?? null
}

export function lagrePlass(kode: string, plass: MinPlass) {
  const alle = lesAlle()
  alle[kode] = { ...plass, tid: Date.now() }
  // Behold de ti siste testene.
  const nyeste = Object.entries(alle)
    .sort((a, b) => b[1].tid - a[1].tid)
    .slice(0, 10)
  try {
    localStorage.setItem(NOKKEL, JSON.stringify(Object.fromEntries(nyeste)))
  } catch {
    /* privat modus: testen virker likevel til fanen lukkes */
  }
}

export function glemPlass(kode: string) {
  const alle = lesAlle()
  delete alle[kode]
  try {
    localStorage.setItem(NOKKEL, JSON.stringify(alle))
  } catch {
    /* ignorer */
  }
}

/** Testene jeg har vært med i, nyeste først. */
export function mineTester(): { kode: string; navn: string; vert: boolean; tid: number }[] {
  return Object.entries(lesAlle())
    .map(([kode, p]) => ({ kode, navn: p.navn, vert: !!p.vert, tid: p.tid }))
    .sort((a, b) => b.tid - a.tid)
}
