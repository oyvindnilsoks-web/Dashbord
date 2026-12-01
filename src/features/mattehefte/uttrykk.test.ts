import { describe, expect, it } from 'vitest'
import { brok } from './tall'
import { regn, rettLigning, rettParentes, tolk } from './uttrykk'
import { vis, htmlTilTekst } from './notasjon'

describe('regn', () => {
  it('følger regnerekkefølgen', () => {
    expect(regn('2 + 3 * 4')).toEqual(brok(14))
    expect(regn('(2 + 3) * 4')).toEqual(brok(20))
    expect(regn('10 − 4 : 2')).toEqual(brok(8))
    expect(regn('24 ÷ (4 + 2)')).toEqual(brok(4))
  })
  it('forstår norske tegn og skjult gange', () => {
    expect(regn('3 · 4')).toEqual(brok(12))
    expect(regn('2(3+4)')).toEqual(brok(14))
    expect(regn('4x + 7', brok(6))).toEqual(brok(31))
    expect(regn('1,5 + 2.5')).toEqual(brok(4))
  })
  it('regner eksakt med brøk og prosent', () => {
    expect(regn('[3|4] + [1|4]')).toEqual(brok(1))
    expect(regn('25%*80')).toEqual(brok(20))
    expect(regn('1/3 + 1/3 + 1/3')).toEqual(brok(1))
  })
  it('gir null for ugyldig uttrykk og deling på null', () => {
    for (const s of ['', '2 +', '(2 + 3', '2 + * 3', '5 / 0', 'abc']) expect(regn(s), s).toBeNull()
  })
  it('teller operasjoner, parenteser og tall', () => {
    const t = tolk('(3 − 2) · (4 · 6)')
    expect(t.parenteser).toBe(2)
    expect(t.tall).toEqual([2, 3, 4, 6])
    expect(t.operasjoner).toBe(3)
  })
})

describe('rettLigning', () => {
  it('godtar ligninger som passer til oppgaven', () => {
    expect(rettLigning('4x + 7 = 31', brok(6))).toBe(true)
    expect(rettLigning('4 * x + 7 = 31', brok(6))).toBe(true)
    expect(rettLigning('31 = 4x+7', brok(6))).toBe(true)
    expect(rettLigning('x + (x + 15) = 55', brok(20))).toBe(true)
    expect(rettLigning('2x + 15 = 55', brok(20))).toBe(true)
  })
  it('avviser feil ligning, bare svaret og ting uten x', () => {
    expect(rettLigning('4x + 7 = 30', brok(6))).toBe(false)
    expect(rettLigning('x = 6', brok(6))).toBe(false)
    expect(rettLigning('6 = 6', brok(6))).toBe(false)
    expect(rettLigning('x = x', brok(6))).toBe(false)
    expect(rettLigning('4x + 7', brok(6))).toBe(false)
  })
})

describe('parenteser', () => {
  it('«ett par parenteser»', () => {
    expect(rettParentes('(2 + 3) * 4', '2 + 3 * 4', '20')).toBe(true)
    expect(rettParentes('4 * (2 + 3)', '2 + 3 * 4', '20')).toBe(true)
    expect(rettParentes('2 + (3 * 4)', '2 + 3 * 4', '20')).toBe(false)
    expect(rettParentes('((2 + 3)) * 4', '2 + 3 * 4', '20')).toBe(false)
    expect(rettParentes('20', '2 + 3 * 4', '20')).toBe(false)
  })
})

describe('notasjon', () => {
  it('viser brøker, minus og gange som i heftet', () => {
    expect(vis('[3|4] + 2*5')).toBe('<span class="fr"><i>3</i><b>4</b></span> + 2·5')
    expect(vis('-7')).toBe('−7')
    expect(vis('4*x + 7', true)).toBe('4x + 7')
    expect(vis('a <= b')).toBe('a ≤ b')
  })
  it('gjør HTML om til tale', () => {
    expect(htmlTilTekst('Regn ut <span class="fr"><i>3</i><b>5</b></span> av <b>20</b>')).toBe('Regn ut 3 over 5 av 20')
  })
})
