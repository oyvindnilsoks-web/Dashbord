import { describe, expect, it } from 'vitest'
import {
  BAKGRUNNER,
  MAKS_DOKK,
  apperPaaSkjermen,
  flytt,
  flyttIMappe,
  flyttSteg,
  foreslaMappenavn,
  giNavn,
  losOppMappe,
  rensOppsett,
  skjul,
  slippPaa,
  standardOppsett,
  taUt,
  vekslDokk,
  visIgjen,
  type Oppsett,
} from './skrivebord'

const IDER = ['a', 'b', 'c', 'd', 'e']
const rekke = (o: Oppsett) => o.elementer.map((e) => (e.type === 'app' ? e.id : `[${e.navn}:${e.apper.join(',')}]`)).join(' ')

describe('rensOppsett', () => {
  it('gir standardoppsett for søppel', () => {
    expect(rekke(rensOppsett(null, IDER))).toBe('a b c d e')
    expect(rekke(rensOppsett('tull', IDER))).toBe('a b c d e')
    expect(rensOppsett({}, IDER, ['b', 'x']).dokk).toEqual(['b'])
  })

  it('fjerner ukjente og doble apper, legger nye sist og dropper tomme mapper', () => {
    const o = rensOppsett(
      {
        elementer: [
          { type: 'app', id: 'c' },
          { type: 'app', id: 'zz' },
          { type: 'mappe', id: 'm1', navn: '  Engelsk ', apper: ['a', 'c', 'gammel'] },
          { type: 'mappe', id: 'm2', navn: 'Tom', apper: ['borte'] },
          { type: 'app', id: 'a' },
        ],
        skjult: ['d', 'ukjent'],
        bakgrunn: 'finnes-ikke',
        ikonstorrelse: 'enorm',
        notat: 'x'.repeat(2000),
      },
      IDER,
    )
    expect(rekke(o)).toBe('c [Engelsk:a] b e')
    expect(o.skjult).toEqual(['d'])
    expect(o.bakgrunn).toBe('standard')
    expect(o.ikonstorrelse).toBe('middels')
    expect(o.notat.length).toBe(600)
  })

  it('godtar egen bakgrunn og ferdige bakgrunner', () => {
    expect(rensOppsett({ bakgrunn: 'egen' }, IDER).bakgrunn).toBe('egen')
    expect(rensOppsett({ bakgrunn: BAKGRUNNER[2].id }, IDER).bakgrunn).toBe(BAKGRUNNER[2].id)
  })
})

describe('flytting', () => {
  const o = standardOppsett(IDER)
  it('flytter fram og tilbake', () => {
    expect(rekke(flytt(o, 'a', 3))).toBe('b c a d e')
    expect(rekke(flytt(o, 'd', 0))).toBe('d a b c e')
    expect(rekke(flytt(o, 'a', 99))).toBe('b c d e a')
  })
  it('flytter ett steg med tastaturet', () => {
    expect(rekke(flyttSteg(o, 'b', 1))).toBe('a c b d e')
    expect(rekke(flyttSteg(o, 'b', -1))).toBe('b a c d e')
    expect(rekke(flyttSteg(o, 'a', -1))).toBe('a b c d e')
    expect(rekke(flyttSteg(o, 'e', 1))).toBe('a b c d e')
  })
})

describe('mapper', () => {
  const o = standardOppsett(IDER)
  it('lager mappe når en app slippes på en annen, og legger flere apper i den', () => {
    let m = slippPaa(o, 'd', 'b', 'Engelsk')
    expect(rekke(m)).toBe('a [Engelsk:b,d] c e')
    const id = m.elementer[1].id
    m = slippPaa(m, 'a', id)
    expect(rekke(m)).toBe('[Engelsk:b,d,a] c e')
    expect(apperPaaSkjermen(m).sort()).toEqual(IDER)
  })
  it('gir hver mappe en egen id', () => {
    const m = slippPaa(slippPaa(o, 'b', 'a'), 'd', 'c')
    const ider = m.elementer.filter((e) => e.type === 'mappe').map((e) => e.id)
    expect(new Set(ider).size).toBe(2)
  })
  it('kan ikke slippe en app på seg selv eller en mappe på noe', () => {
    expect(slippPaa(o, 'a', 'a')).toBe(o)
    const m = slippPaa(o, 'b', 'a')
    expect(slippPaa(m, m.elementer[0].id, 'c')).toBe(m)
  })
  it('tar ut apper, endrer rekkefølge og navn, og løser opp', () => {
    let m = slippPaa(o, 'c', 'b')
    const id = m.elementer[1].id
    m = slippPaa(m, 'd', id)
    expect(rekke(m)).toBe('a [Ny mappe:b,c,d] e')
    expect(rekke(flyttIMappe(m, id, 'd', 0))).toBe('a [Ny mappe:d,b,c] e')
    expect(rekke(giNavn(m, id, '  Språk  '))).toBe('a [Språk:b,c,d] e')
    expect(giNavn(m, id, '   ')).toBe(m)
    m = taUt(m, id, 'c')
    expect(rekke(m)).toBe('a [Ny mappe:b,d] c e')
    expect(rekke(losOppMappe(m, id))).toBe('a b d c e')
    // Siste app ut: mappen forsvinner.
    m = taUt(taUt(m, id, 'b'), id, 'd')
    expect(rekke(m)).toBe('a d b c e')
  })
})

describe('skjul, dokk og navneforslag', () => {
  it('skjuler apper (også i mapper) og viser dem igjen sist', () => {
    let o = slippPaa(standardOppsett(IDER, ['b']), 'c', 'b')
    o = skjul(o, 'b')
    expect(rekke(o)).toBe('a [Ny mappe:c] d e')
    expect(o.skjult).toEqual(['b'])
    expect(o.dokk).toEqual([])
    o = visIgjen(o, 'b')
    expect(rekke(o)).toBe('a [Ny mappe:c] d e b')
    expect(o.skjult).toEqual([])
  })
  it('fester i dokken med en øvre grense', () => {
    let o = standardOppsett([...'abcdefgh'])
    for (const id of 'abcdefgh') o = vekslDokk(o, id)
    expect(o.dokk).toHaveLength(MAKS_DOKK)
    expect(vekslDokk(o, 'a').dokk).not.toContain('a')
  })
  it('foreslår felles fag som mappenavn', () => {
    expect(foreslaMappenavn([['engelsk', 'språk'], ['engelsk']])).toBe('Engelsk')
    expect(foreslaMappenavn([['alle fag'], ['alle fag', 'matematikk']])).toBe('Verktøy')
    expect(foreslaMappenavn([['norsk'], ['matematikk']])).toBe('Ny mappe')
  })
})
