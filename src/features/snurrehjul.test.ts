import { describe, expect, it } from 'vitest'
import { DILEMMAER_NORSK } from './dilemmaerNorsk'
import { delValg, dilemmaPaa, hjulTekst, kortTekst, nyttUtvalg, WOULD_YOU_RATHER_BANK, lesSporsmal, MAKS_SPORSMAL, parseSporsmal, rotasjonTil, segmentVed, STANDARD_SPORSMAL, STANDARD_WOULD_YOU_RATHER, velgSegment } from './snurrehjul'

function fastRng(frø = 1) {
  let s = frø
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

describe('parseSporsmal', () => {
  it('leser én per linje og fjerner punkttegn, tomme linjer og dubletter', () => {
    expect(parseSporsmal('* Tell us about food.\n\n- What is your name?\n1. Count to ten!\n* tell us about food.')).toEqual([
      'Tell us about food.',
      'What is your name?',
      'Count to ten!',
    ])
  })
  it('har et tak', () => {
    const mange = Array.from({ length: 40 }, (_, i) => `Question ${i}`).join('\n')
    expect(parseSporsmal(mange)).toHaveLength(MAKS_SPORSMAL)
  })
})

describe('lesSporsmal', () => {
  it('faller tilbake til standardlista ved tull eller for kort liste', () => {
    expect(lesSporsmal('tull')).toEqual(STANDARD_SPORSMAL)
    expect(lesSporsmal(['Bare ett'])).toEqual(STANDARD_SPORSMAL)
    expect(lesSporsmal(['A?', 'B?', 3])).toEqual(['A?', 'B?'])
  })
})

describe('velgSegment', () => {
  it('gir alle spørsmålene én gang før noen gjentas', () => {
    const rng = fastRng()
    let brukt: number[] = []
    const sett = new Set<number>()
    for (let i = 0; i < 12; i++) {
      const r = velgSegment(12, brukt, rng)
      sett.add(r.indeks)
      brukt = r.brukt
    }
    expect(sett.size).toBe(12)
    expect(velgSegment(12, brukt, rng).brukt).toHaveLength(1)
  })
  it('tåler at lista er blitt kortere', () => {
    const r = velgSegment(3, [5, 7, 0, 1], fastRng())
    expect(r.indeks).toBe(2)
  })
})

describe('rotasjonTil', () => {
  it('stopper på riktig segment, går fremover og tar minst fem runder', () => {
    const rng = fastRng(7)
    let naa = 0
    for (const antall of [2, 5, 12, 24]) {
      for (let indeks = 0; indeks < antall; indeks++) {
        const ny = rotasjonTil(naa, indeks, antall, 5, rng)
        expect(segmentVed(ny, antall)).toBe(indeks)
        expect(ny - naa).toBeGreaterThanOrEqual(5 * 360)
        expect(ny - naa).toBeLessThan(6 * 360)
        naa = ny
      }
    }
  })
})

describe('kortTekst', () => {
  it('forkorter lange spørsmål med …', () => {
    expect(kortTekst('Kort')).toBe('Kort')
    expect(kortTekst('What do you want to be when you grow up?', 20)).toBe('What do you want to…')
  })
})

describe('Would You Rather', () => {
  it('deler spørsmålet i to valg', () => {
    expect(delValg('Would you rather be able to fly or be invisible?')).toEqual(['be able to fly', 'be invisible'])
    expect(delValg('cats or dogs')).toEqual(['cats', 'dogs'])
    expect(delValg('Would you rather eat cake, or eat ice cream or chips?')).toEqual(['eat cake, or eat ice cream', 'chips'])
    expect(delValg('Tell us about your day.')).toBeNull()
  })
  it('alle standardspørsmålene har to valg', () => {
    for (const s of STANDARD_WOULD_YOU_RATHER) expect(delValg(s)).not.toBeNull()
  })
  it('hjulteksten dropper «Would you rather»', () => {
    expect(hjulTekst('Would you rather be able to fly or be invisible?')).toBe('Be able to fly or be invisible')
    expect(hjulTekst('Tell us about food.')).toBe('Tell us about food.')
  })
  it('lesSporsmal bruker riktig standardliste', () => {
    expect(lesSporsmal(null, STANDARD_WOULD_YOU_RATHER)).toEqual(STANDARD_WOULD_YOU_RATHER)
  })
})

describe('dilemmabanken', () => {
  it('har mange unike dilemmaer, alle med to valg og ikke for lange', () => {
    expect(WOULD_YOU_RATHER_BANK.length).toBeGreaterThanOrEqual(60)
    expect(new Set(WOULD_YOU_RATHER_BANK.map((s) => s.toLowerCase())).size).toBe(WOULD_YOU_RATHER_BANK.length)
    for (const s of WOULD_YOU_RATHER_BANK) {
      expect(delValg(s), s).not.toBeNull()
      expect(s.length, s).toBeLessThanOrEqual(110)
    }
  })
  it('nyttUtvalg gir 12 nye uten dubletter og unngår dem som står på hjulet', () => {
    const naa = STANDARD_WOULD_YOU_RATHER
    const ut = nyttUtvalg(WOULD_YOU_RATHER_BANK, naa, 12, fastRng(3))
    expect(ut).toHaveLength(12)
    expect(new Set(ut).size).toBe(12)
    for (const s of ut) expect(naa).not.toContain(s)
  })
  it('fyller opp med gamle når banken er liten', () => {
    const ut = nyttUtvalg(['a or b', 'c or d', 'e or f'], ['a or b', 'c or d'], 3, fastRng())
    expect(ut[0]).toBe('e or f')
    expect(ut).toHaveLength(3)
  })
})

describe('norske dilemmaer', () => {
  it('alle dilemmaene i banken har norsk oversettelse med to valg', () => {
    for (const s of WOULD_YOU_RATHER_BANK) {
      const no = DILEMMAER_NORSK[s]
      expect(no, s).toBeDefined()
      expect(no.startsWith('Ville du heller '), no).toBe(true)
      expect(delValg(no, 'no'), no).not.toBeNull()
    }
    // Ingen foreldreløse oversettelser (skrivefeil i nøkkelen).
    for (const k of Object.keys(DILEMMAER_NORSK)) expect(WOULD_YOU_RATHER_BANK, k).toContain(k)
  })
  it('deler og forkorter på norsk', () => {
    expect(delValg('Ville du heller kunne fly eller være usynlig?', 'no')).toEqual(['kunne fly', 'være usynlig'])
    expect(hjulTekst('Ville du heller kunne fly eller være usynlig?', 'no')).toBe('Kunne fly eller være usynlig')
  })
  it('dilemmaPaa faller tilbake til engelsk for egne spørsmål', () => {
    expect(dilemmaPaa('Would you rather be able to fly or be invisible?', 'no')).toEqual({ tekst: 'Ville du heller kunne fly eller være usynlig?', sprak: 'no' })
    expect(dilemmaPaa('cats or dogs', 'no')).toEqual({ tekst: 'cats or dogs', sprak: 'en' })
    expect(dilemmaPaa('Would you rather be able to fly or be invisible?', 'en').sprak).toBe('en')
  })
})
