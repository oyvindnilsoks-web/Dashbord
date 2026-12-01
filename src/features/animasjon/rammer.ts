// Ren logikk for rammelisten i animasjonsstudioet. En ramme er et PNG-bilde (data-URL)
// med gjennomsiktig bakgrunn; tom streng betyr tom ramme.

export const MAKS_RAMMER = 60
export const MIN_FPS = 1
export const MAKS_FPS = 12

export interface Prosjekt {
  rammer: string[]
  fps: number
}

export function nyttProsjekt(): Prosjekt {
  return { rammer: [''], fps: 6 }
}

/** Leser tilbake et lagret prosjekt og gjør det gyldig. */
export function rensProsjekt(d: unknown): Prosjekt {
  if (typeof d !== 'object' || d === null) return nyttProsjekt()
  const p = d as Partial<Prosjekt>
  const rammer = Array.isArray(p.rammer)
    ? p.rammer.filter((r): r is string => typeof r === 'string' && (r === '' || r.startsWith('data:image/png;base64,'))).slice(0, MAKS_RAMMER)
    : []
  return { rammer: rammer.length ? rammer : [''], fps: klamFps(p.fps) }
}

export function klamFps(fps: unknown): number {
  const n = typeof fps === 'number' && Number.isFinite(fps) ? Math.round(fps) : 6
  return Math.min(MAKS_FPS, Math.max(MIN_FPS, n))
}

/** Ny tom ramme (eller en kopi) rett etter `i`. Returnerer listen og den nye plassen. */
export function leggTil(rammer: string[], i: number, innhold = ''): { rammer: string[]; ny: number } {
  if (rammer.length >= MAKS_RAMMER) return { rammer, ny: i }
  const ut = [...rammer]
  ut.splice(i + 1, 0, innhold)
  return { rammer: ut, ny: i + 1 }
}

export function slett(rammer: string[], i: number): { rammer: string[]; ny: number } {
  if (rammer.length <= 1) return { rammer: [''], ny: 0 }
  const ut = rammer.filter((_, k) => k !== i)
  return { rammer: ut, ny: Math.min(i, ut.length - 1) }
}

export function flytt(rammer: string[], i: number, steg: number): { rammer: string[]; ny: number } {
  const til = i + steg
  if (til < 0 || til >= rammer.length) return { rammer, ny: i }
  const ut = [...rammer]
  ;[ut[i], ut[til]] = [ut[til], ut[i]]
  return { rammer: ut, ny: til }
}

/** Hvor lenge hver ramme vises, i hundredels sekunder (GIF-enheten). */
export function forsinkelseCs(fps: number): number {
  return Math.round(100 / klamFps(fps))
}
