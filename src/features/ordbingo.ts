import { stokk, type Rng } from './tilfeldig'

// Ordbingo: læreren roper opp «spørsmålet», elevene finner «svaret» på brettet sitt.
// Et par kan være verb → bøyning, norsk → engelsk, 3 × 4 → 12, eller samme ord på begge sider.

export interface Ordpar {
  sporsmal: string
  svar: string
}

export interface Ordliste {
  id: string
  navn: string
  par: Ordpar[]
  /** Innebygde lister kan ikke redigeres eller slettes. */
  innebygd?: boolean
}

const verb: [string, string, string][] = [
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
]

const gangestykker: Ordpar[] = []
for (let a = 2; a <= 9; a++) for (let b = a; b <= 9; b++) gangestykker.push({ sporsmal: `${a} · ${b}`, svar: String(a * b) })

export const innebygdeLister: Ordliste[] = [
  { id: 'verb-past', navn: 'Engelske verb: past tense', innebygd: true, par: verb.map(([i, p]) => ({ sporsmal: `to ${i}`, svar: p })) },
  { id: 'verb-participle', navn: 'Engelske verb: past participle', innebygd: true, par: verb.map(([i, , pp]) => ({ sporsmal: `to ${i}`, svar: pp })) },
  { id: 'gangetabellen', navn: 'Gangetabellen (2–9)', innebygd: true, par: gangestykker },
]

const skilletegn = [/\t/, /\s*=\s*/, /\s*;\s*/, /\s*(?:->|→)\s*/]

/**
 * Leser en liste fra fritekst, ett par per linje: «spørsmål = svar» (også tab, semikolon eller →).
 * En linje med bare ett ord blir samme ord på begge sider (lytte- og stavebingo).
 */
export function parseOrdliste(tekst: string): Ordpar[] {
  const ut: Ordpar[] = []
  for (const linje of tekst.split('\n')) {
    const ren = linje.trim()
    if (!ren) continue
    let par: Ordpar = { sporsmal: ren, svar: ren }
    for (const s of skilletegn) {
      const m = ren.split(s)
      if (m.length >= 2 && m[0].trim() && m.slice(1).join(' ').trim()) {
        par = { sporsmal: m[0].trim(), svar: m.slice(1).join(' ').trim() }
        break
      }
    }
    ut.push(par)
  }
  return ut
}

export function listeTilTekst(par: Ordpar[]): string {
  return par.map((p) => (p.sporsmal === p.svar ? p.svar : `${p.sporsmal} = ${p.svar}`)).join('\n')
}

/** Ulike svar i lista (brettene kan bare ha hvert svar én gang). */
export function unikeSvar(par: Ordpar[]): string[] {
  return [...new Set(par.map((p) => p.svar))]
}

/** Brettstørrelsene lista har nok ulike svar til. */
export function muligeStorrelser(par: Ordpar[]): number[] {
  const n = unikeSvar(par).length
  return [3, 4, 5].filter((s) => s * s <= n)
}

/** Lager et brett med `storrelse`×`storrelse` ulike svar, stokket. */
export function lagBrett(svar: string[], storrelse: number, rng: Rng = Math.random): string[] {
  return stokk([...new Set(svar)], rng).slice(0, storrelse * storrelse)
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

/** Svar som er markert uten at noe spørsmål med det svaret er ropt opp. */
export function feilMarkert(brett: string[], markert: boolean[], oppropt: Ordpar[]): string[] {
  const ok = new Set(oppropt.map((p) => p.svar))
  return brett.filter((s, i) => markert[i] && !ok.has(s))
}

// ---- Elevbrett-adresse: hele svarlista ligger i lenken, så elevene trenger ingen innlogging eller server.

const SKILLE = '\n'

export function lagElevSti(navn: string, storrelse: number, svar: string[]): string {
  const liste = encodeURIComponent(unikeSvar(svar.map((s) => ({ sporsmal: s, svar: s }))).join(SKILLE))
  return `ordbingo/elev/${storrelse}/${encodeURIComponent(navn)}/${liste}`
}

export interface ElevOppsett {
  storrelse: number
  navn: string
  svar: string[]
}

/** Leser delene etter «ordbingo/elev/». Returnerer null hvis lenken er ødelagt. */
export function lesElevSti(deler: string[]): ElevOppsett | null {
  const [str, navn, liste] = deler
  const storrelse = Number(str)
  if (![3, 4, 5].includes(storrelse) || liste === undefined) return null
  const svar = [...new Set(liste.split(SKILLE).map((s) => s.trim()).filter(Boolean))]
  if (svar.length < storrelse * storrelse) return null
  return { storrelse, navn: navn ?? 'Ordbingo', svar }
}

/** Godtar bare gyldige egne lister fra lagring. */
export function lesOrdlister(data: unknown): Ordliste[] {
  if (!Array.isArray(data)) return []
  return data
    .filter(
      (l): l is Ordliste =>
        typeof l?.id === 'string' &&
        typeof l?.navn === 'string' &&
        Array.isArray(l?.par) &&
        l.par.every((p: Ordpar) => typeof p?.sporsmal === 'string' && typeof p?.svar === 'string'),
    )
    .map((l) => ({ id: l.id, navn: l.navn, par: l.par }))
}

/** Maks bytekapasitet for QR versjon 40 med feilretting L. */
export function kanVisesSomQr(elevUrl: string): boolean {
  return new TextEncoder().encode(elevUrl).length <= 2953
}
