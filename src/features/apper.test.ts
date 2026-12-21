import { describe, expect, it } from 'vitest'
import register from '../data/apper.json'
import { apneUrl, filtrerApper, qrUrl, hilsen, passerTrinn, sorterApper, validerManifest, validerRegister, visKortlenke, type TavlaApp } from './apper'

const apper = register as TavlaApp[]

describe('registeret', () => {
  it('er gyldig', () => {
    expect(validerRegister(register)).toEqual([])
  })
})

describe('validerManifest', () => {
  it('krever url for apper som ikke er idéer', () => {
    const m = { ...apper[0], url: undefined }
    expect(validerManifest(m)).toContain('«url» mangler (påkrevd unntatt for idéer og interne verktøy)')
  })
  it('avviser ugyldig id', () => {
    expect(validerManifest({ ...apper[0], id: 'Gloser Mester' }).length).toBeGreaterThan(0)
  })
  it('oppdager doble id-er', () => {
    expect(validerRegister([apper[0], apper[0]])).toContain('glosemester: id-en er brukt flere ganger')
  })
})

describe('passerTrinn', () => {
  it('forstår intervaller og enkelttrinn', () => {
    expect(passerTrinn('5–10', 7)).toBe(true)
    expect(passerTrinn('5–10', 4)).toBe(false)
    expect(passerTrinn('7', 7)).toBe(true)
  })
})

describe('filtrerApper', () => {
  it('tomt søk gir alle, live først', () => {
    const r = filtrerApper(apper, '  ')
    expect(r).toHaveLength(apper.length)
    expect(r[0].status).toBe('live')
    const rang = { live: 0, dev: 1, idea: 2 }
    const ranger = r.map((a) => rang[a.status])
    expect(ranger).toEqual([...ranger].sort((x, y) => x - y))
  })
  it('kombinerer fag og trinn', () => {
    const ider = filtrerApper(apper, 'engelsk 7.').map((a) => a.id)
    expect(ider).toContain('tribes')
    expect(ider).toContain('impostor')
    expect(ider).not.toContain('pokejakt')
  })
  it('er ufølsom for store bokstaver', () => {
    expect(filtrerApper(apper, 'POKE').map((a) => a.id)).toEqual(['pokejakt'])
  })
})

describe('sorterApper', () => {
  it('endrer ikke originalen', () => {
    const kopi = [...apper]
    sorterApper(apper)
    expect(apper).toEqual(kopi)
  })
})

describe('hilsen', () => {
  it('følger tiden på døgnet', () => {
    expect(hilsen(8)).toBe('God morgen')
    expect(hilsen(12)).toBe('God dag')
    expect(hilsen(20)).toBe('God kveld')
  })
})

describe('adresser', () => {
  const timer = apper.find((a) => a.id === 'timer')!
  const bingo = apper.find((a) => a.id === 'ordbingo')!
  const poke = apper.find((a) => a.id === 'pokejakt')!
  it('åpner interne verktøy med hash', () => {
    expect(apneUrl(timer)).toBe('#timer')
    expect(apneUrl(poke)).toBe('https://pokejakt.netlify.app')
  })
  it('lager QR-adresse mot riktig side', () => {
    expect(qrUrl(bingo, 'https://tavla.netlify.app')).toBe('https://tavla.netlify.app/#ordbingo')
    expect(qrUrl(poke, 'https://tavla.netlify.app')).toBe('https://pokejakt.netlify.app/')
  })
  it('avviser url på interne verktøy', () => {
    expect(validerManifest({ ...timer, url: 'https://x.no' })).toContain('Interne verktøy skal ikke ha «url»')
  })
})

describe('kortlenke', () => {
  // Et internt verktøy med kortlenke og elevside (slik heftene var satt opp)
  const app = { ...apper.find((a) => a.id === 'timer')!, id: 'aktivitetshefte', kortlenke: 'https://bit.ly/4AZjAkT', elevUrl: '#aktivitetshefte' }
  it('viser kortlenken uten https://', () => {
    expect(visKortlenke(app)).toMatch(/^bit\.ly\//)
    expect(visKortlenke({ ...app, kortlenke: undefined })).toBeNull()
  })
  it('avviser kortlenke uten https://', () => {
    expect(validerManifest({ ...app, kortlenke: 'bit.ly/x' })).toContain('«kortlenke» må starte med https://')
  })
  it('aktivitetsheftet har QR til elevsiden', () => {
    expect(qrUrl(app, 'https://digitavla.netlify.app')).toBe('https://digitavla.netlify.app/#aktivitetshefte')
  })
})

describe('Les mer', () => {
  it('alle apper har beskrivelse og skjermbilder som finnes', () => {
    const filer = Object.keys(import.meta.glob('../../public/skjermbilder/*.webp')).map((f) => f.replace('../../public', ''))
    for (const a of apper) {
      expect(a.lesMer, a.id).toBeDefined()
      for (const b of a.lesMer!.skjermbilder) expect(filer, b.bilde).toContain(b.bilde)
    }
  })
  it('videoer i lesMer finnes i public/video', () => {
    const filer = Object.keys(import.meta.glob('../../public/video/*')).map((f) => f.replace('../../public', ''))
    for (const a of apper) if (a.lesMer?.video) {
      expect(filer, a.id).toContain(a.lesMer.video.fil)
      expect(filer, a.id).toContain(a.lesMer.video.plakat)
    }
  })
  it('avviser ugyldig lesMer', () => {
    expect(validerManifest({ ...apper[0], lesMer: { ingress: '', bruk: [], skjermbilder: [{ bilde: 'x.png', tekst: '' }] } }).length).toBeGreaterThanOrEqual(3)
  })
})
