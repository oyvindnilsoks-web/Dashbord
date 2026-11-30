import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { besteTrekk, hentNivaa, hjelpPaaNivaa, NIVAAER, velgTrekk, vurder } from './motor'

// Frøet gir en første verdi over 0,1, så nivåene ikke velger «tilfeldig trekk» i testene.
// Falsk klokke: 20 ms per oppslag, så de tidsstyrte nivåene gir seg raskt i testene.
function klokke() {
  let t = 0
  return () => (t += 20)
}

function fastRng(frø = 12345) {
  let s = frø
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

// Hvit kan sette matt med Dxf7# (skolematt-stilling).
const MATT_I_EN = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'
// Svart kan ta en dronning som står i slag: bonden på e6 tar Dd5.
const HENGENDE_DRONNING = 'rnb1kbnr/pppp1ppp/4p3/3Q4/8/8/PPPPPPPP/RNB1KBNR b KQkq - 0 3'

describe('nivåer', () => {
  it('har ti nivåer med stigende dybde og synkende støy', () => {
    expect(NIVAAER).toHaveLength(10)
    for (let i = 1; i < NIVAAER.length; i++) {
      expect(NIVAAER[i].dybde).toBeGreaterThanOrEqual(NIVAAER[i - 1].dybde)
      expect(NIVAAER[i].stoy).toBeLessThanOrEqual(NIVAAER[i - 1].stoy)
      expect(NIVAAER[i].tilfeldig).toBeLessThanOrEqual(NIVAAER[i - 1].tilfeldig)
    }
  })
  it('klamrer ugyldige nivå', () => {
    expect(hentNivaa(0).nr).toBe(1)
    expect(hentNivaa(99).nr).toBe(10)
  })
})

describe('vurder', () => {
  it('er null i startstillingen og ser materiell', () => {
    expect(vurder(new Chess())).toBe(0)
    // Hvit mangler dronningen: dårlig for hvit (som skal trekke).
    expect(vurder(new Chess('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1'))).toBeLessThan(-800)
  })
})

describe('velgTrekk', () => {
  it('gir alltid et lovlig trekk på alle nivåer', () => {
    for (const n of NIVAAER) {
      const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3'
      const t = velgTrekk(fen, n.nr, fastRng(n.nr * 7919), klokke())
      expect(t).not.toBeNull()
      const spill = new Chess(fen)
      expect(() => spill.move({ from: t!.from, to: t!.to, promotion: t!.promotion })).not.toThrow()
    }
  })

  it('ser matt i ett trekk fra nivå 4', () => {
    for (const n of [4, 6, 8]) {
      expect(velgTrekk(MATT_I_EN, n, fastRng(), klokke())?.san).toBe('Qxf7#')
    }
  })

  it('tar en dronning som står i slag fra nivå 3', () => {
    for (const n of [3, 5, 7]) {
      expect(velgTrekk(HENGENDE_DRONNING, n, fastRng(), klokke())?.san).toBe('exd5')
    }
  })

  it('returnerer null når spillet er over', () => {
    expect(velgTrekk('7k/5QQ1/8/8/8/8/8/K7 b - - 0 1', 5)).toBeNull()
  })

  it('stopper når tiden er ute på de høyeste nivåene', () => {
    let t = 0
    // Klokka hopper 10 s for hvert oppslag, så søket må gi seg etter første dybde.
    const trekk = velgTrekk(new Chess().fen(), 10, fastRng(), () => (t += 10_000))
    expect(trekk).not.toBeNull()
    expect(trekk!.dybde).toBeLessThanOrEqual(2)
  })
})

describe('hjelp til spilleren', () => {
  it('viser mulige trekk på nivå 1–4 og beste trekk bare på nivå 1', () => {
    expect(NIVAAER.filter((n) => hjelpPaaNivaa(n.nr).visMuligeTrekk).map((n) => n.nr)).toEqual([1, 2, 3, 4])
    expect(NIVAAER.filter((n) => hjelpPaaNivaa(n.nr).visBesteTrekk).map((n) => n.nr)).toEqual([1])
  })

  it('beste trekk finner matt og vinner dronningen, uten tilfeldighet', () => {
    expect(besteTrekk(MATT_I_EN, klokke())?.san).toBe('Qxf7#')
    for (let i = 0; i < 5; i++) expect(besteTrekk(HENGENDE_DRONNING, klokke())?.san).toBe('exd5')
    expect(besteTrekk('7k/5QQ1/8/8/8/8/8/K7 b - - 0 1')).toBeNull()
  })
})
