// Fargene i matteheftet (petrol, korall og sennep fra PALETT.md i generatoren) og kontrollen av kontrast.
// Tavla er mørk. Derfor har hver farge en fyllfarge (fra papirheftet) og en lysere tekstfarge for mørk bakgrunn.
import type { Tone } from './typer'

export const PAL = {
  petrol: '#0B5563',
  petrol_l: '#E0EEF0',
  korall: '#C8431F',
  korall_t: '#A83316',
  korall_l: '#FCE8E1',
  sennep: '#F2B134',
  sennep_t: '#7A5200',
  sennep_l: '#FFF3D6',
  blekk: '#12303A',
  dempet: '#41606A',
  linje: '#8FA9B0',
} as const

/** Flaten kortene i matteheftet ligger på (heldekkende, så kontrasten ikke avhenger av bakgrunnen bak). */
export const KORT_BAKGRUNN = '#0e1f26'
/** «Papir»: lyse flater med heftets egne farger (brett, diagrammer). */
export const PAPIR = '#ffffff'

export interface Toneskjema {
  /** Heftets farge (bånd, merker, søyler). */
  fyll: string
  /** Tekst oppå fyllfargen. */
  paaFyll: string
  /** Tekstfarge mot mørk bakgrunn (samme fargetone, lysere). */
  tekst: string
  /** Lys bakgrunn fra heftet (brukes på papirflater). */
  lys: string
  /** Tekstfarge på papirflaten. */
  paaLys: string
}

export const TONER: Record<Tone, Toneskjema> = {
  petrol: { fyll: PAL.petrol, paaFyll: '#ffffff', tekst: '#6CC7D6', lys: PAL.petrol_l, paaLys: PAL.blekk },
  korall: { fyll: PAL.korall, paaFyll: '#ffffff', tekst: '#FF9A7A', lys: PAL.korall_l, paaLys: PAL.korall_t },
  sennep: { fyll: PAL.sennep, paaFyll: PAL.blekk, tekst: PAL.sennep, lys: PAL.sennep_l, paaLys: PAL.sennep_t },
  blekk: { fyll: PAL.blekk, paaFyll: '#ffffff', tekst: '#B6C6CC', lys: PAL.petrol_l, paaLys: PAL.blekk },
}

// ---------- Kontrast (WCAG)

function lysstyrke(hex: string): number {
  const h = hex.replace('#', '')
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function kontrast(a: string, b: string): number {
  const [hoy, lav] = [lysstyrke(a), lysstyrke(b)].sort((x, y) => y - x)
  return (hoy + 0.05) / (lav + 0.05)
}
