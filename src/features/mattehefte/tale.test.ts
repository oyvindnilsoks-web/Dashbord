import { describe, expect, it } from 'vitest'
import { oppgaverPaaSiden, sider } from './innhold'
import { delISetninger, harLangTekst, lytteTekst, tilTale, velgStemme } from './tale'

describe('tilTale', () => {
  it('leser regnetegn og brøker høyt på norsk', () => {
    expect(tilTale('−7 + 3')).toBe('minus 7 pluss 3')
    expect(tilTale('3 · 4')).toBe('3 ganger 4')
    expect(tilTale('12 : 4')).toBe('12 delt på 4')
    expect(tilTale('<span class="fr"><i>3</i><b>5</b></span> av 20')).toBe('3 over 5 av 20')
    expect(tilTale('25 % av 80 kr')).toBe('25 prosent av 80 kroner')
    expect(tilTale('x ≤ 5')).toBe('x mindre enn eller lik 5')
  })
  it('lar kolon i vanlig tekst være i fred', () => {
    expect(tilTale('Svar: ti')).toBe('Svar: ti')
  })
})

describe('lytteTekst', () => {
  it('leser instruksjon og spørsmål, og tekstoppgaver har lyttknapp', () => {
    const o = oppgaverPaaSiden(sider.find((s) => s.id === 'ops6')!)[1]
    expect(o.type).toBe('word')
    const t = lytteTekst(o)
    expect(t).toContain('Skriv regnestykket og svaret')
    expect(t).toContain('348 pepperkaker')
    expect(harLangTekst(o)).toBe(true)
  })
  it('alle tekstoppgaver gir tekst uten HTML', () => {
    for (const s of sider) for (const o of oppgaverPaaSiden(s)) expect(lytteTekst(o), o.id).not.toMatch(/<|&lt;|&amp;/)
  })
})

describe('delISetninger', () => {
  it('deler ved punktum og lange setninger ved mellomrom', () => {
    expect(delISetninger('Én. To? Tre!')).toEqual(['Én.', 'To?', 'Tre!'])
    const lang = 'ord '.repeat(100).trim()
    expect(delISetninger(lang, 50).every((x) => x.length <= 50)).toBe(true)
  })
})

describe('velgStemme', () => {
  it('foretrekker nb-NO, deretter no, og gir null uten norsk stemme', () => {
    const v = [{ lang: 'en-US', name: 'a' }, { lang: 'no-NO', name: 'b' }, { lang: 'nb-NO', name: 'c', localService: true }]
    expect(velgStemme(v)?.name).toBe('c')
    expect(velgStemme(v.slice(0, 2))?.name).toBe('b')
    expect(velgStemme(v.slice(0, 1))).toBeNull()
    expect(velgStemme([])).toBeNull()
  })
})
