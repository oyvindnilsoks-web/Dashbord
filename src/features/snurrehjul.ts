// Speaking Wheel (aktivitetshjul): ren logikk for spørsmålslista og hvor hjulet skal stoppe.
// Hjulet tegnes med segment 0 rett under pilen (kl. 12) og resten med klokka.
import { trekk, type Rng } from './tilfeldig'

export const STANDARD_SPORSMAL: readonly string[] = [
  'Tell us about your favourite food.',
  'What did you do last weekend?',
  'Describe your dream holiday.',
  'What is your favourite animal? Why?',
  'Name five things in the classroom.',
  'What do you want to be when you grow up?',
  'Describe the weather today.',
  'Tell us about a film or game you like.',
  'What is your favourite Christmas tradition?',
  'Count from 20 to 30 as fast as you can!',
  'Say three words that rhyme with «cat».',
  'If you had a superpower, what would it be?',
]

export const MAKS_SPORSMAL = 24
export const MIN_SPORSMAL = 2

/** Ett spørsmål per linje. Fjerner punkttegn foran, tomme linjer og dubletter. */
export function parseSporsmal(tekst: string): string[] {
  const ut: string[] = []
  const sett = new Set<string>()
  for (const linje of tekst.split(/\r?\n/)) {
    const s = linje.replace(/^\s*(?:[*•\-–]|\d+[.)])\s*/, '').replace(/\s+/g, ' ').trim()
    if (!s || sett.has(s.toLowerCase())) continue
    sett.add(s.toLowerCase())
    ut.push(s)
    if (ut.length >= MAKS_SPORSMAL) break
  }
  return ut
}

/** Leser lagret liste; faller tilbake til standardlista hvis den er ugyldig eller for kort. */
export function lesSporsmal(data: unknown, standard: readonly string[] = STANDARD_SPORSMAL): string[] {
  if (!Array.isArray(data)) return [...standard]
  const liste = parseSporsmal(data.filter((x): x is string => typeof x === 'string').join('\n'))
  return liste.length >= MIN_SPORSMAL ? liste : [...standard]
}

/** Standardlista for «Would You Rather»-hjulet. */
export const STANDARD_WOULD_YOU_RATHER: readonly string[] = [
  'Would you rather be able to fly or be invisible?',
  'Would you rather live in a castle or on a spaceship?',
  'Would you rather have a pet dragon or a pet unicorn?',
  'Would you rather eat only pizza or only ice cream for a week?',
  'Would you rather be the teacher or the headteacher for a day?',
  'Would you rather live where it is always summer or always winter?',
  'Would you rather talk to animals or speak every language?',
  'Would you rather go to the beach or to the mountains?',
  'Would you rather be a famous footballer or a famous singer?',
  'Would you rather have no homework or no tests?',
  'Would you rather travel to the past or to the future?',
  'Would you rather read the book or watch the film?',
]

const WYR = /^\s*would you rather\s*/i

/**
 * Deler et «Would you rather …»-spørsmål i de to valgene. Godtar både hele spørsmålet og
 * bare «fly or be invisible». Deler på siste « or »; uten « or » finnes ingen valg.
 */
export function delValg(s: string): [string, string] | null {
  const kjerne = s.replace(WYR, '').replace(/[?.!\s]+$/, '')
  const i = kjerne.toLowerCase().lastIndexOf(' or ')
  if (i <= 0) return null
  const a = kjerne.slice(0, i).replace(/,\s*$/, '').trim()
  const b = kjerne.slice(i + 4).trim()
  return a && b ? [a, b] : null
}

/** Teksten på hjulet: «Would you rather» tar plass uten å si noe, så den fjernes. */
export function hjulTekst(s: string): string {
  const uten = s.replace(WYR, '').replace(/\?\s*$/, '')
  return uten ? uten.charAt(0).toUpperCase() + uten.slice(1) : s
}

/** Velger neste segment. Alle spørsmål kommer én gang før noen kommer igjen. */
export function velgSegment(antall: number, brukt: readonly number[], rng: Rng = Math.random): { indeks: number; brukt: number[] } {
  const alle = Array.from({ length: antall }, (_, i) => i)
  const { valgt, trukket } = trekk(alle, brukt.filter((i) => i < antall), rng)
  return { indeks: valgt ?? 0, brukt: trukket }
}

/**
 * Rotasjonen (grader, med klokka) hjulet skal animeres til for å stoppe på `indeks`.
 * Går alltid fremover fra `naa`, minst `runder` hele runder, og lander et tilfeldig sted
 * inne i segmentet (ikke på kanten), så det ser naturlig ut.
 */
export function rotasjonTil(naa: number, indeks: number, antall: number, runder = 5, rng: Rng = Math.random): number {
  const seg = 360 / antall
  const slingring = (rng() - 0.5) * seg * 0.7
  const maal = mod(-(indeks * seg + seg / 2 + slingring), 360)
  return naa + runder * 360 + mod(maal - mod(naa, 360), 360)
}

/** Hvilket segment pilen (kl. 12) peker på når hjulet er rotert `rotasjon` grader. */
export function segmentVed(rotasjon: number, antall: number): number {
  const seg = 360 / antall
  return Math.floor(mod(-rotasjon, 360) / seg) % antall
}

/** Kort tekst til selve hjulet; hele spørsmålet vises stort under. */
export function kortTekst(s: string, maks = 26): string {
  return s.length <= maks ? s : s.slice(0, maks - 1).trimEnd() + '…'
}

function mod(a: number, b: number): number {
  return ((a % b) + b) % b
}
