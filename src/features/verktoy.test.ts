import { describe, expect, it } from 'vitest'
import { parseRute } from './ruter'
import { lagKlasseId, lesKlasser, parseNavn } from './klasser'
import { stokk, trekk } from './tilfeldig'
import { antallForStorrelse, delIGrupper, tellBrudd } from './grupper'
import { formaterTid, timerFase } from './timer'
import { antallBingo, feilMarkert, innebygdeLister, lagBrett, lagElevSti, lesElevSti, linjer, listeTilTekst, muligeStorrelser, parseOrdliste, unikeSvar } from './ordbingo'

// Forutsigbar «tilfeldighet» for testene
function fastRng(frø = 1) {
  let s = frø
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

describe('parseRute', () => {
  it('leser app og deler', () => {
    expect(parseRute('#ordbingo/elev/4')).toEqual({ app: 'ordbingo', deler: ['elev', '4'] })
    expect(parseRute('#ordbingo/elev/' + encodeURIComponent('was/were'))).toEqual({ app: 'ordbingo', deler: ['elev', 'was/were'] })
    expect(parseRute('')).toEqual({ app: null, deler: [] })
    expect(parseRute('#/Timer')).toEqual({ app: 'timer', deler: [] })
    expect(parseRute('#aktivitetshefte/ch-cross')).toEqual({ app: 'aktivitetshefte', deler: ['ch-cross'] })
  })
})

describe('klasser', () => {
  it('leser navn fra linjer og komma, uten dubletter', () => {
    expect(parseNavn(' Ola \nKari,  Per  Arne;ola\n\n')).toEqual(['Ola', 'Kari', 'Per Arne'])
  })
  it('lager unike id-er med norske bokstaver', () => {
    expect(lagKlasseId('7B Øst', [])).toBe('7b-ost')
    expect(lagKlasseId('7B', ['7b'])).toBe('7b-2')
  })
  it('forkaster ugyldig lagringsdata', () => {
    expect(lesKlasser('tull')).toEqual([])
    expect(lesKlasser([{ id: 'a', navn: 'A', elever: ['x'] }, { id: 1 }])).toHaveLength(1)
  })
})

describe('trekk', () => {
  it('trekker alle før noen trekkes på nytt', () => {
    const alle = ['a', 'b', 'c']
    let trukket: string[] = []
    const valgt = new Set<string>()
    const rng = fastRng()
    for (let i = 0; i < 3; i++) {
      const r = trekk(alle, trukket, rng)
      valgt.add(r.valgt!)
      trukket = r.trukket
    }
    expect(valgt.size).toBe(3)
    expect(trekk(alle, trukket, rng).trukket).toHaveLength(1)
  })
  it('håndterer tom liste', () => {
    expect(trekk([], [])).toEqual({ valgt: null, trukket: [] })
  })
  it('stokk beholder alle elementer', () => {
    expect(stokk([1, 2, 3, 4], fastRng()).sort()).toEqual([1, 2, 3, 4])
  })
})

describe('delIGrupper', () => {
  const elever = ['A', 'B', 'C', 'D', 'E', 'F', 'G']
  it('gir jevne grupper', () => {
    const { grupper } = delIGrupper(elever, 3, [], fastRng())
    expect(grupper.map((g) => g.length).sort()).toEqual([2, 2, 3])
    expect(grupper.flat().sort()).toEqual(elever)
  })
  it('respekterer «ikke sammen» når det går', () => {
    const regler: [string, string][] = [['A', 'B'], ['C', 'D'], ['A', 'C']]
    const r = delIGrupper(elever, 3, regler, fastRng(7))
    expect(r.brudd).toBe(0)
    expect(tellBrudd(r.grupper, regler)).toBe(0)
  })
  it('begrenser antall grupper til antall elever', () => {
    expect(delIGrupper(['A', 'B'], 5).grupper).toHaveLength(2)
  })
  it('regner ut antall grupper fra størrelse', () => {
    expect(antallForStorrelse(25, 4)).toBe(7)
  })
})

describe('timer', () => {
  it('formaterer tid', () => {
    expect(formaterTid(65)).toBe('1:05')
    expect(formaterTid(-3)).toBe('0:00')
    expect(formaterTid(0.4)).toBe('0:01')
  })
  it('bytter fase', () => {
    expect(timerFase(300, 600)).toBe('rolig')
    expect(timerFase(50, 600)).toBe('snart')
    expect(timerFase(0, 600)).toBe('ferdig')
  })
})

describe('ordbingo', () => {
  it('leser lister med ulike skilletegn', () => {
    expect(parseOrdliste('hund = dog\nkatt;cat\nhest\thorse\n\n  to go → went \nsol')).toEqual([
      { sporsmal: 'hund', svar: 'dog' },
      { sporsmal: 'katt', svar: 'cat' },
      { sporsmal: 'hest', svar: 'horse' },
      { sporsmal: 'to go', svar: 'went' },
      { sporsmal: 'sol', svar: 'sol' },
    ])
  })
  it('går tur-retur mellom tekst og liste', () => {
    const par = parseOrdliste('a = b\nc')
    expect(parseOrdliste(listeTilTekst(par))).toEqual(par)
  })
  it('innebygde lister har nok ulike svar til 5×5', () => {
    for (const l of innebygdeLister) expect(muligeStorrelser(l.par)).toContain(5)
  })
  it('begrenser brettstørrelse etter antall ulike svar', () => {
    const par = parseOrdliste(Array.from({ length: 12 }, (_, i) => `ord${i}`).join('\n'))
    expect(muligeStorrelser(par)).toEqual([3])
  })
  it('lager brett uten like svar', () => {
    const brett = lagBrett(unikeSvar(innebygdeLister[1].par), 5, fastRng(3))
    expect(brett).toHaveLength(25)
    expect(new Set(brett).size).toBe(25)
  })
  it('gangetabellen har like svar, men brettet får dem bare én gang', () => {
    const svar = innebygdeLister[2].par.map((p) => p.svar)
    expect(svar.length).toBeGreaterThan(new Set(svar).size)
    expect(new Set(lagBrett(svar, 5, fastRng())).size).toBe(25)
  })
  it('finner bingo på rad, kolonne og diagonal', () => {
    expect(linjer(3)).toHaveLength(8)
    const m = Array(9).fill(false)
    ;[0, 4, 8].forEach((i) => (m[i] = true))
    expect(antallBingo(m, 3)).toBe(1)
    expect(antallBingo(Array(9).fill(true), 3)).toBe(8)
  })
  it('finner svar som er markert uten å være ropt opp', () => {
    expect(feilMarkert(['12', '20'], [true, true], [{ sporsmal: '3 · 4', svar: '12' }])).toEqual(['20'])
  })
  it('elevlenken bevarer navn og svar med spesialtegn', () => {
    const svar = ['was/were', 'æble?', 'a b', '50 %', 'x#y', 'f', 'g', 'h', 'i']
    const sti = lagElevSti('Uke 48: dyr', 3, svar)
    const rute = parseRute('#' + sti)
    expect(rute.app).toBe('ordbingo')
    expect(lesElevSti(rute.deler.slice(1))).toEqual({ storrelse: 3, navn: 'Uke 48: dyr', svar })
  })
  it('avviser ødelagte elevlenker', () => {
    expect(lesElevSti(['7', 'x', 'a'])).toBeNull()
    expect(lesElevSti(['3', 'x', 'a\nb'])).toBeNull()
  })
})
