// «Lytt til oppgaven»: gjør oppgavetekst om til noe nettleserens talesyntese leser pent på norsk.
// Ren logikk. Selve talen (speechSynthesis) ligger i komponenten, og det går ingen data ut av nettleseren.
import { htmlTilTekst, vis } from './notasjon'
import type { Oppgave } from './retting'

/** HTML fra heftet til tekst som leses høyt: «−7» blir «minus 7», «3 · 4» blir «3 ganger 4». */
export function tilTale(html: string): string {
  return htmlTilTekst(html)
    .replace(/−/g, ' minus ')
    .replace(/·/g, ' ganger ')
    .replace(/(?<=\d)\s*:\s*(?=\d|\()/g, ' delt på ')
    .replace(/\s\+\s/g, ' pluss ')
    .replace(/≤/g, ' mindre enn eller lik ')
    .replace(/≥/g, ' større enn eller lik ')
    .replace(/(^|[\s(])<(?=[\s,.)]|$)/g, '$1mindre enn')
    .replace(/(^|[\s(])>(?=[\s,.)]|$)/g, '$1større enn')
    .replace(/\s=\s/g, ' er lik ')
    .replace(/(\d)\s*%/g, '$1 prosent')
    .replace(/\bkr\b/g, 'kroner')
    .replace(/°C/g, ' grader celsius')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,?!])/g, '$1')
    .trim()
}

/** Teksten som leses opp for en oppgave: instruksjonen og spørsmålene (ikke svarfeltene). */
export function lytteTekst(o: Oppgave): string {
  const deler: string[] = []
  if (o.instr) deler.push(o.instr)
  const items = 'items' in o ? (o.items as unknown as Record<string, unknown>[]) : []
  items.forEach((it, i) => {
    const tekst = typeof it.q === 'string' ? it.q : o.type === 'calc' && typeof it.e === 'string' ? `${vis(it.e)} er` : ''
    if (tekst) deler.push(`${'ABCDEFGHIJKL'[i]}. ${tekst}`)
  })
  return deler.map((d) => tilTale(d)).map((d) => (/[.?!]$/.test(d) ? d : `${d}.`)).join(' ')
}

/** Knappen vises der teksten er lang nok til at opplesing hjelper. */
export function harLangTekst(o: Oppgave): boolean {
  if (['word', 'eqword', 'ineqword', 'riddle'].includes(o.type)) return true
  return lytteTekst(o).length > 140
}

/** Deler teksten i setninger, så lange tekster ikke avbrytes av nettleseren. */
export function delISetninger(tekst: string, maks = 180): string[] {
  const ut: string[] = []
  for (const s of tekst.split(/(?<=[.?!])\s+/)) {
    if (s.length <= maks) ut.push(s)
    else {
      let rest = s
      while (rest.length > maks) {
        const k = rest.lastIndexOf(' ', maks)
        ut.push(rest.slice(0, k > 0 ? k : maks))
        rest = rest.slice(k > 0 ? k + 1 : maks)
      }
      ut.push(rest)
    }
  }
  return ut.filter(Boolean)
}

export interface Stemme {
  lang: string
  name: string
  localService?: boolean
}

/** Velger beste norske stemme: nb-NO først, så no/nn, ellers ingen (nettleseren bruker da standardstemmen med lang = nb-NO). */
export function velgStemme<T extends Stemme>(stemmer: readonly T[]): T | null {
  const norsk = (s: T) => /^(nb|no|nn)([-_]|$)/i.test(s.lang)
  const rang = (s: T) => (/^nb/i.test(s.lang) ? 0 : /^no/i.test(s.lang) ? 1 : 2) * 2 + (s.localService ? 0 : 1)
  return [...stemmer].filter(norsk).sort((a, b) => rang(a) - rang(b))[0] ?? null
}
