// Tester for de nye oppgavetypene: regning med oppstilling, labyrinter, tall til tall, speiling og tegning, fargelegg og hjernetrim.
import { describe, expect, it } from 'vitest'
import { oppgaverPaaSiden, sider } from './innhold'
import { arithFasit, finnForskjell, forskjellSentre, formSvar, GRUNNSCENE, medForskjeller, multableFelt, senter } from './hjernetrim'
import { alleSirkelVeier, alleVeier, apneKanter, erGaaLabyrint, feilRute, lesVei, passerRegel, rettVei, sirkelVei, skrivVei, steg, trykkSteg, type GaaLabyrint, type Rute } from './labyrint'
import { antallFelter, fasitSvar, rett, type Oppgave } from './retting'
import {
  antallCeller,
  celleVerdi,
  fasitFarge,
  fasitStykker,
  grunnstykker,
  lesStykker,
  prikkEtiketter,
  prikkLinjer,
  prikker,
  rettFargeCelle,
  rettLinjer,
  skrivStykker,
  speil,
  speilLinjer,
  stykker,
  vekslStykke,
  type Linjestykke,
} from './tegning'
import type { Oppg } from './typer'

const alle = sider.flatMap((s) => oppgaverPaaSiden(s))
const av = <T extends Oppg['type']>(t: T) => alle.filter((o) => o.type === t) as unknown as Extract<Oppg, { type: T }>[]
const gaa = alle.filter((o): o is GaaLabyrint => erGaaLabyrint(o))

describe('regning med oppstilling (arith) og gangetabell', () => {
  it('svarene i alle arith-oppgaver er regnet riktig', () => {
    const ops = { '+': (a: number, b: number) => a + b, '-': (a: number, b: number) => a - b, '*': (a: number, b: number) => a * b, '/': (a: number, b: number) => a / b }
    for (const o of av('arith')) {
      if (o.mode === 'stack') for (const it of o.items) expect(ops[it.op](it.a, it.b), `${o.id} ${it.a}${it.op}${it.b}`).toBe(it.v)
      if (o.mode === 'div')
        for (const it of o.items) {
          expect(it.b * it.q + it.r, o.id).toBe(it.a)
          expect(it.r, o.id).toBeGreaterThanOrEqual(0)
          expect(it.r, o.id).toBeLessThan(it.b)
        }
      if (o.mode === 'gap')
        for (const it of o.items) {
          expect(it.terms.filter((t) => t === null), o.id).toHaveLength(1)
          const t = it.terms.map((x) => (x === null ? it.v : x))
          expect(ops[it.op](t[0], t[1]), `${o.id} ${t.join(it.op)}`).toBe(t[2])
        }
    }
  })
  it('rest-feltet er med bare der oppgaven ber om det', () => {
    for (const o of av('arith').filter((x) => x.mode === 'div')) expect(arithFasit(o).length).toBe(o.items.length * (o.rest ? 2 : 1))
  })
  it('gangetabellen: feltene er de ikke-oppgitte rutene, og fasit er rad · kolonne', () => {
    for (const o of av('multable')) {
      const f = multableFelt(o)
      expect(f.length).toBe(o.rows.length * o.cols.length - o.given.length)
      for (const x of f) expect(x.fasit).toBe(o.rows[x.i] * o.cols[x.j])
      const s = f.map((x) => String(x.fasit))
      expect(rett(o, s).every(Boolean)).toBe(true)
      expect(rett(o, s.map((x, i) => (i === 0 ? '999' : x))).filter((x) => !x)).toHaveLength(1)
    }
  })
  it('retter tall med komma, mellomrom og feil svar', () => {
    const o = av('arith').find((x) => x.mode === 'stack')!
    const f = arithFasit(o)
    expect(rett(o, f.map((x) => x.replace(/(\d)(?=(\d{3})+$)/g, '$1 '))).every(Boolean)).toBe(true)
    expect(rett(o, f.map((x) => String(Number(x) + 1))).some(Boolean)).toBe(false)
  })
})

describe('labyrinter', () => {
  it('rute- og matte-labyrinter har nøyaktig én vei, og den er fasiten', () => {
    expect(gaa).toHaveLength(4)
    for (const o of gaa) {
      const v = alleVeier(o)
      expect(v, o.id).toHaveLength(1)
      expect(v[0], o.id).toEqual(o.path)
    }
  })
  it('sirkellabyrinten har nøyaktig én vei fra ytterste ring til midten', () => {
    const o = av('maze_circle')[0]
    const v = alleSirkelVeier(o)
    expect(v).toHaveLength(1)
    expect(v[0]).toEqual(sirkelVei(o))
    expect(o.path[o.path.length - 1]).toEqual([-1, -1])
  })
  it('appen godtar bare denne ene veien: fasiten er riktig, avkortet eller omlagt vei er feil', () => {
    for (const o of gaa) {
      expect(rettVei(o, o.path), o.id).toBe(true)
      expect(rett(o, fasitSvar(o)), o.id).toEqual([true])
      expect(rettVei(o, o.path.slice(0, -1)), o.id).toBe(false)
      expect(rettVei(o, o.path.slice(1)), o.id).toBe(false)
      expect(rettVei(o, [...o.path].reverse()), o.id).toBe(false)
      expect(rett(o, undefined), o.id).toEqual([false])
    }
  })
  it('rutelabyrint: veggene stopper, én vei i grafen, startrute først', () => {
    const o = gaa.find((x) => x.type === 'maze_sq')!
    const apne = apneKanter(o)
    expect(steg(o, [], [3, 3], apne).avvist).toBe('start')
    let vei = steg(o, [], o.start, apne).vei
    expect(vei).toEqual([o.start])
    // første steg langs fasitveien er lov
    vei = steg(o, vei, o.path[1], apne).vei
    expect(vei).toHaveLength(2)
    // trykk på forrige rute angrer ett steg
    expect(steg(o, vei, o.path[0], apne).vei).toEqual([o.path[0]])
    // på skrå eller langt unna avvises
    expect(steg(o, vei, [o.path[1][0] + 5, o.path[1][1] + 5], apne).avvist).toBe('ikkeNabo')
    // en nabo uten åpning er en vegg (et sted langs veien finnes det en)
    const veggFinnes = o.path.some((p, i) =>
      ([[1, 0], [-1, 0], [0, 1], [0, -1]] as Rute[]).some(([dr, dc]) => steg(o, o.path.slice(0, i + 1), [p[0] + dr, p[1] + dc], apne).avvist === 'vegg'),
    )
    expect(veggFinnes).toBe(true)
  })
  it('et trykk langt unna på rett linje går gjennom rutene til første vegg', () => {
    const o = gaa.find((x) => x.type === 'maze_sq')!
    const apne = apneKanter(o)
    // finn første rette stykke av fasitveien (minst 3 ruter på rad)
    let i = 0
    while (i + 2 < o.path.length && !(o.path[i][0] === o.path[i + 1][0] && o.path[i + 1][0] === o.path[i + 2][0]) && !(o.path[i][1] === o.path[i + 1][1] && o.path[i + 1][1] === o.path[i + 2][1])) i++
    const start = o.path.slice(0, i + 1)
    const r = trykkSteg(o, start, o.path[i + 2], apne)
    expect(r.vei).toEqual(o.path.slice(0, i + 3))
  })
  it('matte-labyrinter: reglene (7-gangen, svar 24) gir veien, og feil rute på veien kan pekes ut', () => {
    for (const o of gaa.filter((x) => x.type === 'maze_math')) {
      for (const [r, c] of o.path) expect(passerRegel(o, r, c), `${o.id} ${r},${c}`).toBe(true)
      expect(feilRute(o, o.path)).toBeNull()
      // gå inn i en nabo som ikke passer: tillatt å gå, men «Sjekk» peker den ut
      const p = o.path[1]
      const ikke = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as Rute[]).map(([dr, dc]) => [p[0] + dr, p[1] + dc] as Rute).find((q) => q[0] >= 0 && q[1] >= 0 && q[0] < o.rows && q[1] < o.cols && !passerRegel(o, q[0], q[1]))!
      const s = steg(o, o.path.slice(0, 2), ikke)
      expect(s.avvist).toBeUndefined()
      expect(feilRute(o, s.vei)).toEqual(ikke)
      expect(rettVei(o, [...s.vei, ...o.path.slice(2)])).toBe(false)
    }
  })
  it('veien lagres som tekst og leses tilbake', () => {
    const o = gaa[0]
    expect(lesVei(skrivVei(o.path))).toEqual(o.path)
    expect(lesVei('')).toEqual([])
  })
})

describe('tall til tall (dots)', () => {
  const dots = av('dots')
  it('prikkene nummereres i rekkefølge gjennom alle streker, og tallene stemmer med typen', () => {
    expect(dots).toHaveLength(7)
    for (const o of dots) {
      const ps = prikker(o)
      expect(ps.length, o.id).toBe(o.vals.length)
      expect(ps.length, o.id).toBe(o.labels.length)
      ps.forEach((p, i) => {
        expect(p.k).toBe(i + 1)
        if (o.mode === 'count') expect(o.vals[i], `${o.id} #${i + 1}`).toBe(i + 1)
        if (o.mode === 'skip') expect(o.vals[i], `${o.id} #${i + 1}`).toBe(o.step * (i + 1))
        if (o.mode === 'calc') expect(o.vals[i], `${o.id} #${i + 1}`).toBe(i + 1)
      })
    }
  })
  it('hver prikk har sitt tall: ingen like tall, så rekkefølgen er entydig', () => {
    for (const o of dots) expect(new Set(o.vals).size, o.id).toBe(o.vals.length)
  })
  it('regnestykkene i calc-modus har svaret k (prikk k)', () => {
    for (const o of dots.filter((x) => x.mode === 'calc'))
      o.exprs!.forEach((e, i) => {
        const v = celleVerdi(e)
        expect(v, `${o.id} ${e}`).toBe(i + 1)
      })
  })
  it('streken tegnes etter hvert trykk, og lukkede streker kobles tilbake til start når de er ferdige', () => {
    const o = dots.find((x) => x.strokes.length > 1)!
    expect(prikkLinjer(o, 0)).toEqual([])
    expect(prikkLinjer(o, 1)).toEqual([])
    expect(prikkLinjer(o, 3)[0]).toHaveLength(3)
    const f = o.strokes[0].pts.length
    const ferdigFoerste = prikkLinjer(o, f)[0]
    expect(ferdigFoerste).toHaveLength(f + 1)
    expect(ferdigFoerste[0]).toEqual(ferdigFoerste[f])
    // streker kobles ikke til hverandre
    expect(prikkLinjer(o, f + 2)).toHaveLength(2)
  })
  it('retting: først riktig når alle prikkene er koblet i rekkefølge', () => {
    for (const o of dots) {
      expect(rett(o, [String(o.vals.length - 1)])).toEqual([false])
      expect(rett(o, [String(o.vals.length)])).toEqual([true])
      expect(rett(o, fasitSvar(o))).toEqual([true])
      expect(antallFelter(o)).toBe(1)
    }
  })
  it('hvert tall får en plass innenfor figuren, og det finnes like mange som prikker', () => {
    for (const o of dots) {
      const et = prikkEtiketter(o)
      expect(et).toHaveLength(o.vals.length)
      for (const e of et) {
        expect(e.x).toBeGreaterThan(-30)
        expect(e.x).toBeLessThan(o.px + 30)
      }
    }
  })
})

describe('speiling og tegning etter rutenett', () => {
  const speilOpp = av('mirror')
  const kopi = av('gridcopy')
  it('figuren ligger på én side av symmetrilinja, og speilbildet ligger innenfor rutenettet', () => {
    expect(speilOpp).toHaveLength(8)
    for (const o of speilOpp)
      for (const l of speilLinjer(o))
        for (const [x, y] of l.pts) {
          expect(x, o.id).toBeGreaterThanOrEqual(0)
          expect(x, o.id).toBeLessThanOrEqual(o.w)
          expect(y, o.id).toBeGreaterThanOrEqual(0)
          expect(y, o.id).toBeLessThanOrEqual(o.h)
        }
  })
  it('speiling: loddrett, vannrett og diagonal', () => {
    expect(speil([2, 3], { k: 'v', at: 6 })).toEqual([10, 3])
    expect(speil([2, 3], { k: 'h', at: 6 })).toEqual([2, 9])
    expect(speil([2, 3], { k: 'd' })).toEqual([3, 2])
  })
  it('fasiten godtas som riktig i appen, og tomt svar er feil', () => {
    for (const o of [...speilOpp, ...kopi]) {
      expect(rett(o, fasitSvar(o)), o.id).toEqual([true])
      expect(rett(o, undefined), o.id).toEqual([false])
      expect(rettLinjer(o, '').mangler, o.id).toBeGreaterThan(0)
    }
  })
  it('en strek for lite, en strek for mye eller en feilplassert strek gir feil', () => {
    for (const o of [speilOpp[0], kopi[0]]) {
      const f = fasitStykker(o)
      const uten = skrivStykker(f.slice(1))
      const r1 = rettLinjer(o, uten)
      expect(r1.riktig).toBe(false)
      expect(r1.mangler).toBeGreaterThan(0)
      const ekstra = skrivStykker([...f, [[0, 0], [1, 1]] as Linjestykke])
      expect(rettLinjer(o, ekstra).riktig).toBe(false)
      expect(rettLinjer(o, ekstra).feil.size).toBeGreaterThan(0)
    }
  })
  it('en lang strek og flere korte er det samme, og retning har ingen betydning', () => {
    const lang: Linjestykke = [[4, 0], [4, 3]]
    const deler: Linjestykke[] = [[[4, 1], [4, 0]], [[4, 1], [4, 2]], [[4, 3], [4, 2]]]
    expect([...grunnstykker(lang)].sort()).toEqual(deler.flatMap(grunnstykker).sort())
    expect(vekslStykke([lang], [[4, 3], [4, 0]])).toEqual([])
    expect(vekslStykke([], lang)).toEqual([lang])
  })
  it('det som allerede er tegnet i speilfiguren teller ikke med i elevens svar', () => {
    const o = speilOpp[0]
    const gitt = stykker(o.lines)
    expect(rett(o, [skrivStykker([...gitt, ...fasitStykker(o)])])).toEqual([true])
  })
  it('streker lagres som tekst og leses tilbake', () => {
    const s: Linjestykke[] = [[[0, 1], [2, 3]], [[5, 5], [5, 0]]]
    expect(lesStykker(skrivStykker(s))).toEqual(s)
    expect(lesStykker('')).toEqual([])
  })
})

describe('fargelegg etter svar (colorcode)', () => {
  const farger = av('colorcode')
  it('hver rute regnes ut til tallet til fargen i bildet', () => {
    expect(farger).toHaveLength(3)
    for (const o of farger)
      o.pic.forEach((rad, r) =>
        [...rad].forEach((k, c) => {
          const lg = o.legend.find((l) => l.key === k)!
          expect(celleVerdi(o.cells[r][c]), `${o.id} ${r},${c}`).toBe(lg.v)
        }),
      )
  })
  it('hvert tall i fargekoden hører til én farge', () => {
    for (const o of farger) expect(new Set(o.legend.map((l) => l.v)).size).toBe(o.legend.length)
  })
  it('retting: riktig farge godtas, feil farge avvises, hvit skal være tom', () => {
    for (const o of farger) {
      const hvit = o.legend.find((l) => l.hex.toUpperCase() === '#FFFFFF')
      for (let r = 0; r < o.pic.length; r++)
        for (let c = 0; c < o.pic[0].length; c++) {
          const k = o.pic[r][c]
          expect(rettFargeCelle(o, r, c, fasitFarge(o, r, c))).toBe(true)
          if (hvit && k === hvit.key) {
            expect(rettFargeCelle(o, r, c, '')).toBe(true)
            expect(rettFargeCelle(o, r, c, o.legend.find((l) => l.key !== k)!.key)).toBe(false)
          } else {
            expect(rettFargeCelle(o, r, c, '')).toBe(false)
            expect(rettFargeCelle(o, r, c, o.legend.find((l) => l.key !== k)!.key)).toBe(false)
          }
        }
      const f = fasitSvar(o) as string[]
      expect(f).toHaveLength(antallCeller(o))
      expect(rett(o, f).every(Boolean)).toBe(true)
      const feil = [...f]
      const i = feil.findIndex((x) => x !== '')
      feil[i] = o.legend.find((l) => l.key !== feil[i])!.key
      expect(rett(o, feil).filter((x) => !x)).toHaveLength(1)
    }
  })
})

describe('hjernetrim', () => {
  it('finn feil: nøyaktig fem ulike elementer endres, og bilde B er forskjellig fra A', () => {
    const o = av('finddiff')[0]
    expect(o.diffs).toHaveLength(5)
    expect(new Set(o.diffs.map((d) => d[1])).size).toBe(5)
    const B = medForskjeller(o.diffs)
    expect(B).not.toEqual(GRUNNSCENE)
    expect(B.length).toBe(GRUNNSCENE.length - o.diffs.filter((d) => d[0] === 'remove').length)
  })
  it('finn feil: trykk på hver forskjell treffer, trykk på tomt sted treffer ikke', () => {
    const o = av('finddiff')[0]
    const sentre = forskjellSentre(o.diffs)
    sentre.forEach((p, i) => expect(finnForskjell(o.diffs, p), `forskjell ${i}`).toBe(i))
    expect(finnForskjell(o.diffs, [5, 5])).toBe(-1) // himmel
    expect(finnForskjell(o.diffs, [150, 190])).toBe(-1) // snø
    // elementer som ikke er endret er ikke forskjeller: huset, vinduene og grana til venstre
    for (const id of ['vindu1', 'gran1a', 'knapp1', 'stjerne', 'skorstein']) expect(finnForskjell(o.diffs, senter(GRUNNSCENE.find((e) => e.id === id)!)), id).toBe(-1)
  })
  it('finn feil: rettingen krever alle fem', () => {
    const o = av('finddiff')[0]
    expect(rett(o, fasitSvar(o)).every(Boolean)).toBe(true)
    expect(rett(o, ['1', '1', '1', '1', '']).filter(Boolean)).toHaveLength(4)
    expect(antallFelter(o)).toBe(5)
  })
  it('tell former: svaret er regnet ut med formlene (trekanter, firkanter, kvadrater)', () => {
    for (const o of av('shapecount')) {
      for (const it of o.items) expect(formSvar(it), `${o.id} ${it.kind}`).toBe(it.ans)
      expect(rett(o, o.items.map((x) => String(x.ans))).every(Boolean)).toBe(true)
      expect(rett(o, o.items.map(() => '1')).filter(Boolean).length).toBeLessThan(o.items.length)
    }
  })
  it('hvilket tall passer ikke: fire følger regelen og ett gjør det ikke', () => {
    const primtall = (n: number) => n > 1 && Array.from({ length: n - 2 }, (_, i) => i + 2).every((d) => n % d !== 0)
    const regler: Record<string, (n: number) => boolean> = {
      kvadrattall: (n) => Number.isInteger(Math.sqrt(n)),
      '3-gangen': (n) => n % 3 === 0,
      '8-gangen': (n) => n % 8 === 0,
      primtall,
    }
    for (const o of av('oddone'))
      for (const it of o.items) {
        const f = regler[it.regel]
        expect(f, it.regel).toBeDefined()
        expect(it.nums.filter((n) => !f(n)), `${o.id} ${it.regel}`).toEqual([it.a])
      }
    const o = av('oddone')[0]
    expect(rett(o, o.items.map((x) => String(x.a))).every(Boolean)).toBe(true)
    expect(rett(o, o.items.map((x) => String(x.nums[0] === x.a ? x.nums[1] : x.nums[0]))).some(Boolean)).toBe(false)
  })
  it('tallmønstre (hje1): «neste tall» rettes som tall', () => {
    const side = sider.find((s) => s.id === 'hje1')!
    for (const o of oppgaverPaaSiden(side).filter((x) => x.type === 'word') as Oppgave[]) expect(rett(o, fasitSvar(o)).every(Boolean), o.id).toBe(true)
  })
})
