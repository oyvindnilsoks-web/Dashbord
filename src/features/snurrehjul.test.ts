import { describe, expect, it } from 'vitest'
import { kortTekst, lesSporsmal, MAKS_SPORSMAL, parseSporsmal, rotasjonTil, segmentVed, STANDARD_SPORSMAL, velgSegment } from './snurrehjul'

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
