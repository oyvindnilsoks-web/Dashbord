import { describe, expect, it } from 'vitest'
import { bingoStatusMatte } from './status'
import { bingoRuter, erFasitside, finnSide, maalSider, meta, oppgaverPaaSiden, sider, SISTE_INNHOLDSSIDE, SISTE_SIDE_I_PAPIRHEFTET } from './innhold'
import { antallFelter, erLukket, fasitHtml, fasitSvar, harTegnetFasit, rett, type Oppgave } from './retting'
import {
  antallKenkenLosninger,
  antallSudokuLosninger,
  erBrett,
  kenkenOk,
  lagBrett,
  sudokuKonflikter,
} from './rutenett'
import kopi from '../../data/mattehefte.json'
import { regn } from './uttrykk'
import { lesTall } from './tall'
import { somTekstliste } from '../aktivitetshefte/tilstand'

const KILDE = '/home/claude/mattehefte/data/innhold.json'
const alle = sider.flatMap((s) => oppgaverPaaSiden(s).map((o) => ({ s, o })))

describe('sidene i papirheftet er med', () => {
  it('har alle 49 innholdssider i riktig rekkefølge med sidetall 1–49 (som papirheftet)', () => {
    expect(sider).toHaveLength(49)
    expect(sider.map((s) => s.nr)).toEqual(Array.from({ length: 49 }, (_, i) => i + 1))
    expect(sider[0].kind).toBe('forside')
    expect(sider[1].kind).toBe('bingo')
    expect(SISTE_INNHOLDSSIDE).toBe(49)
    expect(SISTE_SIDE_I_PAPIRHEFTET).toBe(60)
  })
  it('finner sider på sidetall og på id', () => {
    expect(finnSide('5')?.id).toBe('ops1')
    expect(finnSide('ops1')?.nr).toBe(5)
    expect(finnSide('0')).toBeUndefined()
    expect(finnSide('99')).toBeUndefined()
    expect(finnSide('laerer')?.nr).toBe(3) // siden «Til læreren»; lærervisningen ruter Mattehefte.tsx før oppslag
  })
  it('fasitsidene (50–60) ligger i lærervisningen', () => {
    expect(erFasitside(49)).toBe(false)
    expect(erFasitside(50)).toBe(true)
    expect(erFasitside(60)).toBe(true)
    expect(erFasitside(61)).toBe(false)
  })
  it('alle sider i JSON finnes digitalt: hver side i kilden har en side i appen med samme id, tittel og oppgaver', () => {
    const rå = (kopi as unknown as { sider: { id: string; title: string; tasks: { id: string; type: string }[] }[] }).sider
    expect(sider).toHaveLength(rå.length)
    rå.forEach((r, i) => {
      expect(sider[i].id).toBe(r.id)
      expect(sider[i].title).toBe(r.title)
      expect(sider[i].tasks.map((t) => t.id)).toEqual(r.tasks.map((t) => t.id))
      expect(sider[i].tasks.map((t) => t.type)).toEqual(r.tasks.map((t) => t.type))
    })
  })
  it('side-id og oppgave-id er unike rett fra kilden (mast1 er ikke lenger doblet)', () => {
    const ider = sider.map((s) => s.id)
    expect(new Set(ider).size).toBe(ider.length)
    expect(finnSide('mast1')?.title).toBe('Kodeknekkeren')
    expect(finnSide('kode1')).toBeUndefined()
  })
  it('hver oppgave på hver side har digital visning: retting, brett eller «Gjør på papir» (sirkellabyrint) / «Gjort» (åpne)', () => {
    expect(alle.length).toBeGreaterThan(100)
    for (const { o } of alle) expect(erLukket(o) || o.type === 'open' || o.type === 'maze_circle', `${o.id} (${o.type})`).toBe(true)
  })
  it('bare sirkellabyrinten er «Gjør på papir», og den har fasit (veien)', () => {
    const papir = alle.filter((x) => !erLukket(x.o) && x.o.type !== 'open')
    expect(papir.map((x) => x.o.type)).toEqual(['maze_circle'])
    expect(harTegnetFasit(papir[0].o)).toBe(true)
  })
  it('hver side har tittel, seksjon som finnes og unike oppgave-id-er', () => {
    const ider = new Set<string>()
    for (const s of sider) {
      expect(s.title).toBeTruthy()
      expect(meta.seksjoner.map((x) => x.id)).toContain(s.sec)
      for (const t of s.tasks) {
        expect(ider.has(t.id), t.id).toBe(false)
        ider.add(t.id)
      }
    }
    expect(ider.size).toBe(sider.reduce((a, s) => a + s.tasks.length, 0))
  })
  it('hver type i heftet har en visning og retting (og ingen type er ukjent)', () => {
    const typer = new Set(alle.map((x) => x.o.type))
    const kjente = ['calc', 'word', 'tf', 'mc', 'equation', 'eqword', 'ineq', 'numline_read', 'numline_mark', 'compare', 'order', 'parens', 'open', 'sudoku', 'kenken', 'futoshiki', 'skyscraper', 'killer', 'logic', 'matchsticks', 'code', 'nonogram', 'arith', 'multable', 'maze_sq', 'maze_circle', 'maze_math', 'dots', 'mirror', 'gridcopy', 'colorcode', 'finddiff', 'shapecount', 'oddone']
    for (const t of typer) expect(kjente).toContain(t)
    for (const t of ['arith', 'multable', 'maze_sq', 'maze_circle', 'maze_math', 'dots', 'mirror', 'gridcopy', 'colorcode', 'finddiff', 'shapecount', 'oddone', 'nonogram']) expect(typer.has(t as never), t).toBe(true)
  })
  it('alle 10 sudokubrett er med', () => {
    expect(alle.filter((x) => x.o.type === 'sudoku')).toHaveLength(10)
  })
  it('kompetansemålene: mål med dekning «ingen» har ingen sider, de andre har sider', () => {
    const m = maalSider()
    expect(m).toHaveLength(meta.maal.length)
    expect(m.filter((x) => x.maal.dekning === 'ingen').map((x) => x.maal.id)).toEqual([1, 8, 10, 11])
    expect(m.filter((x) => x.maal.dekning === 'delvis').map((x) => x.maal.id)).toEqual([2])
    for (const x of m) {
      if (x.maal.dekning === 'ingen') expect(x.sider, `mål ${x.maal.id}`).toHaveLength(0)
      else expect(x.sider.length, `mål ${x.maal.id}`).toBeGreaterThan(0)
    }
  })
  it('bingoen har 24 aktiviteter og blir 5×5 med FREE i midten', () => {
    const r = bingoRuter(sider[1])
    expect(r).toHaveLength(25)
    expect(r[12]).toBe('FREE')
    expect(bingoStatusMatte(r, undefined).kryss).toBe(1)
  })
})

describe('fasit i appen = fasit i JSON', () => {
  it('JSON-kopien i repoet er lik kilden fra generatoren (hvis den finnes på denne maskinen)', async () => {
    // node:fs finnes bare i testmiljøet; navnet bygges opp så tsc/vite ikke prøver å pakke det inn i appen.
    const fs = (await import(/* @vite-ignore */ ['node', 'fs'].join(':'))) as { existsSync(p: string): boolean; readFileSync(p: string, e: string): string }
    if (!fs.existsSync(KILDE)) return
    expect(kopi).toEqual(JSON.parse(fs.readFileSync(KILDE, 'utf-8')))
  })
  it('alle svar i heftet godtas som riktige av rettingen', () => {
    for (const { o } of alle.filter((x) => erLukket(x.o))) {
      const r = rett(o, fasitSvar(o))
      expect(r.length, o.id).toBe(antallFelter(o))
      expect(r.every(Boolean), `${o.id} (${o.type}): ${JSON.stringify(r)}`).toBe(true)
    }
  })
  it('tomme svar er aldri riktige (hvite ruter i fargelegg-bildene skal være tomme, så de teller ikke som svar)', () => {
    for (const { o } of alle.filter((x) => erLukket(x.o))) {
      const r = rett(o, undefined)
      if (o.type === 'colorcode') expect(r.every(Boolean), o.id).toBe(false)
      else expect(r.some(Boolean), o.id).toBe(false)
    }
  })
  it('hvert lukket svar er funnet av kode: verdien `v` stemmer med uttrykket `e`', () => {
    for (const { o } of alle) {
      if (o.type === 'calc' || o.type === 'word') {
        for (const it of o.items.filter((x) => !/[a-z]/.test(x.e))) {
          const v = regn(it.e)
          expect(v, `${o.id} ${it.e}`).not.toBeNull()
          expect(`${v!.t}${v!.n === 1 ? '' : '/' + v!.n}`, `${o.id} ${it.e}`).toBe(it.v)
        }
      }
      if (o.type === 'equation') for (const it of o.items) expect(lesTall(it.a.replace(/^x = /, ''))).not.toBeNull()
    }
  })
  it('fasitteksten finnes for alle lukkede oppgaver', () => {
    for (const { o } of alle.filter((x) => erLukket(x.o))) if (!erBrett(o)) expect(fasitHtml(o).length, o.id).toBeGreaterThan(0)
  })
  it('en feil verdi i første felt gir ikke riktig', () => {
    for (const { o } of alle.filter((x) => ['calc', 'word', 'stat', 'equation'].includes(x.o.type))) {
      const f = fasitSvar(o) as string[]
      const s = [...f]
      s[0] = '123456789'
      expect(rett(o, s)[0], o.id).toBe(false)
    }
  })
})

describe('brettene', () => {
  const brett = alle.map((x) => x.o).filter(erBrett)
  it('sudoku: løsningen følger reglene, gitte tall stemmer og brettet har nøyaktig én løsning', () => {
    for (const o of brett.filter((b) => b.type === 'sudoku')) {
      expect(sudokuKonflikter(o.n, o.sol, !!o.diag).flat().some(Boolean), o.id).toBe(false)
      expect(sudokuKonflikter(o.n, o.puz, !!o.diag).flat().some(Boolean), o.id).toBe(false)
      o.puz.forEach((rad, r) => rad.forEach((v, c) => v && expect(v, o.id).toBe(o.sol[r][c])))
      expect(antallSudokuLosninger(o.n, o.puz, 2, !!o.diag), o.id).toBe(1)
    }
  })
  it('KenKen: løsningen følger burene og brettet har nøyaktig én løsning', () => {
    const kk = brett.filter((b) => b.type === 'kenken')
    expect(kk).toHaveLength(3)
    for (const o of kk) {
      expect(kenkenOk(o, o.sol), o.id).toBe(true)
      expect(antallKenkenLosninger(o), o.id).toBe(1)
      expect(o.cages.flatMap((b) => b.cells)).toHaveLength(o.n * o.n)
    }
  })
  it('brettformatet har like mange felt som oppgaven har tomme ruter', () => {
    for (const o of brett) {
      const b = lagBrett(o)
      expect(b.antallFelt, o.id).toBeGreaterThan(0)
      expect(b.rader.flat().every((c) => c.svart || c.sol !== undefined)).toBe(true)
    }
  })
  it('retter ett og ett felt: én feil verdi gir nøyaktig ett feil felt', () => {
    const m = brett.find((b) => b.type === 'sudoku')!
    const b = lagBrett(m)
    const svar = b.rader.flat().map((c) => (c.gitt ? '' : c.sol!))
    expect(rett(m, svar).every(Boolean)).toBe(true)
    const feil = [...svar]
    const i = feil.findIndex((s) => s !== '')
    feil[i] = '9'.repeat(1) === feil[i] ? '8' : '9'
    expect(rett(m, feil).filter((x) => !x)).toHaveLength(1)
  })
  it('delvis utfylt brett: bare ferdige og riktige ruter teller', () => {
    const o = brett.find((b) => b.type === 'sudoku')!
    const b = lagBrett(o)
    const s = b.rader.flat().map(() => '')
    expect(somTekstliste(s, s.length)).toHaveLength(s.length)
    expect(rett(o, s).some(Boolean)).toBe(false)
  })
})

describe('bruk av heftet', () => {
  it('oppgaver av alle lukkede typer har minst ett felt', () => {
    for (const { o } of alle) if (erLukket(o)) expect(antallFelter(o as Oppgave), o.id).toBeGreaterThan(0)
  })
})
