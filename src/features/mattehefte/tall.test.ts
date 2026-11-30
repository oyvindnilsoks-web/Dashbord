import { describe, expect, it } from 'vitest'
import { brok, fraJson, lesTall, rettTall, visTall } from './tall'

const v = (s: string) => lesTall(s)?.verdi

describe('lesTall', () => {
  it('forstår komma og punktum som desimaltegn', () => {
    expect(v('3,5')).toEqual(brok(7, 2))
    expect(v('3.5')).toEqual(brok(7, 2))
    expect(v(',25')).toEqual(brok(1, 4))
  })
  it('forstår mellomrom som tusenskille (også hardt mellomrom)', () => {
    expect(v('12 000')).toEqual(brok(12000))
    expect(v('604 800 sekunder')).toEqual(brok(604800))
    expect(v('1 000 000')).toEqual(brok(1000000))
  })
  it('ignorerer enhet etter tallet', () => {
    expect(lesTall('450 kr')?.enhet).toBe('kr')
    expect(lesTall('450kr')?.verdi).toEqual(brok(450))
    expect(lesTall('25 %')?.prosent).toBe(true)
    expect(lesTall('25%')?.prosent).toBe(true)
    expect(lesTall('−3 °C')?.verdi).toEqual(brok(-3))
    expect(lesTall('7 elever')?.enhet).toBe('elever')
  })
  it('forstår brøker og blandede tall', () => {
    expect(v('3/4')).toEqual(brok(3, 4))
    expect(v('3 / 4')).toEqual(brok(3, 4))
    expect(v('2 1/2')).toEqual(brok(5, 2))
    expect(v('-1/2')).toEqual(brok(-1, 2))
  })
  it('forstår ulike minustegn', () => {
    for (const m of ['-', '−', '–']) expect(v(`${m}7`)).toEqual(brok(-7))
  })
  it('avviser det som ikke er et tall', () => {
    for (const s of ['', ' ', 'abc', '3 4', '5,5,5', '1/0', '12 kr 3', '--3']) expect(lesTall(s), s).toBeNull()
  })
})

describe('rettTall', () => {
  it('godtar like verdier i ulike skrivemåter', () => {
    for (const s of ['0,75', '0.75', '3/4', ',75']) expect(rettTall(s, '0,75').riktig, s).toBe(true)
    for (const s of ['450', '450 kr', '450kr', '450,00']) expect(rettTall(s, '450 kr').riktig, s).toBe(true)
    for (const s of ['604800', '604 800', '604 800 sekunder']) expect(rettTall(s, '604 800 sekunder').riktig, s).toBe(true)
  })
  it('godtar prosent med eller uten tegn', () => {
    for (const s of ['25', '25%', '25 %']) expect(rettTall(s, '25 %').riktig, s).toBe(true)
  })
  it('avviser feil verdi', () => {
    expect(rettTall('440', '450 kr').riktig).toBe(false)
    expect(rettTall('', '5').riktig).toBe(false)
    expect(rettTall('abc', '5').riktig).toBe(false)
  })
  it('ber om å forkorte brøken', () => {
    expect(rettTall('25/100', '1/4')).toEqual({ riktig: false, hint: 'forkort' })
    expect(rettTall('2/4', '1/2').riktig).toBe(false)
    expect(rettTall('1/2', '1/2').riktig).toBe(true)
  })
  it('skiller prosent fra desimaltall', () => {
    expect(rettTall('0,25', '25 %').riktig).toBe(false)
    expect(rettTall('25 %', '0,25').riktig).toBe(false)
  })
  it('krever riktig form i tabeller, men ikke ellers', () => {
    expect(rettTall('0,25', '1/4', { strengForm: true })).toEqual({ riktig: false, hint: 'brok' })
    expect(rettTall('0,25', '1/4').riktig).toBe(true)
    expect(rettTall('1/4', '0,25', { strengForm: true })).toEqual({ riktig: false, hint: 'desimal' })
    expect(rettTall('1/4', '1/4', { strengForm: true }).riktig).toBe(true)
  })
  it('godtar x = foran svaret og negative tall med ulike minustegn', () => {
    expect(rettTall('x = 9', 'x = 9').riktig).toBe(true)
    expect(rettTall('9', 'x = 9').riktig).toBe(true)
    expect(rettTall('-7', '−7').riktig).toBe(true)
    expect(rettTall('−3 grader', '−3 °C').riktig).toBe(true)
  })
  it('avviser feil kjent enhet, men ikke avvik i flertall', () => {
    expect(rettTall('7 m', '7 km').riktig).toBe(false)
    expect(rettTall('7 elev', '7 elever').riktig).toBe(true)
  })
})

describe('visTall', () => {
  it('bruker komma, minustegn og tusenskille', () => {
    expect(visTall(brok(7, 2))).toBe('3,5')
    expect(visTall(brok(-7))).toBe('−7')
    expect(visTall(brok(12000))).toBe('12 000')
    expect(visTall(brok(1, 3))).toBe('1/3')
  })
  it('fraJson leser brøker og desimaler', () => {
    expect(fraJson('17/2')).toEqual(brok(17, 2))
    expect(fraJson('-3')).toEqual(brok(-3))
    expect(fraJson('0.25')).toEqual(brok(1, 4))
  })
})
