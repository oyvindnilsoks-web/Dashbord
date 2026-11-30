import { describe, expect, it } from 'vitest'
import { besokSti, skalTelle } from './besok'

describe('besokSti', () => {
  it('sender bare appnavnet', () => {
    expect(besokSti('')).toBe('/')
    expect(besokSti('#sjakk')).toBe('/sjakk')
    expect(besokSti('#/Timer')).toBe('/timer')
    expect(besokSti('#om/sjakk')).toBe('/om/sjakk')
    expect(besokSti('#om/<x>')).toBe('/om')
  })
  it('tar aldri med elevdata fra adressen', () => {
    const sti = besokSti('#ordbingo/elev/4/Dyr%20p%C3%A5%20engelsk/dog%0Acat%0AKari')
    expect(sti).toBe('/ordbingo/elev')
    expect(sti).not.toMatch(/dog|Kari|Dyr/)
    expect(besokSti('#aktivitetshefte/oppgave/12')).toBe('/aktivitetshefte')
  })
  it('avviser rare tegn', () => {
    expect(besokSti('#<script>')).toBe('/')
  })
})

describe('skalTelle', () => {
  it('teller bare den publiserte siden', () => {
    expect(skalTelle('digitavla.netlify.app')).toBe(true)
    expect(skalTelle('deploy-preview-9--digitavla.netlify.app')).toBe(false)
    expect(skalTelle('localhost')).toBe(false)
  })
})
