import { describe, expect, it } from 'vitest'
import { innebygdeLister, kanVisesSomQr, lagElevSti } from './ordbingo'

describe('Ordbingo: QR-kapasitet', () => {
  it('støtter de innebygde listene', () => {
    for (const liste of innebygdeLister) {
      const sti = lagElevSti(liste.navn, 3, liste.par.map((par) => par.svar))
      expect(kanVisesSomQr('https://digitavla.netlify.app/#' + sti)).toBe(true)
    }
  })

  it('avviser lenker over grensen og teller UTF-8-byte, ikke tegn', () => {
    expect(kanVisesSomQr('x'.repeat(2953))).toBe(true)
    expect(kanVisesSomQr('x'.repeat(2954))).toBe(false)
    expect(kanVisesSomQr('x'.repeat(2951) + 'ø')).toBe(true)
    expect(kanVisesSomQr('x'.repeat(2952) + 'ø')).toBe(false)
  })
})
