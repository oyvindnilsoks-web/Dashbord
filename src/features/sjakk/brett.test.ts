import { describe, expect, it } from 'vitest'
import { Brett } from './brett'

// Perft: antall stillinger etter n halvtrekk. Kjente fasitverdier fra sjakkprogrammering.
function perft(b: Brett, n: number): number {
  if (n === 0) return 1
  let sum = 0
  for (const t of b.trekk()) {
    if (!b.gjor(t)) continue
    sum += perft(b, n - 1)
    b.angre()
  }
  return sum
}

describe('Brett (perft)', () => {
  it('startstillingen', () => {
    const b = new Brett('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')
    expect([1, 2, 3].map((n) => perft(b, n))).toEqual([20, 400, 8902])
  })
  it('«Kiwipete» med rokade, en passant og forvandling', () => {
    const b = new Brett('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1')
    expect([1, 2, 3].map((n) => perft(b, n))).toEqual([48, 2039, 97862])
  })
  it('stilling 3 (en passant-felle og sluttspill)', () => {
    const b = new Brett('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1')
    expect([1, 2, 3, 4].map((n) => perft(b, n))).toEqual([14, 191, 2812, 43238])
  })
  it('stilling 4 (forvandling og rokade under angrep)', () => {
    const b = new Brett('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1')
    expect([1, 2, 3].map((n) => perft(b, n))).toEqual([6, 264, 9467])
  })
})
