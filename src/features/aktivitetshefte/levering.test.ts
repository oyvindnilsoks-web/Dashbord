import { describe, expect, it } from 'vitest'
import { sider } from './innhold'
import { puslespill } from './puslespill'
import { medFlagg, medSvar, tomTilstand } from './tilstand'
import {
  fjernLevering, kodLevering, lagLevering, leggTilLevering, lesKlasseliste, lesLevering, leveringLenke, oppsummer, prosent, skrivesvarTekst, trekkUtKode, type Levering,
} from './levering'

const N = sider.filter((s) => s.oppgaver.length).length
const T0 = Date.UTC(2026, 10, 30, 9, 15)
const fullBok = (navn = 'Øyvind'): Levering => ({
  navn,
  tid: T0,
  sider: Array.from({ length: N }, (_, i) => ({ status: (i % 3) as 0 | 1 | 2, riktige: i % 7, totalt: (i % 7) + (i % 4) })),
})

describe('kode', () => {
  it('rundturer og er kompakt', () => {
    const l = fullBok()
    const kode = kodLevering(l, sider)
    expect(kode).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(kode.length).toBeLessThan(450)
    const r = lesLevering(kode, sider)
    expect(r).toEqual({ ok: true, verdi: l })
  })
  it('tåler æøå og lange navn', () => {
    const r = lesLevering(kodLevering({ ...fullBok('Åse-Marie Ølstad Bjørnsen Hammerfest'), navn: 'Åse-Marie Ølstad Bjørnsen Hammerfest' }, sider), sider)
    expect(r.ok && r.verdi.navn.length).toBeLessThanOrEqual(24)
  })
  it('avviser søppel uten å krasje', () => {
    for (const s of ['', 'x', '!!!', 'AAAA', 'æøå', '%%%', 'A'.repeat(5000), trekkUtKode('levering/')]) {
      const r = lesLevering(s, sider)
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.feil.length).toBeGreaterThan(5)
    }
  })
  it('avviser endret kode (sjekksum)', () => {
    const kode = kodLevering(fullBok(), sider)
    const i = Math.floor(kode.length / 2)
    const endret = kode.slice(0, i) + (kode[i] === 'A' ? 'B' : 'A') + kode.slice(i + 1)
    expect(lesLevering(endret, sider).ok).toBe(false)
    expect(lesLevering(kode.slice(0, -3), sider).ok).toBe(false)
    expect(lesLevering(kode + 'AA', sider).ok).toBe(false)
  })
  it('sjekker versjon og utgave', () => {
    const kode = kodLevering(fullBok(), sider)
    const annen = sider.slice(1)
    const r = lesLevering(kode, annen)
    expect(!r.ok && r.feil).toMatch(/utgave/)
    // Ny versjon: bytt første byte og regn ny sjekksum er ikke mulig utenfra; da avvises den som ugyldig
    expect(lesLevering('Ag' + kode.slice(2), sider).ok).toBe(false)
  })
})

describe('sammendrag', () => {
  it('beregnes fra tilstand', () => {
    const tom = lagLevering('Ola', T0, sider, tomTilstand(), puslespill)
    expect(tom.sider).toHaveLength(N)
    expect(tom.sider.every((s) => s.status === 0 && s.riktige === 0)).toBe(true)
    const side = sider.find((s) => s.oppgaver.some((o) => o.type === 'skriv'))!
    const o = side.oppgaver.find((x) => x.type === 'skriv')!
    const t = medFlagg(medSvar(tomTilstand(), `${side.id}.${o.id}`, 'Hello'), 'gjort', `${side.id}.${o.id}`, true)
    const l = lagLevering('Ola', T0 + 30_000, sider, t, puslespill)
    const idx = sider.filter((s) => s.oppgaver.length).findIndex((s) => s.id === side.id)
    expect(l.sider[idx].status).toBeGreaterThanOrEqual(1)
    expect(l.tid % 60000).toBe(0)
    expect(lesLevering(kodLevering(l, sider), sider)).toEqual({ ok: true, verdi: l })
  })
  it('oppsummerer per seksjon', () => {
    const o = oppsummer(fullBok(), sider)
    expect(o.sum.antall).toBe(N)
    expect(Object.values(o.perSeksjon).reduce((a, b) => a + b!.antall, 0)).toBe(N)
    expect(prosent({ riktige: 1, totalt: 3 })).toBe(33)
    expect(prosent({ riktige: 0, totalt: 0 })).toBeNull()
  })
  it('skrivesvar som ren tekst med navn, side og oppgave', () => {
    const side = sider.find((s) => s.oppgaver.some((o) => o.type === 'skriv'))!
    const o = side.oppgaver.find((x) => x.type === 'skriv')!
    const tekst = skrivesvarTekst('Ola', sider, medSvar(tomTilstand(), `${side.id}.${o.id}`, 'My text'))
    expect(tekst).toContain('Ola | ' + side.tittel)
    expect(tekst).toContain('My text')
    expect(skrivesvarTekst('Ola', sider, tomTilstand())).toBe('')
  })
})

describe('klasseliste', () => {
  const a = fullBok('Kari')
  it('legger til, erstatter med nyere og beholder ved eldre', () => {
    let { liste, utfall } = leggTilLevering([], a)
    expect(utfall).toBe('ny')
    const nyere = { ...a, navn: ' kari ', tid: a.tid + 60000 }
    ;({ liste, utfall } = leggTilLevering(liste, nyere))
    expect(utfall).toBe('erstattet')
    expect(liste).toHaveLength(1)
    expect(liste[0].tid).toBe(nyere.tid)
    ;({ liste, utfall } = leggTilLevering(liste, { ...a, tid: a.tid - 1 }))
    expect(utfall).toBe('beholdt')
    expect(liste[0].tid).toBe(nyere.tid)
  })
  it('sorterer på navn og fjerner én', () => {
    let l = leggTilLevering([], fullBok('Øystein')).liste
    l = leggTilLevering(l, fullBok('Anna')).liste
    l = leggTilLevering(l, fullBok('Bo')).liste
    expect(l.map((x) => x.navn)).toEqual(['Anna', 'Bo', 'Øystein'])
    expect(fjernLevering(l, 'bo').map((x) => x.navn)).toEqual(['Anna', 'Øystein'])
  })
  it('leser lagret liste defensivt', () => {
    expect(lesKlasseliste('tull', sider)).toEqual([])
    expect(lesKlasseliste([{ navn: 'x', tid: 1, sider: [] }, null, 5, fullBok('Ok')], sider).map((x) => x.navn)).toEqual(['Ok'])
    expect(lesKlasseliste(JSON.parse(JSON.stringify([a])), sider)).toEqual([a])
  })
})

describe('lenke', () => {
  it('trekker koden ut av lenke eller ren kode', () => {
    const kode = kodLevering(a(), sider)
    const lenke = leveringLenke('https://tavla.example/', kode)
    expect(lenke.length).toBeLessThan(600)
    expect(trekkUtKode(lenke)).toBe(kode)
    expect(trekkUtKode(`  ${kode}\n`)).toBe(kode)
  })
})
function a() { return fullBok('Kari') }
