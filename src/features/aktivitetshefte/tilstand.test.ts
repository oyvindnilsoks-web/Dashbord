import { describe, expect, it } from 'vitest'
import { lesTilstand, medFlagg, medSvar, somListeliste, somTallliste, somTekstliste, tomTilstand } from './tilstand'
import { bingoStatus, fremdrift, harSvar, oppgaveStatus, rettFarger, rettLuker, sideStatus } from './sjekk'
import { sider } from './innhold'
import { puslespill } from './puslespill'
import { lagRutenett } from './kryssord'
import type { Oppgave, Side } from './typer'

describe('lagring', () => {
  it('tåler tull og gammelt format', () => {
    expect(lesTilstand('tull')).toEqual(tomTilstand())
    expect(lesTilstand({ versjon: 2, svar: { a: 'x' } })).toEqual(tomTilstand())
    expect(lesTilstand(null)).toEqual(tomTilstand())
  })
  it('beholder gyldige svar og forkaster ugyldige', () => {
    const t = lesTilstand({ versjon: 1, svar: { 'a.1': ['x', 1, null], 'a.2': { ond: true }, 'a.3': NaN }, gjort: { 'a.1': true, 'a.2': 'ja' }, sjekket: [] })
    expect(t.svar).toEqual({ 'a.1': ['x', 1, null] })
    expect(t.gjort).toEqual({ 'a.1': true })
    expect(t.sjekket).toEqual({})
  })
  it('overlever en tur gjennom JSON', () => {
    let t = medSvar(tomTilstand(), 'nouns.1', ['books'])
    t = medFlagg(t, 'gjort', 'me.4', true)
    t = medFlagg(t, 'sjekket', 'nouns.1', true)
    expect(lesTilstand(JSON.parse(JSON.stringify(t)))).toEqual(t)
    expect(medFlagg(t, 'gjort', 'me.4', false).gjort).toEqual({})
  })
  it('leser lister trygt', () => {
    expect(somTekstliste(['a', 3], 3)).toEqual(['a', '', ''])
    expect(somTallliste([1, 'x'], 2)).toEqual([1, null])
    expect(somListeliste([['red', 4], 'x'], 2)).toEqual([['red'], []])
  })
})

const side = (id: string) => sider.find((s) => s.id === id)!
const oppg = (s: Side, id: string) => s.oppgaver.find((o) => o.id === id)!

describe('retting og fremgang', () => {
  it('retter luker og godtar alternativer', () => {
    expect(rettLuker(['I {am} {}'], ['AM ', 'hei'])).toEqual([true, null])
    expect(rettLuker(['{a|b}'], [''])).toEqual([null])
  })
  it('regner en lukeoppgave som ferdig når alle fasit-lukene er riktige', () => {
    const s = side('nouns')
    const o = oppg(s, '1')
    let t = medSvar(tomTilstand(), 'nouns.1', ['books', 'cars', 'girls', 'apples', 'trees'])
    expect(oppgaveStatus('nouns', o, t, puslespill)).toEqual({ ferdig: false, riktige: 5, totalt: 6 })
    t = medSvar(t, 'nouns.1', ['books', 'cars', 'girls', 'apples', 'trees', 'Dogs'])
    expect(oppgaveStatus('nouns', o, t, puslespill).ferdig).toBe(true)
  })
  it('åpne oppgaver blir ferdige med «Gjort»', () => {
    const o = oppg(side('me'), '4')
    expect(oppgaveStatus('me', o, tomTilstand(), puslespill).ferdig).toBe(false)
    expect(oppgaveStatus('me', o, medFlagg(tomTilstand(), 'gjort', 'me.4', true), puslespill).ferdig).toBe(true)
  })
  it('valg, par, sortering og nummerering', () => {
    const tf = oppg(side('read1'), '2')
    expect(oppgaveStatus('read1', tf, medSvar(tomTilstand(), 'read1.2', [1, 0, 1, 0, 1]), puslespill).ferdig).toBe(true)
    const par = oppg(side('sounds'), '2')
    expect(oppgaveStatus('sounds', par, medSvar(tomTilstand(), 'sounds.2', [2, 4, 3, 0, 0]), puslespill)).toMatchObject({ ferdig: false, riktige: 4 })
    const nr = oppg(side('convo'), '1')
    expect(oppgaveStatus('convo', nr, medSvar(tomTilstand(), 'convo.1', [4, 1, 6, 2, 5, 3]), puslespill).ferdig).toBe(true)
  })
  it('meningsspørsmål er ferdige når alle er besvart', () => {
    const o = oppg(side('cando'), '1')
    expect(oppgaveStatus('cando', o, medSvar(tomTilstand(), 'cando.1', Array(15).fill(2)), puslespill).ferdig).toBe(true)
    expect(oppgaveStatus('cando', o, medSvar(tomTilstand(), 'cando.1', [2]), puslespill).ferdig).toBe(false)
  })
  it('merkeoppgaver krever at bare de riktige ordene er merket', () => {
    const o = oppg(side('norsk'), '3') as Extract<Oppgave, { type: 'merk' }>
    // ski pizza fjord kindergarten slalom tsunami
    expect(oppgaveStatus('norsk', o, medSvar(tomTilstand(), 'norsk.3', ['N', null, 'N', null, 'N', null]), puslespill).ferdig).toBe(true)
    expect(oppgaveStatus('norsk', o, medSvar(tomTilstand(), 'norsk.3', ['N', 'N', 'N', null, 'N', null]), puslespill).ferdig).toBe(false)
  })
  it('fargelegging godtar fri farge og flere farger', () => {
    const o = oppg(side('col-tree'), '1') as Extract<Oppgave, { type: 'fargelegg' }>
    const svar = [['yellow'], ['green'], ['red'], ['orange'], ['green', 'red'], ['grey'], ['blue'], ['pink']]
    expect(rettFarger(o, svar).every(Boolean)).toBe(true)
    expect(rettFarger(o, [['red']])[0]).toBe(false)
    expect(rettFarger(o, [])[0]).toBe(null)
  })
  it('kryssord og ordjakt', () => {
    const k = puslespill.kryssord['cw-food']
    const fasit = lagRutenett(k).map((r) => r?.bokstav ?? '')
    const o = oppg(side('cw-food'), '1')
    expect(oppgaveStatus('cw-food', o, medSvar(tomTilstand(), 'cw-food.1', fasit), puslespill).ferdig).toBe(true)
    const w = oppg(side('ws-food'), '1')
    const ord = puslespill.ordjakt['ws-food'].ord.map((x) => x.ord)
    expect(oppgaveStatus('ws-food', w, medSvar(tomTilstand(), 'ws-food.1', ord.slice(1)), puslespill)).toMatchObject({ ferdig: false, riktige: 9, totalt: 10 })
  })
  it('bingo krever en hel rekke (FREE teller med)', () => {
    const o = oppg(side('bingo'), '1')
    const rad = Array(25).fill(false)
    for (const i of [10, 11, 13, 14]) rad[i] = true
    expect(oppgaveStatus('bingo', o, medSvar(tomTilstand(), 'bingo.1', rad), puslespill).ferdig).toBe(true)
  })
  it('teller ferdige sider, og hopper over rene infosider', () => {
    const tom = fremdrift(sider, tomTilstand(), puslespill)
    expect(tom.ferdige).toBe(0)
    expect(tom.antall).toBe(sider.filter((s) => s.oppgaver.length).length)
    let t = tomTilstand()
    for (const id of ['1', '2', '3']) t = medFlagg(t, 'gjort', `x.${id}`, true)
    const s: Side = { id: 'x', tittel: 'x', seksjon: 'fun', oppgaver: ['1', '2', '3'].map((id) => ({ id, tittel: id, type: 'muntlig' as const })) }
    expect(sideStatus(s, t, puslespill)).toEqual({ ferdige: 3, antall: 3, ferdig: true })
    expect(harSvar('x', s.oppgaver[0], t)).toBe(true)
    expect(harSvar('nouns', oppg(side('nouns'), '1'), medSvar(tomTilstand(), 'nouns.1', ['', ' ']))).toBe(false)
  })
})

describe('bingoStatus', () => {
  it('teller kryss (med FREE) og bingoer', () => {
    const o = oppg(side('bingo'), '1')
    if (o.type !== 'bingo') throw new Error('feil type')
    expect(bingoStatus(o.ruter, undefined)).toEqual({ kryss: 1, bingoer: 0, totalt: 25 })
    const rad = Array.from({ length: 25 }, (_, i) => i < 5)
    expect(bingoStatus(o.ruter, rad)).toEqual({ kryss: 6, bingoer: 1, totalt: 25 })
  })
})
