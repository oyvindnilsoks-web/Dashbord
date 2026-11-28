import { stokk, type Rng } from './tilfeldig'

export interface Verb {
  infinitiv: string
  preteritum: string
  perfektum: string
}

export type Form = 'preteritum' | 'perfektum'

export const formNavn: Record<Form, { kort: string; lang: string }> = {
  preteritum: { kort: 'past', lang: 'past tense' },
  perfektum: { kort: 'participle', lang: 'past participle' },
}

export function lesForm(s: string | undefined): Form {
  return s === 'participle' || s === 'perfektum' ? 'perfektum' : 'preteritum'
}

/** Uregelrette engelske verb. Rekkefølgen er alfabetisk. */
export const engelskeVerb: Verb[] = [
  ['be', 'was/were', 'been'], ['become', 'became', 'become'], ['begin', 'began', 'begun'], ['break', 'broke', 'broken'],
  ['bring', 'brought', 'brought'], ['build', 'built', 'built'], ['buy', 'bought', 'bought'], ['catch', 'caught', 'caught'],
  ['choose', 'chose', 'chosen'], ['come', 'came', 'come'], ['do', 'did', 'done'], ['draw', 'drew', 'drawn'],
  ['drink', 'drank', 'drunk'], ['drive', 'drove', 'driven'], ['eat', 'ate', 'eaten'], ['fall', 'fell', 'fallen'],
  ['feel', 'felt', 'felt'], ['find', 'found', 'found'], ['fly', 'flew', 'flown'], ['forget', 'forgot', 'forgotten'],
  ['get', 'got', 'got'], ['give', 'gave', 'given'], ['go', 'went', 'gone'], ['grow', 'grew', 'grown'],
  ['have', 'had', 'had'], ['hear', 'heard', 'heard'], ['hide', 'hid', 'hidden'], ['keep', 'kept', 'kept'],
  ['know', 'knew', 'known'], ['leave', 'left', 'left'], ['lose', 'lost', 'lost'], ['make', 'made', 'made'],
  ['meet', 'met', 'met'], ['pay', 'paid', 'paid'], ['ride', 'rode', 'ridden'], ['ring', 'rang', 'rung'],
  ['run', 'ran', 'run'], ['say', 'said', 'said'], ['see', 'saw', 'seen'], ['sell', 'sold', 'sold'],
  ['send', 'sent', 'sent'], ['sing', 'sang', 'sung'], ['sit', 'sat', 'sat'], ['sleep', 'slept', 'slept'],
  ['speak', 'spoke', 'spoken'], ['swim', 'swam', 'swum'], ['take', 'took', 'taken'], ['teach', 'taught', 'taught'],
  ['tell', 'told', 'told'], ['think', 'thought', 'thought'], ['throw', 'threw', 'thrown'], ['wear', 'wore', 'worn'],
  ['win', 'won', 'won'], ['write', 'wrote', 'written'],
].map(([infinitiv, preteritum, perfektum]) => ({ infinitiv, preteritum, perfektum }))

/**
 * Lager et brett med `storrelse`×`storrelse` ruter. Ruta viser svaret (bøyd form);
 * læreren roper opp infinitiv. Verb med samme svar i valgt form kommer aldri på samme brett,
 * så et opprop alltid treffer maks én rute.
 */
export function lagBrett(verb: Verb[], form: Form, storrelse: number, rng: Rng = Math.random): Verb[] {
  const brukt = new Set<string>()
  const ut: Verb[] = []
  for (const v of stokk(verb, rng)) {
    if (brukt.has(v[form])) continue
    brukt.add(v[form])
    ut.push(v)
    if (ut.length === storrelse * storrelse) break
  }
  return ut
}

/** Alle hele linjer (rader, kolonner, diagonaler) på et brett. */
export function linjer(storrelse: number): number[][] {
  const idx = (r: number, k: number) => r * storrelse + k
  const r = Array.from({ length: storrelse }, (_, i) => i)
  return [
    ...r.map((rad) => r.map((k) => idx(rad, k))),
    ...r.map((k) => r.map((rad) => idx(rad, k))),
    r.map((i) => idx(i, i)),
    r.map((i) => idx(i, storrelse - 1 - i)),
  ]
}

export function antallBingo(markert: boolean[], storrelse: number): number {
  return linjer(storrelse).filter((l) => l.every((i) => markert[i])).length
}

/** Sjekker markerte ruter mot verbene læreren faktisk har ropt opp. */
export function feilMarkert(brett: Verb[], markert: boolean[], oppropt: string[]): Verb[] {
  return brett.filter((v, i) => markert[i] && !oppropt.includes(v.infinitiv))
}
