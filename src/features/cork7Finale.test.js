// Tester for finaleboardet til Cork7 (public/highscore/finale-logikk.js).
import { describe, expect, it } from 'vitest'
import { angreKjoring, hendelse, leggTilKjoring, nesteIBakken, normaliserFinale, stilling, tomFinale, trekkFinalister } from '../../public/highscore/finale-logikk.js'

const elever = [
  { id: 'a', name: 'Ada', className: '7A', score: 500 },
  { id: 'b', name: 'Bo', className: '7B', score: 900 },
  { id: 'c', name: 'Cia', className: '7C', score: 700 },
  { id: 'd', name: 'Dan', className: '7D', score: 300 },
  { id: 'e', name: 'Eli', className: '7A', score: 800 },
]
const finale = () => ({ ...tomFinale(), fase: 'live', finalister: trekkFinalister(elever) })

describe('Cork7-finalen', () => {
  it('trekker de fire beste, beste først', () => {
    expect(trekkFinalister(elever).map((x) => x.id)).toEqual(['b', 'e', 'c', 'a'])
    expect(trekkFinalister(elever)[0].kvalik).toBe(900)
  })

  it('rydder ugyldige data', () => {
    const f = normaliserFinale({ fase: 'tull', finalister: [{ id: 'x', name: 'X' }, null], kjoringer: { x: [10, 'tull', -1] }, naa: 'ukjent', antall: 99 })
    expect(f.fase).toBe('venter')
    expect(f.kjoringer.x).toEqual([10])
    expect(f.naa).toBeNull()
    expect(f.antall).toBe(5)
  })

  it('uten kjøringer står finalistene i kvalikrekkefølge', () => {
    expect(stilling(finale()).map((r) => r.id)).toEqual(['b', 'e', 'c', 'a'])
  })

  it('beste kjøring teller, og nest beste avgjør ved likt', () => {
    let f = finale()
    f = leggTilKjoring(f, 'a', 1000).finale
    f = leggTilKjoring(f, 'c', 1000).finale
    f = leggTilKjoring(f, 'c', 400).finale
    f = leggTilKjoring(f, 'b', 200).finale
    const s = stilling(f)
    expect(s.map((r) => r.id)).toEqual(['c', 'a', 'b', 'e'])
    expect(s[0].beste).toBe(1000)
    expect(s[3].beste).toBeNull()
  })

  it('stopper ved maks antall kjøringer og velger neste i bakken', () => {
    let f = { ...finale(), antall: 1 }
    const r = leggTilKjoring(f, 'a', 10)
    expect(r.ok).toBe(true)
    f = r.finale
    expect(f.naa).toBe('c') // startrekkefølge: 4. seed (a), 3. seed (c), 2. seed (e), 1. seed (b)
    expect(leggTilKjoring(f, 'a', 20)).toEqual({ ok: false, feil: 'ferdig' })
    expect(leggTilKjoring(f, 'zz', 20).ok).toBe(false)
    expect(nesteIBakken(finale(), null)).toBe('a')
  })

  it('angre fjerner siste kjøring', () => {
    let f = leggTilKjoring(finale(), 'a', 10).finale
    f = angreKjoring(f, 'a')
    expect(f.kjoringer.a).toEqual([])
    expect(f.naa).toBe('a')
  })

  it('melder ny leder og forbedring', () => {
    const f0 = finale()
    const f1 = leggTilKjoring(f0, 'a', 100).finale
    expect(hendelse(f0, f1)).toMatchObject({ id: 'a', poeng: 100, nyLeder: true, forbedret: true })
    const f2 = leggTilKjoring(f1, 'c', 50).finale
    expect(hendelse(f1, f2)).toMatchObject({ id: 'c', nyLeder: false, plass: 2 })
    const f3 = leggTilKjoring(f2, 'a', 200).finale
    expect(hendelse(f2, f3)).toMatchObject({ id: 'a', nyLeder: false, forbedret: true })
    expect(hendelse(f3, f3)).toBeNull()
  })
})
