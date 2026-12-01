// Ren logikk for prosjektet i animasjonsstudioet: rammer med timing, felles bakgrunn,
// avspillingsmodus, og rekkefølgen rammene spilles i. Bildene er data-URL-er.
import { rensFigur, type Strekfigur } from './strekfigur'

export const MAKS_RAMMER = 60
export const MIN_FPS = 1
export const MAKS_FPS = 24
export const MAKS_HOLD = 4
export const MAKS_FIGURER = 10

export type Modus = 'lokke' | 'frem-tilbake'

export interface Ramme {
  /** PNG med gjennomsiktig bakgrunn; tom streng = tom ramme. */
  bilde: string
  /** Hvor mange «tikk» rammen vises (1–4). Lenger hold = rammen står lenger. */
  hold: number
  /** Strekfigurer med ledd, tegnet oppå bildet. */
  figurer: Strekfigur[]
}

export interface Prosjekt {
  versjon: 2
  rammer: Ramme[]
  fps: number
  /** Felles bakgrunn bak alle rammer (PNG/JPEG), tom streng = hvit. */
  bakgrunn: string
  modus: Modus
}

export function tomRamme(bilde = ''): Ramme {
  return { bilde, hold: 1, figurer: [] }
}

/** Kopi av en ramme (figurene kopieres, så de kan stilles om uten å endre originalen). */
export function kopierRamme(r: Ramme): Ramme {
  return { ...r, figurer: r.figurer.map((f) => ({ ...f, vinkler: { ...f.vinkler } })) }
}

export function nyttProsjekt(): Prosjekt {
  return { versjon: 2, rammer: [tomRamme()], fps: 8, bakgrunn: '', modus: 'lokke' }
}

const erBilde = (s: unknown, jpeg = false): s is string =>
  typeof s === 'string' && (s === '' || s.startsWith('data:image/png;base64,') || (jpeg && s.startsWith('data:image/jpeg;base64,')))

export function klamFps(fps: unknown): number {
  const n = typeof fps === 'number' && Number.isFinite(fps) ? Math.round(fps) : 8
  return Math.min(MAKS_FPS, Math.max(MIN_FPS, n))
}

export function klamHold(hold: unknown): number {
  const n = typeof hold === 'number' && Number.isFinite(hold) ? Math.round(hold) : 1
  return Math.min(MAKS_HOLD, Math.max(1, n))
}

/** Leser tilbake et lagret eller åpnet prosjekt (også eldre format med bare bilder) og gjør det gyldig. */
export function rensProsjekt(d: unknown): Prosjekt {
  if (typeof d !== 'object' || d === null) return nyttProsjekt()
  const p = d as Record<string, unknown>
  const rammer: Ramme[] = []
  for (const r of Array.isArray(p.rammer) ? p.rammer : []) {
    if (rammer.length >= MAKS_RAMMER) break
    if (erBilde(r)) rammer.push(tomRamme(r))
    else if (typeof r === 'object' && r !== null && erBilde((r as Ramme).bilde)) {
      const figurer = Array.isArray((r as Ramme).figurer) ? (r as Ramme).figurer.map(rensFigur).filter((f): f is Strekfigur => !!f).slice(0, MAKS_FIGURER) : []
      rammer.push({ bilde: (r as Ramme).bilde, hold: klamHold((r as Ramme).hold), figurer })
    }
  }
  return {
    versjon: 2,
    rammer: rammer.length ? rammer : [tomRamme()],
    fps: klamFps(p.fps),
    bakgrunn: erBilde(p.bakgrunn, true) ? (p.bakgrunn as string) : '',
    modus: p.modus === 'frem-tilbake' ? 'frem-tilbake' : 'lokke',
  }
}

/** Ny ramme (tom eller en kopi) rett etter `i`. */
export function leggTil<T>(rammer: T[], i: number, ny: T): { rammer: T[]; ny: number } {
  if (rammer.length >= MAKS_RAMMER) return { rammer, ny: i }
  const ut = [...rammer]
  ut.splice(i + 1, 0, ny)
  return { rammer: ut, ny: i + 1 }
}

export function slett<T>(rammer: T[], i: number, tom: T): { rammer: T[]; ny: number } {
  if (rammer.length <= 1) return { rammer: [tom], ny: 0 }
  const ut = rammer.filter((_, k) => k !== i)
  return { rammer: ut, ny: Math.min(i, ut.length - 1) }
}

export function flytt<T>(rammer: T[], i: number, steg: number): { rammer: T[]; ny: number } {
  const til = i + steg
  if (til < 0 || til >= rammer.length) return { rammer, ny: i }
  const ut = [...rammer]
  ;[ut[i], ut[til]] = [ut[til], ut[i]]
  return { rammer: ut, ny: til }
}

/** Snur rekkefølgen på alle rammene (fin for å lage «tilbake»-bevegelse). */
export function snu<T>(rammer: T[]): T[] {
  return [...rammer].reverse()
}

/** Rammene i den rekkefølgen de spilles, uten hold. «Frem og tilbake» gjentar ikke endene. */
export function spilleRekke(antall: number, modus: Modus): number[] {
  const frem = Array.from({ length: antall }, (_, i) => i)
  if (modus !== 'frem-tilbake' || antall < 3) return frem
  return [...frem, ...frem.slice(1, -1).reverse()]
}

/** Avspilling tikk for tikk: hver ramme gjentas så mange tikk som den holdes. */
export function tikkRekke(rammer: Pick<Ramme, 'hold'>[], modus: Modus): number[] {
  return spilleRekke(rammer.length, modus).flatMap((i) => Array(klamHold(rammer[i].hold)).fill(i))
}

/** Til GIF: hver ramme én gang, med visningstid i hundredels sekunder (hold × tikk). */
export function gifRekke(rammer: Pick<Ramme, 'hold'>[], fps: number, modus: Modus): { indeks: number; forsinkelse: number }[] {
  const tikk = 100 / klamFps(fps)
  return spilleRekke(rammer.length, modus).map((i) => ({ indeks: i, forsinkelse: Math.max(2, Math.round(tikk * klamHold(rammer[i].hold))) }))
}

/** Speiler et punkt om den loddrette midtlinjen (symmetri-tegning). */
export function speil(x: number, bredde: number): number {
  return bredde - x
}
