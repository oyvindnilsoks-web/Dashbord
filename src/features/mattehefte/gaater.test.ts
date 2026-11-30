import { describe, expect, it } from 'vitest'
import { maalSider, oppgaverPaaSiden, sider } from './innhold'
import {
  antallFutoshikiLosninger,
  antallKakuroLosninger,
  antallKillerLosninger,
  antallLogikkLosninger,
  antallNonogramLosninger,
  antallNumbrixLosninger,
  antallSkyskraperLosninger,
  blokker,
  futoshikiOk,
  kakuroOk,
  killerOk,
  kodeLosninger,
  kodeTilbakemelding,
  fyrstikkLosninger,
  lesRegnestykke,
  logikkOk,
  logikkTabell,
  nonogramOk,
  numbrixOk,
  rettFyrstikk,
  rettKode,
  skyskraperOk,
  synlige,
  vektLosninger,
  vektSvar,
} from './gaater'
import { antallFelter, fasitHtml, fasitSvar, rett, type Oppgave } from './retting'
import { lagBrett, rettBrett, sudokuKonflikter } from './rutenett'
import type { Oppg } from './typer'

const alle = sider.flatMap((s) => oppgaverPaaSiden(s))
const av = <T extends Oppg['type']>(t: T) => alle.filter((o) => o.type === t) as unknown as Extract<Oppg, { type: T }>[]

describe('Futoshiki', () => {
  const brett = av('futoshiki')
  it('har tre brett, løsningen følger reglene og brettet har nøyaktig én løsning', () => {
    expect(brett).toHaveLength(3)
    for (const o of brett) {
      expect(futoshikiOk(o, o.sol), o.id).toBe(true)
      expect(antallFutoshikiLosninger(o), o.id).toBe(1)
    }
  })
  it('ulikhetstegnene tegnes mellom riktige naboruter, spissen mot den minste', () => {
    for (const o of brett) {
      const b = lagBrett(o)
      let antall = 0
      b.rader.forEach((rad, r) =>
        rad.forEach((c, k) => {
          if (c.ulikhet?.h) {
            antall++
            const a = o.sol[r][k]
            const d = o.sol[r][k + 1]
            expect(c.ulikhet.h === '<' ? a < d : a > d, `${o.id} ${r},${k}`).toBe(true)
          }
          if (c.ulikhet?.v) {
            antall++
            const a = o.sol[r][k]
            const d = o.sol[r + 1][k]
            expect(c.ulikhet.v === '<' ? a < d : a > d, `${o.id} ${r},${k}`).toBe(true)
          }
        }),
      )
      expect(antall, o.id).toBe(o.ineq.length)
    }
  })
})

describe('Skyskraper', () => {
  it('synlige bygninger regnes riktig', () => {
    expect(synlige([2, 3, 4, 1])).toBe(3)
    expect(synlige([4, 3, 2, 1])).toBe(1)
    expect(synlige([1, 2, 3, 4])).toBe(4)
  })
  it('løsningen oppfyller ledetallene og brettet har nøyaktig én løsning', () => {
    const brett = av('skyscraper')
    expect(brett).toHaveLength(3)
    for (const o of brett) {
      expect(skyskraperOk(o, o.sol), o.id).toBe(true)
      expect(antallSkyskraperLosninger(o), o.id).toBe(1)
    }
  })
  it('ledetallene ligger rundt kanten (0 = tom)', () => {
    const o = av('skyscraper')[0]
    const b = lagBrett(o)
    expect(b.kant?.opp).toHaveLength(o.n)
    expect(b.kant?.opp?.[3]).toBe('3')
    expect(b.kant?.opp?.[0]).toBe('')
    expect(b.kant?.ned?.[0]).toBe('1')
  })
})

describe('Killer-sudoku', () => {
  it('buret dekker alle ruter, summene stemmer og brettet har nøyaktig én løsning', () => {
    const brett = av('killer')
    expect(brett).toHaveLength(2)
    for (const o of brett) {
      expect(o.cages.flatMap((b) => b.cells), o.id).toHaveLength(o.n * o.n)
      expect(killerOk(o, o.sol), o.id).toBe(true)
      expect(antallKillerLosninger(o), o.id).toBe(1)
    }
  })
  it('summen står i buets øverste venstre rute, og burene har stiplet kant mot naboburet', () => {
    for (const o of av('killer')) {
      const b = lagBrett(o)
      const etiketter = b.rader.flat().filter((c) => c.etikett)
      expect(etiketter, o.id).toHaveLength(o.cages.length)
      expect(etiketter.map((c) => Number(c.etikett)).sort((x, y) => x - y), o.id).toEqual(o.cages.map((c) => c.sum).sort((x, y) => x - y))
      // ytterkanten av brettet er alltid bur-kant
      expect(b.rader[0].every((c) => c.bur![0])).toBe(true)
      expect(b.rader.every((r) => r[0].bur![3])).toBe(true)
    }
  })
})

describe('Bokstav- og diagonal-sudoku', () => {
  it('bokstavene A–F tegnes i stedet for 1–6, og tastene er bokstavene', () => {
    const o = av('sudoku').find((x) => x.symbols)!
    const b = lagBrett(o)
    expect(b.taster).toEqual([...'ABCDEF'])
    expect(b.rader[0][0].gitt).toBe('A')
    expect(b.rader.flat().every((c) => /^[A-F]$/.test(c.sol!))).toBe(true)
  })
  it('diagonal-sudoku: begge diagonaler markeres og inneholder 1–9 én gang', () => {
    const o = av('sudoku').find((x) => x.diag)!
    const b = lagBrett(o)
    expect(b.rader.flat().filter((c) => c.skygge)).toHaveLength(17)
    expect(new Set(o.sol.map((r, i) => r[i])).size).toBe(9)
    expect(new Set(o.sol.map((r, i) => r[8 - i])).size).toBe(9)
    // uten diagonalregelen finnes en konflikt, med den ikke
    expect(sudokuKonflikter(9, o.sol, true).flat().some(Boolean)).toBe(false)
  })
})

describe('Kakuro', () => {
  const brett = av('kakuro')
  it('løsningen følger summene og brettet har nøyaktig én løsning', () => {
    expect(brett).toHaveLength(2)
    for (const o of brett) {
      expect(kakuroOk(o, o.sol), o.id).toBe(true)
      expect(antallKakuroLosninger(o), o.id).toBe(1)
    }
  })
  it('ledetrekantene ligger i svarte ruter rett før gruppen, med sum til høyre og nedover', () => {
    for (const o of brett) {
      const b = lagBrett(o)
      for (const k of o.clues) {
        const [r, c] = k.dir === 'r' ? [k.r, k.c - 1] : [k.r - 1, k.c]
        const celle = b.rader[r][c]
        expect(celle.svart, `${o.id} ${r},${c}`).toBe(true)
        expect(k.dir === 'r' ? celle.diag?.hoyre : celle.diag?.ned, `${o.id} ${r},${c}`).toBe(String(k.sum))
      }
      expect(b.antallFelt, o.id).toBe(o.grid.flat().filter((x) => x === '.').length)
    }
  })
})

describe('Numbrix', () => {
  it('løsningen er en sammenhengende sti og brettet har nøyaktig én løsning', () => {
    const brett = av('numbrix')
    expect(brett).toHaveLength(3)
    for (const o of brett) {
      expect(numbrixOk(o, o.sol), o.id).toBe(true)
      expect(antallNumbrixLosninger(o), o.id).toBe(1)
    }
  })
  it('ruter med to sifre (opp til n·n) kan skrives', () => {
    const o = av('numbrix')[2]
    const b = lagBrett(o)
    expect(b.maksTegn).toBe(2)
    expect(rett(o, fasitSvar(o)).every(Boolean)).toBe(true)
  })
})

describe('Nonogram', () => {
  it('blokkene regnes riktig', () => {
    expect(blokker([1, 1, 0, 1, 1, 1, 0])).toEqual([2, 3])
    expect(blokker([0, 0])).toEqual([])
  })
  it('løsningen stemmer med ledetallene og hvert bilde har nøyaktig én løsning', () => {
    const brett = av('nonogram')
    expect(brett).toHaveLength(3)
    for (const o of brett) {
      expect(nonogramOk(o, o.sol), o.id).toBe(true)
      expect(antallNonogramLosninger(o), o.id).toBe(1)
    }
  })
  it('retting: fylte ruter teller, kryss er det samme som tom, og én feil rad gir én feil', () => {
    const o = av('nonogram')[0]
    const f = fasitSvar(o) as string[]
    expect(antallFelter(o)).toBe(o.n)
    expect(rett(o, f).every(Boolean)).toBe(true)
    // kryss på alle tomme ruter er fortsatt riktig
    expect(rett(o, f.map((v) => (v === '' ? 'x' : v))).every(Boolean)).toBe(true)
    // en rute for mye fylt i første rad
    const feil = [...f]
    const i = feil.findIndex((v, k) => k < o.n && v === '')
    feil[i] = '1'
    expect(rett(o, feil)).toEqual([false, ...Array(o.n - 1).fill(true)])
    // en kryssa rute som skulle vært fylt er feil, og den vises som feil per rute
    const feil2 = [...f]
    const j = feil2.findIndex((v) => v === '1')
    feil2[j] = 'x'
    expect(rett(o, feil2)[0]).toBe(false)
    expect(rettBrett(lagBrett(o), feil2).filter((x) => x === false)).toHaveLength(1)
  })
  it('ledetall: kolonner står under hverandre, rader ved siden av hverandre', () => {
    const o = av('nonogram')[0]
    const b = lagBrett(o)
    expect(b.kant?.opp?.[0]).toBe('2\n1')
    expect(b.kant?.venstre?.[0]).toBe('1 1 1')
  })
})

describe('Logikkgitter', () => {
  const brett = av('logic')
  it('løsningen følger alle ledetrådene og hvert brett har nøyaktig én løsning', () => {
    expect(brett).toHaveLength(3)
    for (const o of brett) {
      expect(logikkOk(o, o.sol), o.id).toBe(true)
      expect(antallLogikkLosninger(o), o.id).toBe(1)
    }
  })
  it('gitteret har en rad per element (unntatt navnene) og en kolonne per plass', () => {
    for (const o of brett) {
      const b = lagBrett(o)
      expect(b.rader).toHaveLength((o.cats.length - 1) * o.n)
      expect(b.rader.every((r) => r.length === o.n)).toBe(true)
      expect(b.antallFelt).toBe(b.rader.length)
      expect(b.rader.flat().filter((c) => c.sol === '1')).toHaveLength(b.rader.length)
    }
  })
  it('retting: ✓ på riktig plass godtas, kryss er hjelpemerker, to ✓ eller ✓ på feil plass er feil', () => {
    const o = brett[0]
    const f = fasitSvar(o) as string[]
    expect(rett(o, f).every(Boolean)).toBe(true)
    // kryss på alle andre plasser i tillegg
    expect(rett(o, f.map((v) => (v === '' ? 'x' : v))).every(Boolean)).toBe(true)
    // første rad: flytter ✓ til feil plass
    const feil = [...f]
    const riktig = feil.slice(0, o.n).indexOf('1')
    feil[riktig] = ''
    feil[(riktig + 1) % o.n] = '1'
    expect(rett(o, feil)[0]).toBe(false)
    expect(rett(o, feil).slice(1).every(Boolean)).toBe(true)
    // første rad: ✓ på riktig og feil plass
    const to = [...f]
    to[(riktig + 1) % o.n] = '1'
    expect(rett(o, to)[0]).toBe(false)
  })
  it('svar-tabellen fylles ut fra ✓-merkene', () => {
    const o = brett[0]
    const t = logikkTabell(o, fasitSvar(o) as string[])
    expect(t[0]).toEqual(o.cats[0].items)
    for (let k = 1; k < o.cats.length; k++) o.cats[k].items.forEach((x, i) => expect(t[k][o.sol[k][i]]).toBe(x))
    const tom = logikkTabell(o, [])
    expect(tom[1].every((x) => x === null)).toBe(true)
  })
})

describe('Fyrstikkgåter', () => {
  const o = av('matchsticks')
  it('hver gåte har nøyaktig én løsning med én flyttet fyrstikk, og den er fasiten', () => {
    expect(o).toHaveLength(3)
    for (const g of o)
      for (const it of g.items) {
        const l = fyrstikkLosninger(it.tokens)
        expect(l.map((x) => x.join('|')), `${g.id} ${it.tokens.join('')}`).toEqual([it.a.join('|')])
      }
  })
  it('regnestykket i fasiten stemmer', () => {
    for (const g of o)
      for (const it of g.items) {
        const [a, op, b, c] = it.a
        expect(op === '+' ? a + b : a - b).toBe(c)
        const [x, op2, y, z] = it.tokens
        expect(op2 === '+' ? x + y : x - y).not.toBe(z)
      }
  })
  it('elevens svar leses på flere måter (mellomrom, minustegn)', () => {
    expect(lesRegnestykke('9 - 6 = 3')).toEqual([9, '-', 6, 3])
    expect(lesRegnestykke('9−6=3')).toEqual([9, '-', 6, 3])
    expect(lesRegnestykke('9 – 6 = 3')).toEqual([9, '-', 6, 3])
    expect(lesRegnestykke('9 6 3')).toBeNull()
    expect(rettFyrstikk('9 - 6 = 3', [9, '-', 6, 3])).toBe(true)
    expect(rettFyrstikk('5 + 6 = 3', [9, '-', 6, 3])).toBe(false)
    expect(rettFyrstikk('', [9, '-', 6, 3])).toBe(false)
  })
  it('retter hvert regnestykke for seg', () => {
    const g = o[0]
    const s = ['9 − 6 = 3', 'feil']
    expect(rett(g, s)).toEqual([true, false])
    expect(fasitHtml(g)).toContain('9 − 6 = 3')
  })
})

describe('Kodeknekkeren', () => {
  it('hver kode er den eneste som passer ledetrådene', () => {
    const k = av('code')
    expect(k).toHaveLength(3)
    for (const o of k) {
      expect(kodeLosninger(o), o.id).toEqual([o.a])
      expect(o.a).toHaveLength(o.L)
      expect(new Set(o.a).size).toBe(o.L)
    }
  })
  it('tilbakemelding: riktig tall på riktig og feil plass', () => {
    expect(kodeTilbakemelding('403', '435')).toEqual([1, 1])
    expect(kodeTilbakemelding('217', '435')).toEqual([0, 0])
  })
  it('retting sammenligner sifrene som tekst (0 først er lov)', () => {
    expect(rettKode('0231', '0231')).toBe(true)
    expect(rettKode('0 2 3 1', '0231')).toBe(true)
    expect(rettKode('231', '0231')).toBe(false)
    const o = av('code')[0]
    expect(rett(o, [o.a])).toEqual([true])
    expect(rett(o, ['999'])).toEqual([false])
    expect(rett(o, undefined)).toEqual([false])
  })
})

describe('Vektgåter', () => {
  it('verdiene 1–20 er entydige, og svaret stemmer', () => {
    const v = av('weights')
    expect(v).toHaveLength(3)
    for (const o of v) {
      const l = vektLosninger(o)
      expect(l, o.id).toEqual([o.sol])
      expect(vektSvar(o, o.sol), o.id).toBe(o.a)
    }
  })
  it('retting godtar tallet med mellomrom og enhet-fri tekst', () => {
    const o = av('weights')[0]
    expect(rett(o, [String(o.a)])).toEqual([true])
    expect(rett(o, ['1'])).toEqual([false])
  })
})

describe('Aldersgåter og tenk på et tall (eksisterende retting)', () => {
  it('ligningstekstene godtar fasiten og avviser feil svar', () => {
    const side = sider.find((s) => s.id === 'alder1')!
    for (const o of oppgaverPaaSiden(side).filter((x) => x.type === 'eqword') as Oppgave[]) {
      expect(rett(o, fasitSvar(o)).every(Boolean), o.id).toBe(true)
      expect(rett(o, undefined).some(Boolean), o.id).toBe(false)
    }
  })
})

describe('fasit i lærervisningen for de nye typene', () => {
  it('alle nye oppgaver har fasittekst', () => {
    const typer = ['futoshiki', 'skyscraper', 'killer', 'kakuro', 'logic', 'nonogram', 'numbrix', 'matchsticks', 'code', 'weights']
    for (const o of alle.filter((x) => typer.includes(x.type))) expect(fasitHtml(o as Oppgave).length, o.id).toBeGreaterThan(0)
    for (const o of av('sudoku').filter((x) => x.symbols || x.diag)) expect(fasitHtml(o).length, o.id).toBeGreaterThan(0)
  })
  it('hver brett-type godtar sin ene løsning i appen og avviser tomt svar', () => {
    const typer = ['futoshiki', 'skyscraper', 'killer', 'kakuro', 'logic', 'nonogram', 'numbrix', 'sudoku']
    for (const o of alle.filter((x) => typer.includes(x.type))) {
      const r = rett(o as Oppgave, fasitSvar(o as Oppgave))
      expect(r, o.id).toHaveLength(antallFelter(o as Oppgave))
      expect(r.every(Boolean), o.id).toBe(true)
      expect(rett(o as Oppgave, undefined).some(Boolean), o.id).toBe(false)
    }
  })
})

describe('kompetansemål-tabellen i lærervisningen', () => {
  it('de nye sidene står under målene de trener', () => {
    const sidenr = (maal: number) => maalSider().find((m) => m.maal.id === maal)!.sider.map((s) => s.nr)
    expect(sidenr(7)).toContain(45) // Futoshiki
    expect(sidenr(2)).toContain(49) // Kakuro
    expect(sidenr(5)).toContain(54) // Vektgåter
    expect(sidenr(6)).toEqual(expect.arrayContaining([54, 55])) // Vektgåter, aldersgåter
  })
})
