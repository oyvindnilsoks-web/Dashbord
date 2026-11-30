import { describe, expect, it } from 'vitest'
import { KORT_BAKGRUNN, kontrast, PAL, PAPIR, TONER } from './farger'

describe('kontrast', () => {
  it('regner som WCAG', () => {
    expect(kontrast('#000000', '#ffffff')).toBeCloseTo(21, 0)
    expect(kontrast('#ffffff', '#ffffff')).toBeCloseTo(1, 5)
  })
  it('tekstfargene har minst 4,5:1 mot kortene og mot Tavlas mørke bunn', () => {
    for (const [navn, t] of Object.entries(TONER)) {
      expect(kontrast(t.tekst, KORT_BAKGRUNN), `${navn} på kort`).toBeGreaterThanOrEqual(4.5)
      expect(kontrast(t.tekst, '#11151c'), `${navn} på bunn`).toBeGreaterThanOrEqual(4.5)
    }
    expect(kontrast('#f3f5f8', KORT_BAKGRUNN)).toBeGreaterThanOrEqual(4.5)
    expect(kontrast('#B6C6CC', KORT_BAKGRUNN)).toBeGreaterThanOrEqual(4.5)
  })
  it('tekst på heftets fyllfarger har minst 4,5:1', () => {
    for (const [navn, t] of Object.entries(TONER)) expect(kontrast(t.paaFyll, t.fyll), navn).toBeGreaterThanOrEqual(4.5)
  })
  it('tekst på papirflatene (diagrammer og brett) har minst 4,5:1', () => {
    const par: [string, string][] = [
      [PAL.blekk, PAPIR],
      [PAL.dempet, PAPIR],
      [PAL.dempet, PAL.petrol_l],
      [PAL.dempet, PAL.korall_l],
      [PAL.dempet, PAL.sennep_l],
      [PAL.korall_t, PAL.korall_l],
      [PAL.korall_t, PAPIR],
      [PAL.sennep_t, PAL.sennep_l],
      [PAL.sennep_t, PAPIR],
      [PAL.blekk, PAL.petrol_l],
      [PAL.blekk, PAL.sennep_l],
    ]
    for (const [a, b] of par) expect(kontrast(a, b), `${a} på ${b}`).toBeGreaterThanOrEqual(4.5)
    for (const t of Object.values(TONER)) expect(kontrast(t.paaLys, t.lys)).toBeGreaterThanOrEqual(4.5)
  })
})
