import { describe, expect, it } from 'vitest'
import { kodeLinjer } from './kode'
import { oppgaverPaaSiden, sider } from './innhold'

describe('kodeLinjer', () => {
  it('lager innrykk for hvis og for hver rad', () => {
    const l = kodeLinjer([['sett', 'sum', 0], ['for_rad', [['hvis', 'pris > 250', [['sett', 'antall', 'antall + 1']]]]], ['skriv', 'sum']])
    expect(l.map((x) => x.innrykk)).toEqual([0, 0, 1, 2, 0])
    expect(l[2].html).toBe('hvis pris &gt; 250:')
  })
  it('alle programmer i heftet kan vises', () => {
    for (const s of sider) for (const o of oppgaverPaaSiden(s)) if (o.type === 'program') for (const it of o.items) expect(kodeLinjer(it.prog).length, o.id).toBeGreaterThan(0)
  })
})
