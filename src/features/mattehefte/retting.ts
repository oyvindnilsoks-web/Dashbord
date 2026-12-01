// Retting og fasit for alle lukkede oppgaver i matteheftet. Ren logikk uten DOM.
// Svarene eleven skriver ligger i localStorage-tilstanden (se ../aktivitetshefte/tilstand.ts), formen avhenger av oppgavetypen:
//  - tekstlister (calc, word, equation, riddle, stat, program, table, eqword, ineq, ineqword, parens, target, numline, order, match, brett)
//  - tall- og valglister (mc, tf, compare)
import { somTallliste, somTekstliste, somValgliste, type Svarverdi } from '../aktivitetshefte/tilstand'
import { brokerIHtml, htmlTilTekst, vis } from './notasjon'
import { gaateFasitHtml, regnestykkeTekst, rettFyrstikk, rettKode } from './gaater'
import { lagBrett, rettFelter, erBrett } from './rutenett'
import { arithFasit, multableFelt } from './hjernetrim'
import { fasitVei, lesVei, rettVei, sirkelVei } from './labyrint'
import { antallCeller, fasitFarge, fasitStykker, rettFargeCelle, rettLinjer, rettPrikker, skrivStykker } from './tegning'
import { fraJson, rettTall, sammenlign, visTall } from './tall'
import { likeMengder, regn, rettLigning, rettParentes } from './uttrykk'
import type { Oppg } from './typer'

export type Oppgave = Exclude<Oppg, { type: 'info' }>

export const BOKSTAVER = 'ABCDEFGHIJKL'
export const ORDEN = ['<', '=', '>'] as const

/** Er oppgaven lukket (kan rettes av appen)? Åpne oppgaver krysses av som «Gjort». */
const RETTES = new Set(['calc', 'word', 'tf', 'mc', 'equation', 'eqword', 'ineq', 'numline_read', 'numline_mark', 'compare', 'order', 'parens', 'matchsticks', 'code', 'arith', 'multable', 'maze_sq', 'maze_math', 'dots', 'mirror', 'gridcopy', 'colorcode', 'finddiff', 'shapecount', 'oddone'])

/** Oppgaver der fasiten er en tegning (vises i oppgaven med «Vis fasit» og i lærervisningen), ikke bare tekst. Sirkellabyrinten er «Gjør på papir» med fasit. */
const VISUELLE = new Set(['multable', 'maze_sq', 'maze_math', 'maze_circle', 'dots', 'mirror', 'gridcopy', 'colorcode', 'finddiff'])
export const harTegnetFasit = (o: Oppgave) => VISUELLE.has(o.type)

export function erLukket(o: Oppgave): boolean {
  // Nye gåtetyper uten bygger eller retting vises som «Gjør på papir» og krysses av som «Gjort».
  if (!RETTES.has(o.type) && !erBrett(o)) return false
  return o.type !== 'open'
}

/** «5, 6, 7» eller «5 6 7» til tall. Null hvis noe ikke er et helt tall. */
export function lesHeltallsliste(s: string): number[] | null {
  const t = s.replace(/[−–]/g, '-').trim().toLowerCase()
  if (!t || t === 'ingen') return t === 'ingen' ? [] : null
  const deler = t.split(/[\s,;og]+/).filter(Boolean)
  const tall = deler.map((d) => (/^-?\d+$/.test(d) ? Number(d) : NaN))
  return tall.some(Number.isNaN) ? null : tall
}

/** Sirkel og pil på tallinja: «grense|fylt|hoyre». */
export const lagLinjesvar = (grense: number, fylt: boolean, hoyre: boolean) => `${grense}|${fylt ? 'fylt' : 'apen'}|${hoyre ? 'hoyre' : 'venstre'}`

// ---------- Antall delsvar

export function antallFelter(o: Oppgave): number {
  switch (o.type) {
    case 'calc':
    case 'word':
    case 'tf':
    case 'mc':
    case 'equation':
    case 'numline_read':
    case 'numline_mark':
    case 'compare':
    case 'order':
    case 'parens':
    case 'ineq':
      return o.items.length
    case 'eqword':
      return o.items.length * 2
    case 'matchsticks':
      return o.items.length
    case 'code':
    case 'maze_sq':
    case 'maze_math':
    case 'dots':
    case 'mirror':
    case 'gridcopy':
      return 1
    case 'arith':
      return arithFasit(o).length
    case 'multable':
      return multableFelt(o).length
    case 'colorcode':
      return antallCeller(o)
    case 'finddiff':
      return o.diffs.length
    case 'shapecount':
    case 'oddone':
      return o.items.length
    default:
      return erBrett(o) ? lagBrett(o).antallFelt : 0
  }
}

// ---------- Retting

/** Retter svaret. Lengden = `antallFelter(o)`. */
export function rett(o: Oppgave, sv: Svarverdi | undefined): boolean[] {
  switch (o.type) {
    case 'calc':
    case 'word': {
      const s = somTekstliste(sv, o.items.length)
      return o.items.map((it, i) => rettTall(s[i], it.a).riktig)
    }
    case 'equation':
    case 'numline_read': {
      const s = somTekstliste(sv, o.items.length)
      return o.items.map((it, i) => rettTall(s[i], it.a).riktig)
    }
    case 'matchsticks': {
      const s = somTekstliste(sv, o.items.length)
      return o.items.map((it, i) => rettFyrstikk(s[i], it.a))
    }
    case 'arith': {
      const f = arithFasit(o)
      const s = somTekstliste(sv, f.length)
      return f.map((a, i) => rettTall(s[i], a).riktig)
    }
    case 'multable': {
      const f = multableFelt(o)
      const s = somTekstliste(sv, f.length)
      return f.map((x, i) => rettTall(s[i], String(x.fasit)).riktig)
    }
    case 'maze_sq':
    case 'maze_math':
      return [rettVei(o, lesVei(somTekstliste(sv, 1)[0]))]
    case 'dots':
      return [rettPrikker(o, somTekstliste(sv, 1)[0])]
    case 'mirror':
    case 'gridcopy':
      return [rettLinjer(o, somTekstliste(sv, 1)[0]).riktig]
    case 'colorcode': {
      const s = somTekstliste(sv, antallCeller(o))
      const kol = o.pic[0].length
      return s.map((v, i) => rettFargeCelle(o, Math.floor(i / kol), i % kol, v))
    }
    case 'finddiff':
      return somTekstliste(sv, o.diffs.length).map((v) => v === '1')
    case 'shapecount':
    case 'oddone': {
      const s = somTekstliste(sv, o.items.length)
      return o.items.map((it, i) => rettTall(s[i], String('ans' in it ? it.ans : it.a)).riktig)
    }
    case 'code':
      return [rettKode(somTekstliste(sv, 1)[0], o.a)]
    case 'mc': {
      const s = somTallliste(sv, o.items.length)
      return o.items.map((it, i) => s[i] === it.k)
    }
    case 'tf':
    case 'compare': {
      const s = somValgliste(sv, o.items.length)
      return o.items.map((it, i) => s[i] === it.a)
    }
    case 'order': {
      const s = somTekstliste(sv, o.items.length)
      return o.items.map((it, i) => {
        const idx = s[i] ? s[i].split(',').map(Number) : []
        if (idx.length !== it.es.length || new Set(idx).size !== idx.length || idx.some((x) => !(x >= 0 && x < it.es.length))) return false
        const verdier = it.es.map((e) => regn(e))
        if (verdier.some((x) => !x)) return false
        const v = idx.map((x) => verdier[x]!)
        return v.every((x, k) => k === 0 || (o.dirn === 'asc' ? sammenlign(v[k - 1], x) <= 0 : sammenlign(v[k - 1], x) >= 0))
      })
    }
    case 'parens': {
      const s = somTekstliste(sv, o.items.length)
      return o.items.map((it, i) => rettParentes(s[i], it.plain, it.target))
    }
    case 'eqword': {
      const s = somTekstliste(sv, o.items.length * 2)
      return o.items.flatMap((it, i) => [rettLigning(s[2 * i], fraJson(it.v)), rettTall(s[2 * i + 1], it.a).riktig])
    }
    case 'ineq': {
      const s = somTekstliste(sv, o.items.length)
      return o.items.map((it, i) => {
        if (o.mode === 'list') {
          const l = lesHeltallsliste(s[i])
          return !!l && likeMengder(l, it.sol)
        }
        return s[i] === lagLinjesvar(Number(fraJson(it.b).t / fraJson(it.b).n), it.incl, it.right)
      })
    }
    case 'numline_mark': {
      const s = somTekstliste(sv, o.items.length)
      return o.items.map((it, i) => s[i] !== '' && s[i] === String(Number(fraJson(it.v).t / fraJson(it.v).n)))
    }
    default: {
      if (erBrett(o)) {
        const b = lagBrett(o)
        const s = somTekstliste(sv, b.rader.flat().length)
        return rettFelter(b, s)
      }
      return []
    }
  }
}

/** Et svar som er riktig for hele oppgaven, i den formen som lagres. Brukes av testene og av «fyll inn fasit». */
export function fasitSvar(o: Oppgave): Svarverdi {
  switch (o.type) {
    case 'calc':
    case 'word':
    case 'equation':
    case 'numline_read':
      return o.items.map((it) => it.a)
    case 'matchsticks':
      return o.items.map((it) => regnestykkeTekst(it.a))
    case 'code':
      return [String(o.a)]
    case 'arith':
      return arithFasit(o)
    case 'multable':
      return multableFelt(o).map((x) => String(x.fasit))
    case 'maze_sq':
    case 'maze_math':
      return [fasitVei(o)]
    case 'dots':
      return [String(o.vals.length)]
    case 'mirror':
    case 'gridcopy':
      return [skrivStykker(fasitStykker(o))]
    case 'colorcode':
      return o.pic.flatMap((rad, r) => [...rad].map((_, c) => fasitFarge(o, r, c)))
    case 'finddiff':
      return o.diffs.map(() => '1')
    case 'shapecount':
    case 'oddone':
      return o.items.map((it) => String('ans' in it ? it.ans : it.a))
    case 'mc':
      return o.items.map((it) => it.k)
    case 'tf':
    case 'compare':
      return o.items.map((it) => it.a)
    case 'order':
      return o.items.map((it) => it.a.map((x) => it.es.indexOf(x)).join(','))
    case 'parens':
      return o.items.map((it) => it.e)
    case 'eqword':
      return o.items.flatMap((it) => [`${it.lhs} = ${it.rhs}`, it.a])
    case 'ineq':
      return o.items.map((it) => (o.mode === 'list' ? it.sol.join(', ') : lagLinjesvar(Number(fraJson(it.b).t / fraJson(it.b).n), it.incl, it.right)))
    case 'numline_mark':
      return o.items.map((it) => String(Number(fraJson(it.v).t / fraJson(it.v).n)))
    default:
      return erBrett(o) ? lagBrett(o).rader.flat().map((c) => (c.svart || c.gitt ? '' : c.sol!)) : ''
  }
}

// ---------- Fasit til visning

const L = (i: number) => BOKSTAVER[i]
const medBrok = (s: string) => brokerIHtml(s)

/** Fasiten som HTML, som på fasitsidene i papirheftet. Tom tekst = ingenting å vise (eget data). */
export function fasitHtml(o: Oppgave): string {
  switch (o.type) {
    case 'calc':
      return o.items.map((x, i) => `<b>${L(i)})</b> ${medBrok(x.a)}`).join(' &nbsp;·&nbsp; ')
    case 'word':
      return o.items.map((x, i) => `<b>${L(i)})</b> ${medBrok(x.a)}${x.shown ? ` <small>(${x.shown})</small>` : ''}`).join('<br>')
    case 'tf':
    case 'equation':
    case 'compare':
      return o.items.map((x, i) => `<b>${L(i)})</b> ${'a' in x ? x.a.replace(/</g, '&lt;').replace(/>/g, '&gt;') : ''}`).join(' &nbsp;·&nbsp; ')
    case 'mc':
      return o.items.map((x, i) => `<b>${i + 1})</b> ${x.a}`).join(' &nbsp;·&nbsp; ')
    case 'eqword':
      return o.items.map((x, i) => `<b>${L(i)})</b> ${vis(x.lhs, true)} = ${vis(x.rhs, true)}; ${medBrok(x.a)}`).join('<br>')
    case 'ineq':
      return o.mode === 'list'
        ? o.items.map((x, i) => `<b>${L(i)})</b> ${x.sol.join(', ') || 'ingen'}`).join(' &nbsp;·&nbsp; ')
        : o.items.map((x, i) => `<b>${L(i)})</b> ${x.incl ? 'fylt' : 'åpen'} sirkel i ${visTall(fraJson(x.b))}, strek mot ${x.right ? 'høyre' : 'venstre'}`).join('<br>')
    case 'numline_read':
      return o.items.map((x) => `<b>${x.bokstav}</b> = ${x.a}`).join(' &nbsp;·&nbsp; ')
    case 'numline_mark':
      return `Prikker ved: ${o.items.map((x) => x.a).join(', ')}`
    case 'order':
      return o.items.map((x, i) => `<b>${L(i)})</b> ${x.a.map((e) => vis(e)).join(o.dirn === 'asc' ? ' &lt; ' : ' &gt; ')}`).join('<br>')
    case 'parens':
      return o.items.map((x, i) => `<b>${L(i)})</b> ${vis(x.e)}`).join(' &nbsp;·&nbsp; ')
    case 'arith':
      return o.mode === 'div'
        ? o.items.map((x, i) => `<b>${L(i)})</b> ${x.q}${o.rest ? ` rest ${x.r}` : ''}`).join(' &nbsp;·&nbsp; ')
        : o.items.map((x, i) => `<b>${L(i)})</b> ${x.v}`).join(' &nbsp;·&nbsp; ')
    case 'multable':
      return `<table style="border-collapse:collapse"><tr><th style="padding:2px 8px">·</th>${o.cols.map((c) => `<th style="padding:2px 8px">${c}</th>`).join('')}</tr>${o.rows
        .map((r, i) => `<tr><th style="padding:2px 8px">${r}</th>${o.cols.map((c, j) => `<td style="padding:2px 8px;text-align:right${o.given.some((g) => g[0] === i && g[1] === j) ? '' : ';font-weight:700'}">${r * c}</td>`).join('')}</tr>`)
        .join('')}</table>`
    case 'finddiff':
      return o.a
    case 'shapecount':
      return o.items.map((x, i) => `<b>${L(i)})</b> ${x.ans}`).join(' &nbsp;·&nbsp; ')
    case 'oddone':
      return o.items.map((x, i) => `<b>${L(i)})</b> ${x.a} <small>(${x.regel})</small>`).join(' &nbsp;·&nbsp; ')
    case 'maze_sq':
    case 'maze_math':
    case 'maze_circle':
      return `Veien er ${o.type === 'maze_circle' ? sirkelVei(o).length : o.path.length} ruter lang (tegnet i fasitfiguren).`
    case 'dots':
      return `Prikkene kobles i rekkefølge fra ${o.vals[0]} til ${o.vals[o.vals.length - 1]}${o.strokes.length > 1 ? ` (${o.strokes.length} streker)` : ''}.`
    case 'mirror':
    case 'gridcopy':
      return o.type === 'mirror' ? 'Speilbildet er tegnet i fasitfiguren.' : 'Figuren er tegnet av i rutenettet i fasitfiguren.'
    case 'colorcode':
      return o.legend.filter((l) => l.hex.toUpperCase() !== '#FFFFFF').map((l) => `${l.v} = ${l.navn}`).join(', ')
    case 'open': {
      if (o.ex_text) return o.ex_text
      if (o.ex?.length) return `Eksempel: ${o.ex.map((x) => `${vis(x.e)} = ${vis(x.target)}`).join('; ')}`
      return 'Åpen oppgave.'
    }
    default:
      return gaateFasitHtml(o)
  }
}

/** Fasit som ren tekst (til lærervisningens søk/utskrift og tester). */
export const fasitTekst = (o: Oppgave) => htmlTilTekst(fasitHtml(o))
