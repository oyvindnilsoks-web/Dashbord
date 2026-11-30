// Retting og fasit for alle lukkede oppgaver i matteheftet. Ren logikk uten DOM.
// Svarene eleven skriver ligger i localStorage-tilstanden (se ../aktivitetshefte/tilstand.ts), formen avhenger av oppgavetypen:
//  - tekstlister (calc, word, equation, riddle, stat, program, table, eqword, ineq, ineqword, parens, target, numline, order, match, brett)
//  - tall- og valglister (mc, tf, compare)
import { somTallliste, somTekstliste, somValgliste, type Svarverdi } from '../aktivitetshefte/tilstand'
import { brokerIHtml, htmlTilTekst, vis } from './notasjon'
import { gaateFasitHtml, regnestykkeTekst, rettFyrstikk, rettKode } from './gaater'
import { lagBrett, rettFelter, erBrett } from './rutenett'
import { fraJson, lesTall, rettTall, sammenlign, visTall } from './tall'
import { losningerAvUlikhet, likeMengder, regn, rettLigning, rettMal, rettParentes } from './uttrykk'
import type { Oppg } from './typer'

export type Oppgave = Exclude<Oppg, { type: 'info' }>

export const BOKSTAVER = 'ABCDEFGHIJKL'
export const ORDEN = ['<', '=', '>'] as const

/** Er oppgaven lukket (kan rettes av appen)? Åpne oppgaver krysses av som «Gjort». */
const RETTES = new Set(['calc', 'word', 'tf', 'mc', 'match', 'table', 'equation', 'eqword', 'ineq', 'ineqword', 'stat', 'numline_read', 'numline_mark', 'compare', 'order', 'parens', 'target', 'open', 'program', 'riddle', 'matchsticks', 'code', 'weights'])

export function erLukket(o: Oppgave): boolean {
  // Nye gåtetyper uten bygger eller retting vises som «Gjør på papir» og krysses av som «Gjort».
  if (!RETTES.has(o.type) && !erBrett(o)) return false
  // Tabell uten utregnede svar (f.eks. terningkast) fylles ut med egne data.
  if (o.type === 'table') return o.rows.flat().some((c) => 'b' in c)
  if (o.type === 'open') return o.figure?.kind === 'bar' && !!o.figure.empty
  return true
}

// ---------- Program: utskrift

/** Utskrift fra program: tall sammenlignes som tall, alt annet som tekst uten store/små bokstaver. */
export function rettUtskrift(svar: string, fasit: string): boolean {
  const s = svar.trim()
  if (!s) return false
  if (/^[-−+]?[\d\s.,]+$/.test(fasit)) return rettTall(s, fasit).riktig
  return s.toLowerCase().replace(/\s+/g, ' ') === fasit.toLowerCase()
}

/** Tabellcelle: tall rettes som tall (i riktig form), annet (ja/nei) som tekst. */
export function rettCelle(svar: string, fasit: string): boolean {
  if (lesTall(fasit)) return rettTall(svar, fasit, { strengForm: true }).riktig
  return svar.trim().toLowerCase() === fasit.trim().toLowerCase()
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
    case 'riddle':
    case 'numline_read':
    case 'numline_mark':
    case 'compare':
    case 'order':
    case 'parens':
    case 'target':
    case 'ineq':
    case 'match':
      return o.type === 'match' ? o.pairs.length : o.items.length
    case 'stat':
      return o.items.length * o.ask.length
    case 'eqword':
    case 'ineqword':
      return o.items.length * 2
    case 'program':
      return o.items.reduce((a, it) => a + it.out.length, 0)
    case 'matchsticks':
      return o.items.length
    case 'code':
    case 'weights':
      return 1
    case 'table':
      return o.rows.flat().filter((c) => 'b' in c).length
    case 'open':
      return erLukket(o) ? (o.figure as { cats: string[] }).cats.length : 0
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
    case 'code':
      return [rettKode(somTekstliste(sv, 1)[0], o.a)]
    case 'weights':
      return [rettTall(somTekstliste(sv, 1)[0], String(o.a)).riktig]
    case 'riddle': {
      const s = somTekstliste(sv, o.items.length)
      return o.items.map((it, i) => it.sol.some((x) => rettTall(s[i], String(x)).riktig))
    }
    case 'stat': {
      const s = somTekstliste(sv, o.items.length * o.ask.length)
      return o.items.flatMap((it, i) => o.ask.map((k, j) => rettTall(s[i * o.ask.length + j], it.a[k]).riktig))
    }
    case 'table': {
      const celler = o.rows.flat().filter((c): c is Extract<typeof c, { b: true }> => 'b' in c)
      const s = somTekstliste(sv, celler.length)
      return celler.map((c, i) => rettCelle(s[i], c.a))
    }
    case 'program': {
      const ut = o.items.flatMap((it) => it.out)
      const s = somTekstliste(sv, ut.length)
      return ut.map((f, i) => rettUtskrift(s[i], f))
    }
    case 'mc': {
      const s = somTallliste(sv, o.items.length)
      return o.items.map((it, i) => s[i] === it.k)
    }
    case 'tf':
    case 'compare': {
      const s = somValgliste(sv, o.items.length)
      return o.items.map((it, i) => s[i] === it.a)
    }
    case 'match': {
      const s = somValgliste(sv, o.pairs.length)
      return o.a.map((a, i) => s[i] === a)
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
    case 'target': {
      const s = somTekstliste(sv, o.items.length)
      return o.items.map((it, i) => rettMal(s[i], it.nums, it.target))
    }
    case 'eqword': {
      const s = somTekstliste(sv, o.items.length * 2)
      return o.items.flatMap((it, i) => [rettLigning(s[2 * i], fraJson(it.v)), rettTall(s[2 * i + 1], it.a).riktig])
    }
    case 'ineqword': {
      const s = somTekstliste(sv, o.items.length * 2)
      return o.items.flatMap((it, i) => {
        const l = losningerAvUlikhet(s[2 * i], it.dom[0], it.dom[1])
        return [!!l && likeMengder(l, it.sol), rettTall(s[2 * i + 1], String(it.best)).riktig]
      })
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
    case 'open': {
      if (!erLukket(o)) return []
      const f = o.figure as { vals: number[] }
      const s = somTekstliste(sv, f.vals.length)
      return f.vals.map((v, i) => rettTall(s[i], String(v)).riktig)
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
    case 'riddle':
      return o.items.map((it) => ('sol' in it ? it.a : it.a))
    case 'stat':
      return o.items.flatMap((it) => o.ask.map((k) => it.a[k]))
    case 'table':
      return o.rows.flat().filter((c): c is Extract<typeof c, { b: true }> => 'b' in c).map((c) => c.a)
    case 'program':
      return o.items.flatMap((it) => it.out)
    case 'matchsticks':
      return o.items.map((it) => regnestykkeTekst(it.a))
    case 'code':
    case 'weights':
      return [String(o.a)]
    case 'mc':
      return o.items.map((it) => it.k)
    case 'tf':
    case 'compare':
      return o.items.map((it) => it.a)
    case 'match':
      return o.a
    case 'order':
      return o.items.map((it) => it.a.map((x) => it.es.indexOf(x)).join(','))
    case 'parens':
    case 'target':
      return o.items.map((it) => it.e)
    case 'eqword':
      return o.items.flatMap((it) => [`${it.lhs} = ${it.rhs}`, it.a])
    case 'ineqword':
      return o.items.flatMap((it) => [`${it.lhs} ${it.op} ${it.rhs}`, String(it.best)])
    case 'ineq':
      return o.items.map((it) => (o.mode === 'list' ? it.sol.join(', ') : lagLinjesvar(Number(fraJson(it.b).t / fraJson(it.b).n), it.incl, it.right)))
    case 'numline_mark':
      return o.items.map((it) => String(Number(fraJson(it.v).t / fraJson(it.v).n)))
    case 'open':
      return erLukket(o) ? (o.figure as { vals: number[] }).vals.map(String) : ''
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
    case 'match':
      return o.a.map((a, i) => `<b>${i + 1}</b> → ${a}`).join(' &nbsp;·&nbsp; ')
    case 'table':
      return o.rows
        .map((r, ri) => {
          const bl = r.filter((c): c is Extract<typeof c, { b: true }> => 'b' in c).map((c) => medBrok(c.a))
          return bl.length ? `<b>Rad ${ri + 1}:</b> ${bl.join(', ')}` : ''
        })
        .filter(Boolean)
        .join('<br>')
    case 'eqword':
      return o.items.map((x, i) => `<b>${L(i)})</b> ${vis(x.lhs, true)} = ${vis(x.rhs, true)}; ${medBrok(x.a)}`).join('<br>')
    case 'ineq':
      return o.mode === 'list'
        ? o.items.map((x, i) => `<b>${L(i)})</b> ${x.sol.join(', ') || 'ingen'}`).join(' &nbsp;·&nbsp; ')
        : o.items.map((x, i) => `<b>${L(i)})</b> ${x.incl ? 'fylt' : 'åpen'} sirkel i ${visTall(fraJson(x.b))}, strek mot ${x.right ? 'høyre' : 'venstre'}`).join('<br>')
    case 'ineqword':
      return o.items.map((x, i) => `<b>${L(i)})</b> ${x.a}`).join('<br>')
    case 'stat':
      return o.items.map((x, i) => `<b>${L(i)})</b> ${Object.entries(x.a).map(([k, v]) => `${k} ${medBrok(v)}`).join(', ')}`).join('<br>')
    case 'numline_read':
      return o.items.map((x) => `<b>${x.bokstav}</b> = ${x.a}`).join(' &nbsp;·&nbsp; ')
    case 'numline_mark':
      return `Prikker ved: ${o.items.map((x) => x.a).join(', ')}`
    case 'order':
      return o.items.map((x, i) => `<b>${L(i)})</b> ${x.a.map((e) => vis(e)).join(o.dirn === 'asc' ? ' &lt; ' : ' &gt; ')}`).join('<br>')
    case 'parens':
      return o.items.map((x, i) => `<b>${L(i)})</b> ${vis(x.e)}`).join(' &nbsp;·&nbsp; ')
    case 'target':
      return o.items.map((x, i) => `<b>${L(i)})</b> ${vis(x.e)} (ett forslag)`).join(' &nbsp;·&nbsp; ')
    case 'riddle':
      return o.items.map((x, i) => `<b>${L(i)})</b> ${x.a}`).join(' &nbsp;·&nbsp; ')
    case 'program':
      return o.items.map((x, i) => `<b>${L(i)})</b> ${x.out.length ? x.out.join(', ') : '(ingen utskrift)'}${x.note ? ` <small>${x.note}</small>` : ''}`).join('<br>')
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
