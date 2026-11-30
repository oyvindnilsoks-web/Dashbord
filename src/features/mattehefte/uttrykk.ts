// Regneuttrykk skrevet av elever («(2+3)·4», «4x + 7 = 31», «8x ≤ 120») og av heftet («[3|4]», «25%*80»).
// Eksakt regning med brøk. Ren logikk.
import { brok, dele, fraJson, ganger, likB, minusB, plussB, type Brok } from './tall'

type Tok = { k: 'tall'; v: Brok } | { k: 'x' } | { k: 'op'; v: '+' | '-' | '*' | '/' | '^' } | { k: '(' } | { k: ')' } | { k: '%' }

/** Gjør skrivemåter like: − → -, · × → *, : ÷ → /, komma → punktum, ingen mellomrom. */
export function rensUttrykk(s: string): string {
  return s
    .replace(/[−–—‒﹣－]/g, '-')
    .replace(/[·×⋅∙•]/g, '*')
    .replace(/[:÷]/g, '/')
    .replace(/\*\*/g, '^')
    .replace(/[≤]/g, '<=')
    .replace(/[≥]/g, '>=')
    .replace(/\s+| /g, '')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/X/g, 'x')
}

function tokens(s: string): Tok[] | null {
  const t: Tok[] = []
  let i = 0
  while (i < s.length) {
    const c = s[i]
    let m: RegExpExecArray | null
    if ((m = /^\d+(?:\.\d+)?/.exec(s.slice(i)))) {
      t.push({ k: 'tall', v: fraJson(m[0]) })
      i += m[0].length
    } else if ((m = /^\[([^|\]]+)\|([^\]]+)\]/.exec(s.slice(i)))) {
      const a = fraJson(m[1].replace(/,/g, '.'))
      const b = fraJson(m[2].replace(/,/g, '.'))
      const q = dele(a, b)
      if (!q) return null
      t.push({ k: 'tall', v: q })
      i += m[0].length
    } else if (c === 'x') {
      t.push({ k: 'x' })
      i++
    } else if ('+-*/^'.includes(c)) {
      t.push({ k: 'op', v: c as '+' })
      i++
    } else if (c === '(' || c === ')' || c === '%') {
      t.push({ k: c } as Tok)
      i++
    } else return null
  }
  // Skjult gange: 4x, 2(3+4), (a)(b), x(…), 3 [1|2]
  const ut: Tok[] = []
  for (let j = 0; j < t.length; j++) {
    const a = ut[ut.length - 1]
    const b = t[j]
    if (a) {
      const slutt = a.k === 'tall' || a.k === 'x' || a.k === ')' || a.k === '%'
      const start = b.k === 'tall' || b.k === 'x' || b.k === '('
      if (slutt && start && !(a.k === 'tall' && b.k === 'tall')) ut.push({ k: 'op', v: '*' })
      else if (a.k === 'tall' && b.k === 'tall') return null
    }
    ut.push(b)
  }
  return ut
}

export interface Tolket {
  verdi: Brok | null
  /** Antall regneoperasjoner (også skjult gange). */
  operasjoner: number
  /** Antall parentespar. */
  parenteser: number
  /** Tallene som står i uttrykket, sortert. */
  tall: number[]
  harX: boolean
}

/** Regner ut et uttrykk; `x` settes inn hvis det står en variabel. Null i `verdi` = ugyldig eller deling på 0. */
export function tolk(inn: string, x?: Brok): Tolket {
  const ugyldig: Tolket = { verdi: null, operasjoner: 0, parenteser: 0, tall: [], harX: false }
  const tok = tokens(rensUttrykk(inn))
  if (!tok || !tok.length) return ugyldig
  let p = 0
  let ops = 0
  let par = 0
  const tallListe: number[] = []
  let harX = false
  let feil = false

  const atom = (): Brok | null => {
    const t = tok[p]
    if (!t) return null
    if (t.k === 'tall') {
      p++
      tallListe.push(t.v.t / t.v.n)
      let v = t.v
      while (tok[p]?.k === '%') {
        p++
        ops++
        v = brok(v.t, v.n * 100)
      }
      return v
    }
    if (t.k === 'x') {
      p++
      harX = true
      return x ?? null
    }
    if (t.k === '(') {
      p++
      par++
      const v = uttrykk()
      if (tok[p]?.k !== ')') {
        feil = true
        return null
      }
      p++
      return v
    }
    return null
  }
  const potens = (): Brok | null => {
    const g = atom()
    if (g && tok[p]?.k === 'op' && (tok[p] as { v: string }).v === '^') {
      p++
      const e = atom()
      if (!e || e.n !== 1 || e.t < 0 || e.t > 8) return null
      ops++
      let r = brok(1)
      for (let i = 0; i < e.t; i++) r = ganger(r, g)
      return r
    }
    return g
  }
  const unaer = (): Brok | null => {
    const t = tok[p]
    if (t?.k === 'op' && t.v === '-') {
      p++
      const v = unaer()
      return v ? brok(-v.t, v.n) : null
    }
    return potens()
  }
  const ledd = (): Brok | null => {
    let v = unaer()
    while (v && tok[p]?.k === 'op' && ((tok[p] as { v: string }).v === '*' || (tok[p] as { v: string }).v === '/')) {
      const o = (tok[p] as { v: string }).v
      p++
      ops++
      const h = unaer()
      if (!h) return null
      v = o === '*' ? ganger(v, h) : dele(v, h)
    }
    return v
  }
  const uttrykk = (): Brok | null => {
    let v = ledd()
    while (v && tok[p]?.k === 'op' && ((tok[p] as { v: string }).v === '+' || (tok[p] as { v: string }).v === '-')) {
      const o = (tok[p] as { v: string }).v
      p++
      ops++
      const h = ledd()
      if (!h) return null
      v = o === '+' ? plussB(v, h) : minusB(v, h)
    }
    return v
  }
  const v = uttrykk()
  if (feil || p !== tok.length) return { ...ugyldig, harX: tok.some((t) => t.k === 'x') }
  return { verdi: v, operasjoner: ops, parenteser: par, tall: tallListe.sort((a, b) => a - b), harX }
}

export const regn = (s: string, x?: Brok): Brok | null => tolk(s, x).verdi

/** Enkel variabel: hvis svaret bruker nøyaktig én bokstav (f.eks. n eller a), behandles den som x. */
export function medX(s: string): string {
  const bokstaver = new Set(s.toLowerCase().match(/[a-zæøå]/g) ?? [])
  if (bokstaver.size === 1 && !bokstaver.has('x')) return s.replace(/[a-zæøå]/gi, 'x')
  return s
}

// ---------- Ligninger og ulikheter

export type Sammenligning = '=' | '<' | '>' | '<=' | '>='

/** Deler «4x+7=31» eller «8x ≤ 120» i venstre side, tegn og høyre side. */
export function delVedTegn(inn: string): { v: string; op: Sammenligning; h: string } | null {
  const s = rensUttrykk(inn).replace(/==/g, '=')
  const m = /^(.+?)(<=|>=|=<|=>|<|>|=)(.+)$/.exec(s)
  if (!m) return null
  if (/[<>=]/.test(m[3])) return null
  const op = m[2] === '=<' ? '<=' : m[2] === '=>' ? '>=' : (m[2] as Sammenligning)
  return { v: m[1], op, h: m[3] }
}

export function holder(a: Brok, op: Sammenligning, b: Brok): boolean {
  const d = a.t * b.n - b.t * a.n
  switch (op) {
    case '=':
      return d === 0
    case '<':
      return d < 0
    case '>':
      return d > 0
    case '<=':
      return d <= 0
    case '>=':
      return d >= 0
  }
}

/** Er svaret en ligning med x som blir sann for riktig x, og ikke for nabotall? Må ha minst én regneoperasjon. */
export function rettLigning(svar: string, riktigX: Brok): boolean {
  const d = delVedTegn(medX(svar))
  if (!d || d.op !== '=') return false
  const test = (x: Brok) => {
    const a = tolk(d.v, x)
    const b = tolk(d.h, x)
    return a.verdi && b.verdi ? likB(a.verdi, b.verdi) : null
  }
  const a = tolk(d.v, brok(0))
  const b = tolk(d.h, brok(0))
  if (!(a.harX || b.harX)) return false
  if (a.operasjoner + b.operasjoner < 1) return false
  return test(riktigX) === true && test(plussB(riktigX, brok(1))) === false && test(minusB(riktigX, brok(1))) === false
}

/** Heltall i området der ulikheten er sann. Null hvis ulikheten ikke kan tolkes. */
export function losningerAvUlikhet(svar: string, fra: number, til: number): number[] | null {
  const d = delVedTegn(medX(svar))
  if (!d || d.op === '=') return null
  const a0 = tolk(d.v, brok(0))
  const b0 = tolk(d.h, brok(0))
  if (!(a0.harX || b0.harX)) return null
  const ut: number[] = []
  for (let x = fra; x <= til; x++) {
    const a = tolk(d.v, brok(x))
    const b = tolk(d.h, brok(x))
    if (!a.verdi || !b.verdi) return null
    if (holder(a.verdi, d.op, b.verdi)) ut.push(x)
  }
  return ut
}

export const likeMengder = (a: readonly number[], b: readonly number[]) => a.length === b.length && [...a].sort((x, y) => x - y).every((v, i) => v === [...b].sort((x, y) => x - y)[i])

// ---------- Parenteser og «Nå målet»

/** «Sett inn ett par parenteser»: ett par, samme tall og tegn som uttrykket i boka, og riktig verdi. */
export function rettParentes(svar: string, vanlig: string, mal: string): boolean {
  const s = tolk(svar)
  const p = tolk(vanlig)
  if (!s.verdi || s.parenteser !== 1) return false
  const sRen = rensUttrykk(svar)
  const tegn = (u: string) => u.replace(/[\d.()]/g, '').split('').sort().join('')
  const pRen = rensUttrykk(vanlig)
  if (tegn(sRen) !== tegn(pRen)) return false
  if (s.tall.join() !== p.tall.join()) return false
  return likB(s.verdi, fraJson(mal))
}

/** «Nå målet»: alle fire tall brukt nøyaktig én gang, bare + − · : og parenteser, og riktig verdi. */
export function rettMal(svar: string, tall: readonly number[], mal: number): boolean {
  const ren = rensUttrykk(svar)
  if (/[^\d+\-*/()]/.test(ren)) return false
  const s = tolk(ren)
  if (!s.verdi) return false
  if ([...s.tall].join() !== [...tall].sort((a, b) => a - b).join()) return false
  return likB(s.verdi, brok(mal))
}
