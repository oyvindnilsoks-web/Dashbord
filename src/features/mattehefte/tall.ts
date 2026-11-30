// Tall og brøker for matteheftet: eksakt regning (brøk) og forståelse av hvordan elever skriver tall.
// Ren logikk uten DOM og nettverk.

export interface Brok {
  /** teller (kan være negativ) */
  t: number
  /** nevner (alltid > 0) */
  n: number
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b))

export function brok(t: number, n = 1): Brok {
  if (n === 0) throw new Error('Nevner kan ikke være 0')
  if (n < 0) {
    t = -t
    n = -n
  }
  const g = gcd(t, n) || 1
  return { t: t / g, n: n / g }
}

export const plussB = (a: Brok, b: Brok) => brok(a.t * b.n + b.t * a.n, a.n * b.n)
export const minusB = (a: Brok, b: Brok) => brok(a.t * b.n - b.t * a.n, a.n * b.n)
export const ganger = (a: Brok, b: Brok) => brok(a.t * b.t, a.n * b.n)
export const dele = (a: Brok, b: Brok): Brok | null => (b.t === 0 ? null : brok(a.t * b.n, a.n * b.t))
export const likB = (a: Brok, b: Brok) => a.t === b.t && a.n === b.n
export const sammenlign = (a: Brok, b: Brok) => a.t * b.n - b.t * a.n
export const tilTallverdi = (a: Brok) => a.t / a.n

/** «17/2», «-3» eller «0.5» fra JSON (feltet `v`) til Brok. */
export function fraJson(s: string | number): Brok {
  const tekst = String(s).trim()
  const m = /^(-?\d+)(?:\/(\d+))?$/.exec(tekst)
  if (m) return brok(Number(m[1]), m[2] ? Number(m[2]) : 1)
  const d = /^(-?)(\d*)\.(\d+)$/.exec(tekst)
  if (d) return brok(Number(`${d[1]}${d[2] || '0'}${d[3]}`), 10 ** d[3].length)
  throw new Error(`Ugyldig tall i JSON: ${tekst}`)
}

export type Form = 'heltall' | 'desimal' | 'brok' | 'blandet'

export interface LestTall {
  verdi: Brok
  /** Enheten som stod etter tallet, f.eks. «kr», «%», «°C» (tom hvis ingen). */
  enhet: string
  form: Form
  prosent: boolean
  /** For brøker: er den forkortet så langt det går? */
  forkortet: boolean
}

const MINUSTEGN = /[−–—‒﹣－]/g
const MELLOMROM = /[     ]/g
const ENHET = /^(?:%|prosent|°\s*[cf]?|[a-zæøåA-ZÆØÅ][a-zæøåA-ZÆØÅ.²³/]*(?: [a-zæøåA-ZÆØÅ.²³/]+)*)$/i

/**
 * Leser et tall slik elever skriver det: «3,5», «3.5», «12 000», «450 kr», «25 %», «3/4», «2 1/2», «−7 °C».
 * Gir null hvis teksten ikke er et tall (med eventuell enhet etter).
 */
export function lesTall(inn: string): LestTall | null {
  let s = inn.replace(MELLOMROM, ' ').replace(MINUSTEGN, '-').trim()
  if (!s) return null
  let negativ = false
  if (s[0] === '-' || s[0] === '+') {
    negativ = s[0] === '-'
    s = s.slice(1).trim()
  }
  let verdi: Brok
  let form: Form
  let forkortet = true
  let rest: string
  let m: RegExpExecArray | null
  if ((m = /^(\d+) (\d+)\s*\/\s*(\d+)(.*)$/.exec(s))) {
    const [h, t, n] = [Number(m[1]), Number(m[2]), Number(m[3])]
    if (n === 0) return null
    verdi = brok(h * n + t, n)
    form = 'blandet'
    forkortet = gcd(t, n) === 1 && t < n
    rest = m[4]
  } else if ((m = /^(\d+)\s*\/\s*(\d+)(.*)$/.exec(s))) {
    const [t, n] = [Number(m[1]), Number(m[2])]
    if (n === 0) return null
    verdi = brok(t, n)
    form = 'brok'
    forkortet = gcd(t, n) === 1
    rest = m[3]
  } else if ((m = /^(\d{1,3}(?: \d{3})+|\d+)(?:[.,](\d+))?(.*)$/.exec(s))) {
    const hel = m[1].replace(/ /g, '')
    const des = m[2] ?? ''
    verdi = brok(Number(hel + des), 10 ** des.length)
    form = des ? 'desimal' : 'heltall'
    rest = m[3]
  } else if ((m = /^[.,](\d+)(.*)$/.exec(s))) {
    verdi = brok(Number(m[1]), 10 ** m[1].length)
    form = 'desimal'
    rest = m[2]
  } else return null
  rest = rest.trim().replace(/\.$/, '').trim()
  if (rest && !ENHET.test(rest)) return null
  if (negativ) verdi = brok(-verdi.t, verdi.n)
  const prosent = rest === '%' || rest.toLowerCase() === 'prosent'
  return { verdi, enhet: prosent ? '%' : rest, form, prosent, forkortet }
}

// ---------- Visning

const NB = ' '

/** Brøk til norsk skrivemåte: desimalkomma, minustegn og tusenskille (som i papirheftet). */
export function visTall(b: Brok): string {
  const neg = b.t < 0
  const t = Math.abs(b.t)
  let s: string
  if (b.n === 1) {
    s = String(t)
    if (s.length > 4) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, NB)
  } else {
    let n = b.n
    while (n % 2 === 0) n /= 2
    while (n % 5 === 0) n /= 5
    if (n !== 1) return `${neg ? '−' : ''}${t}/${b.n}`
    let k = 0
    while ((t * 10 ** k) % b.n !== 0) k++
    s = (t / b.n).toFixed(k).replace('.', ',')
  }
  return (neg ? '−' : '') + s
}

// ---------- Retting

export type Hint = 'forkort' | 'brok' | 'desimal' | 'prosent' | 'enhet'

export interface TallRetting {
  riktig: boolean
  hint?: Hint
}

const KJENTE_ENHETER = new Set(['kr', 'km', 'm', 'cm', 'mm', 'kg', 'g', 'l', 'dl', 'cl', 'ml', 'min', 'sek', 's', 't', 'timer', 'dager', 'uker', 'år', 'gb', 'mb'])
const kanon = (e: string) => e.toLowerCase().replace(/[.\s]/g, '')

export interface TallValg {
  /** Tabellceller: svaret må være i samme form (brøk, desimaltall eller prosent) som fasiten. */
  strengForm?: boolean
}

/** Retter ett tallsvar mot fasiten slik den står i heftet (f.eks. «450 kr», «3/5», «25 %», «−7»). */
export function rettTall(svar: string, fasit: string, valg: TallValg = {}): TallRetting {
  const f = lesTall(fasit.replace(/^\s*[a-zA-Z]\s*=\s*/, ''))
  if (!f) throw new Error(`Fasiten er ikke et tall: ${fasit}`)
  const s = lesTall(svar.replace(/^\s*[a-zA-Z]\s*=\s*/, ''))
  if (!s) return { riktig: false }
  if (s.form === 'brok' || s.form === 'blandet') {
    if (!s.forkortet && s.verdi.n !== 1) return { riktig: false, hint: 'forkort' }
  }
  if (!likB(s.verdi, f.verdi)) return { riktig: false }
  if (f.prosent !== s.prosent && !(f.prosent && !s.enhet)) return { riktig: false, hint: f.prosent ? 'prosent' : 'enhet' }
  if (s.enhet && f.enhet && !s.prosent) {
    const a = kanon(s.enhet)
    const b = kanon(f.enhet)
    if (a !== b && KJENTE_ENHETER.has(a) && KJENTE_ENHETER.has(b)) return { riktig: false, hint: 'enhet' }
  }
  if (valg.strengForm && !f.prosent && f.verdi.n !== 1) {
    const fBrok = f.form === 'brok' || f.form === 'blandet'
    const sBrok = s.form === 'brok' || s.form === 'blandet'
    if (fBrok && !sBrok) return { riktig: false, hint: 'brok' }
    if (!fBrok && sBrok) return { riktig: false, hint: 'desimal' }
  }
  return { riktig: true }
}

export const hintTekst: Record<Hint, string> = {
  forkort: 'Forkort brøken så langt det går.',
  brok: 'Skriv svaret som brøk.',
  desimal: 'Skriv svaret som desimaltall.',
  prosent: 'Skriv svaret som prosent.',
  enhet: 'Sjekk enheten.',
}
