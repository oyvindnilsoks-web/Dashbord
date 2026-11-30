import { describe, expect, it } from 'vitest'
import { puslespill } from './puslespill'
import { flytt, kryssordFerdig, lagRutenett, lostOrd, nesteRute, ordGjennom, rettKryssord } from './kryssord'
import { bokstaverPaaLinje, finnOrd, funnetRuter, linjeMellom } from './ordjakt'

const k = puslespill.kryssord['cw-xmas']

/** Alle sammenhengende løp (≥ 2 bokstaver) vannrett og loddrett. */
function lop(data: typeof k): string[] {
  const g = lagRutenett(data)
  const ut: string[] = []
  const les = (idx: number[]) => {
    let ord = ''
    for (const i of [...idx, -1]) {
      if (i >= 0 && g[i]) ord += g[i]!.bokstav
      else {
        if (ord.length > 1) ut.push(ord)
        ord = ''
      }
    }
  }
  for (let r = 0; r < data.rader; r++) les(Array.from({ length: data.kolonner }, (_, c) => r * data.kolonner + c))
  for (let c = 0; c < data.kolonner; c++) les(Array.from({ length: data.rader }, (_, r) => r * data.kolonner + c))
  return ut.sort()
}

describe('kryssordene fra boka', () => {
  it('har bare ordene sine som løp, og nummer der ordene starter', () => {
    for (const [id, data] of Object.entries(puslespill.kryssord)) {
      expect(lop(data), id).toEqual(data.ord.map((o) => o.ord).sort())
      const g = lagRutenett(data)
      for (const o of data.ord) expect(g[o.rad * data.kolonner + o.kol]?.nr, `${id} ${o.ord}`).toBe(o.nr)
    }
  })
})

describe('kryssord-logikk', () => {
  const g = lagRutenett(k)
  const fasit = g.map((r) => r?.bokstav ?? '')
  it('retter rute for rute', () => {
    const svar = [...fasit]
    const forste = g.findIndex(Boolean)
    svar[forste] = svar[forste] === 'A' ? 'B' : 'A'
    const r = rettKryssord(k, svar)
    expect(r[forste]).toBe(false)
    expect(r.filter((x) => x === true).length).toBe(g.filter(Boolean).length - 1)
    expect(kryssordFerdig(k, svar)).toBe(false)
    expect(kryssordFerdig(k, fasit.map((x) => x.toLowerCase()))).toBe(true)
    expect(rettKryssord(k, [])[forste]).toBe(null)
  })
  it('hopper til neste bokstav i ordet og stopper på siste', () => {
    const o = k.ord.find((x) => x.retning === 'vannrett')!
    const start = o.rad * k.kolonner + o.kol
    expect(nesteRute(k, start, 'vannrett')).toBe(start + 1)
    expect(nesteRute(k, start + o.ord.length - 1, 'vannrett')).toBe(null)
    expect(ordGjennom(k, start, 'vannrett')?.ord).toBe(o.ord)
  })
  it('piltaster går til nærmeste rute', () => {
    const o = k.ord.find((x) => x.retning === 'vannrett')!
    const start = o.rad * k.kolonner + o.kol
    expect(flytt(k, start, 0, 1)).toBe(start + 1)
    expect(flytt(k, start, 0, -1 * (o.kol + 1))).toBe(start)
  })
  it('finner løste ord', () => {
    expect(lostOrd(k, fasit).size).toBe(k.ord.length)
    expect(lostOrd(k, []).size).toBe(0)
  })
})

describe('ordjaktene fra boka', () => {
  it('har hvert ord nøyaktig én gang i alle åtte retninger', () => {
    const retninger = [[0, 1], [1, 0], [1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1], [-1, 1]]
    for (const [id, d] of Object.entries(puslespill.ordjakt)) {
      for (const o of d.ord) {
        let antall = 0
        for (let r = 0; r < d.storrelse; r++)
          for (let c = 0; c < d.storrelse; c++)
            for (const [dr, dc] of retninger) {
              let ok = true
              for (let i = 0; i < o.ord.length && ok; i++) ok = d.rutenett[r + dr * i]?.[c + dc * i] === o.ord[i]
              if (ok) antall++
            }
        expect(antall, `${id}: ${o.ord}`).toBe(1)
        expect(bokstaverPaaLinje(d, o.ruter)).toBe(o.ord)
      }
    }
  })
})

describe('ordjakt-logikk', () => {
  const d = puslespill.ordjakt['ch-ws']
  it('lager bare rette linjer', () => {
    expect(linjeMellom([0, 0], [2, 2])).toEqual([[0, 0], [1, 1], [2, 2]])
    expect(linjeMellom([0, 0], [0, 3])).toHaveLength(4)
    expect(linjeMellom([0, 0], [1, 2])).toBe(null)
  })
  it('finner ord forlengs og baklengs', () => {
    for (const o of d.ord) {
      const a = o.ruter[0]
      const b = o.ruter[o.ruter.length - 1]
      expect(finnOrd(d, a, b)).toBe(o.ord)
      expect(finnOrd(d, b, a)).toBe(o.ord)
    }
  })
  it('gir null for linjer som ikke er et ord', () => {
    expect(finnOrd(d, [0, 0], [0, 1])).toBe(null)
    expect(finnOrd(d, [0, 0], [0, 0])).toBe(null)
  })
  it('markerer ruter for funnede ord', () => {
    expect(funnetRuter(d, [d.ord[0].ord]).size).toBe(d.ord[0].ruter.length)
  })
})
