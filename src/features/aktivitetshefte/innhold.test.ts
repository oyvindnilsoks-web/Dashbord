import { describe, expect, it } from 'vitest'
import { seksjoner, sider } from './innhold'
import { puslespill } from './puslespill'
import { alleLuker, merkFelt } from './tekst'
import type { Blokk, Oppgave } from './typer'

const alleOppgaver = sider.flatMap((s) => s.oppgaver.map((o) => ({ s, o })))
// Filene i public/ (Vite lister dem uten å laste dem)
const filer = new Set(Object.keys(import.meta.glob('../../../public/aktivitetshefte/*', { query: '?url' })).map((f) => f.replace('../../../public', '')))
const finnes = (src: string) => filer.has(src)

describe('innholdet', () => {
  it('har unike side-id-er og oppgave-id-er', () => {
    expect(new Set(sider.map((s) => s.id)).size).toBe(sider.length)
    for (const s of sider) expect(new Set(s.oppgaver.map((o) => o.id)).size, s.id).toBe(s.oppgaver.length)
  })
  it('bruker bare kjente seksjoner, i bokas rekkefølge', () => {
    const rekke = seksjoner.map((x) => x.id)
    const brukt = sider.map((s) => rekke.indexOf(s.seksjon))
    expect(brukt.every((i) => i >= 0)).toBe(true)
    expect(brukt).toEqual([...brukt].sort((a, b) => a - b))
  })
  it('har ikke med Snøfall-innhold (det hører til andre hefter)', () => {
    expect(JSON.stringify(sider).toLowerCase()).not.toMatch(/snowfall|snøfall/)
  })
  it('har gyldige fasiter for lukkede oppgaver', () => {
    const sjekk = (o: Oppgave, sted: string) => {
      switch (o.type) {
        case 'par':
          expect(o.venstre.length, sted).toBe(o.svar.length)
          expect([...o.svar].sort(), sted).toEqual(o.hoyre.map((_, i) => i))
          break
        case 'sorter':
          expect(o.ord.length, sted).toBe(o.svar.length)
          expect(o.svar.every((x) => x >= 0 && x < o.kolonner.length), sted).toBe(true)
          break
        case 'nummerer':
          expect([...o.svar].sort(), sted).toEqual(o.linjer.map((_, i) => i + 1))
          break
        case 'valg':
          for (const q of o.sporsmal) if (q.svar !== undefined) expect(q.svar < q.alternativer.length, sted).toBe(true)
          break
        case 'merk': {
          const koder = o.kategorier.map((k) => k.kode)
          const felt = merkFelt(o.tekster, o.bokstaver).flat()
          expect(felt.some((f) => f.fasit), sted).toBe(true)
          for (const f of felt) if (f.fasit) expect(koder, sted).toContain(f.fasit)
          break
        }
        case 'luker':
          if (o.bilder) expect(o.bilder.length, sted).toBe(o.linjer.length)
          expect(alleLuker(o.linjer).length, sted).toBeGreaterThan(0)
          break
        case 'kryssord':
          expect(puslespill.kryssord[sted.split('.')[0]], sted).toBeDefined()
          break
        case 'ordjakt':
          expect(puslespill.ordjakt[sted.split('.')[0]], sted).toBeDefined()
          break
        case 'bingo':
          expect(o.ruter).toHaveLength(25)
          expect(o.ruter[12]).toBe('FREE')
          break
      }
    }
    for (const { s, o } of alleOppgaver) sjekk(o, `${s.id}.${o.id}`)
  })
  it('viser bare bilder som finnes', () => {
    const bilder: string[] = seksjoner.flatMap((s) => (s.bilde ? [s.bilde] : []))
    const blokkBilder = (b: Blokk[] = []) => b.flatMap((x) => (x.type === 'bilde' ? [x.src] : []))
    for (const s of sider) {
      bilder.push(...blokkBilder(s.intro))
      for (const o of s.oppgaver) {
        bilder.push(...blokkBilder(o.blokker))
        if (o.type === 'fargelegg') bilder.push(o.bilde)
        if (o.type === 'ordjakt' && o.bilde) bilder.push(o.bilde)
        if (o.type === 'luker' && o.bilder) bilder.push(...o.bilder.map((b) => b.src))
      }
    }
    for (const b of bilder) expect(finnes(b), b).toBe(true)
  })
  it('lytte-lenkene peker på kjente ankre', () => {
    const ankre = sider.flatMap((s) => s.oppgaver.flatMap((o) => (o.blokker ?? []).flatMap((b) => (b.type === 'lesetekst' && b.lytt ? [b.lytt] : []))))
    expect(ankre.sort()).toEqual(['bonfire', 'bottle', 'christmas', 'pip', 'truce'])
  })
  it('har puslespill for alle kryssord- og ordjaktsider', () => {
    const kryss = alleOppgaver.filter(({ o }) => o.type === 'kryssord').map(({ s }) => s.id).sort()
    const jakt = alleOppgaver.filter(({ o }) => o.type === 'ordjakt').map(({ s }) => s.id).sort()
    expect(kryss).toEqual(Object.keys(puslespill.kryssord).sort())
    expect(jakt).toEqual(Object.keys(puslespill.ordjakt).sort())
  })
})

describe('lyd på siden', () => {
  it('alle lesetekster med «lytt» har en lydfil', async () => {
    const { lydfil } = await import('./innhold')
    const lytt = JSON.stringify(sider).match(/"lytt":"([a-z_]+)"/g)?.map((x) => x.split('"')[3]) ?? []
    expect(lytt.length).toBe(5)
    for (const l of lytt) expect(lydfil(l), l).toMatch(/^\/aktivitetshefte\/lyd\/[a-z]+\.mp3$/)
  })
})
