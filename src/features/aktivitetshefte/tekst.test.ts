import { describe, expect, it } from 'vitest'
import { alleLuker, erRiktig, formater, merkFelt, nesteKategori, normaliser, parseLuker, parseMerk, rensFormat } from './tekst'

describe('formater', () => {
  it('finner fet og kursiv', () => {
    expect(formater('a **b** *c* d')).toEqual([{ tekst: 'a ' }, { tekst: 'b', fet: true }, { tekst: ' ' }, { tekst: 'c', kursiv: true }, { tekst: ' d' }])
    expect(rensFormat('**Hi** *there*')).toBe('Hi there')
  })
})

describe('normaliser og erRiktig', () => {
  it('ser bort fra store bokstaver, mellomrom og punktum til slutt', () => {
    expect(erRiktig('  We  decorate the Tree ', ['We decorate the tree.'])).toBe(true)
    expect(erRiktig('Does Santa read the letters', ['Does Santa read the letters?'])).toBe(true)
  })
  it('godtar typografiske apostrofer og alternativer', () => {
    expect(erRiktig('Santa doesn’t read the letters.', ["Santa doesn't read the letters."])).toBe(true)
    expect(erRiktig("'ll feel", ['will feel', "'ll feel"])).toBe(true)
  })
  it('tomt svar er aldri riktig', () => {
    expect(erRiktig('   ', ['x'])).toBe(false)
  })
  it('streng modus teller store bokstaver og tegn', () => {
    expect(erRiktig('merry christmas!', ['Merry Christmas!'], true)).toBe(false)
    expect(erRiktig('Merry Christmas', ['Merry Christmas!'], true)).toBe(false)
    expect(erRiktig(' Merry  Christmas ! ', ['Merry Christmas!'], true)).toBe(true)
    expect(normaliser('A ,b', true)).toBe('A, b')
  })
})

describe('luker', () => {
  it('deler opp tekst og luker', () => {
    expect(parseLuker('I {am} so {}!')).toEqual(['I ', { svar: ['am'] }, ' so ', { svar: [] }, '!'])
    expect(parseLuker('{will feel|’ll feel}')).toEqual([{ svar: ['will feel', '’ll feel'] }])
  })
  it('teller luker over flere linjer', () => {
    expect(alleLuker(['{a} {b}', 'x {}'])).toHaveLength(3)
  })
})

describe('merk', () => {
  it('lager trykkfelt for ord og grupper', () => {
    const biter = parseMerk('The [small|A] cat, [Hi guys!|x]')
    const felt = biter.filter((b) => b.trykkbar)
    expect(felt.map((b) => b.tekst)).toEqual(['The', 'small', 'cat', 'Hi guys!'])
    expect(felt.map((b) => (b.trykkbar ? b.fasit : null))).toEqual([null, 'A', null, 'x'])
  })
  it('kan dele i bokstaver', () => {
    expect(merkFelt(['[k|x]nee'], true)[0].map((f) => f.tekst).join('')).toBe('knee')
    expect(merkFelt(['[k|x]nee'], true)[0].filter((f) => f.fasit)).toHaveLength(1)
  })
  it('nummererer fortløpende over tekster', () => {
    const f = merkFelt(['a b', 'c'])
    expect(f.map((x) => x.length)).toEqual([2, 1])
  })
  it('går rundt kategoriene', () => {
    expect(nesteKategori(null, ['N', 'V'])).toBe('N')
    expect(nesteKategori('N', ['N', 'V'])).toBe('V')
    expect(nesteKategori('V', ['N', 'V'])).toBe(null)
  })
})
