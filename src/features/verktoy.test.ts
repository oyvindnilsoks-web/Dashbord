import { describe, expect, it } from 'vitest'
import { parseRute } from './ruter'
import { lagKlasseId, lesKlasser, parseNavn } from './klasser'
import { stokk, trekk } from './tilfeldig'
import { antallForStorrelse, delIGrupper, tellBrudd } from './grupper'
import { formaterTid, timerFase } from './timer'
import { antallBingo, engelskeVerb, feilMarkert, lagBrett, lesForm, linjer } from './verbbingo'

// Forutsigbar «tilfeldighet» for testene
function fastRng(frø = 1) {
  let s = frø
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

describe('parseRute', () => {
  it('leser app og deler', () => {
    expect(parseRute('#verbbingo/elev/past')).toEqual({ app: 'verbbingo', deler: ['elev', 'past'] })
    expect(parseRute('')).toEqual({ app: null, deler: [] })
    expect(parseRute('#/Timer')).toEqual({ app: 'timer', deler: [] })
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

describe('verbbingo', () => {
  it('lager brett uten like svar', () => {
    const brett = lagBrett(engelskeVerb, 'perfektum', 5, fastRng(3))
    expect(brett).toHaveLength(25)
    expect(new Set(brett.map((v) => v.perfektum)).size).toBe(25)
  })
  it('har nok verb til 5×5 i begge former', () => {
    for (const f of ['preteritum', 'perfektum'] as const) {
      expect(new Set(engelskeVerb.map((v) => v[f])).size).toBeGreaterThanOrEqual(25)
    }
  })
  it('finner bingo på rad, kolonne og diagonal', () => {
    expect(linjer(3)).toHaveLength(8)
    const m = Array(9).fill(false)
    ;[0, 4, 8].forEach((i) => (m[i] = true))
    expect(antallBingo(m, 3)).toBe(1)
    expect(antallBingo(Array(9).fill(true), 3)).toBe(8)
  })
  it('finner ruter som er markert uten å være ropt opp', () => {
    const brett = engelskeVerb.slice(0, 4)
    expect(feilMarkert(brett, [true, true, false, false], ['be']).map((v) => v.infinitiv)).toEqual(['become'])
  })
  it('leser form fra adressen', () => {
    expect(lesForm('participle')).toBe('perfektum')
    expect(lesForm(undefined)).toBe('preteritum')
  })
})
