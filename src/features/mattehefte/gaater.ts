// De nye gåtene i matteheftet (side 45–57): Futoshiki, skyskraper, Killer-sudoku, Kakuro, logikkgitter, nonogram,
// Numbrix, fyrstikkgåter, kodeknekker og vektgåter. Her ligger
//  - byggerne som gjør oppgavene til brett (registreres i rutenett.ts, så TallBrett, retting og fasit følger av det felles formatet),
//  - reglene og løserne som brukes til å kontrollere at hver fasit er gyldig og at hvert brett har nøyaktig én løsning,
//  - rettingen av de gåtene som ikke er brett (fyrstikk, kode, vekt).
// Ren logikk uten DOM og nettverk.
import { registrerBrett, type Brett, type BrettCelle } from './rutenett'
import type { Oppg } from './typer'

type G<T extends Oppg['type']> = Extract<Oppg, { type: T }>
type Fire = [boolean, boolean, boolean, boolean]
const INGEN: Fire = [false, false, false, false]
const siffer = (n: number) => Array.from({ length: n }, (_, i) => String(i + 1))

// ---------- Futoshiki

/** Ulikhetstegnene som markeringer på kanten mellom to ruter. Spissen peker mot den minste. */
function futoshikiMerker(n: number, ineq: readonly (readonly [number, number, number, number])[]) {
  const h = new Map<string, '<' | '>'>()
  const v = new Map<string, '<' | '>'>()
  for (const [r1, c1, r2, c2] of ineq) {
    // verdien i (r1,c1) er mindre enn verdien i (r2,c2)
    if (r1 === r2 && Math.abs(c1 - c2) === 1) h.set(`${r1},${Math.min(c1, c2)}`, c1 < c2 ? '<' : '>')
    else if (c1 === c2 && Math.abs(r1 - r2) === 1) v.set(`${Math.min(r1, r2)},${c1}`, r1 < r2 ? '<' : '>')
    else throw new Error(`Ulikhet mellom ruter som ikke er naboer: ${r1},${c1} og ${r2},${c2}`)
  }
  return { h, v, n }
}

function lagFutoshiki(o: G<'futoshiki'>): Brett {
  const m = futoshikiMerker(o.n, o.ineq)
  const gitt = new Map(o.givens.map(([r, c, v]) => [`${r},${c}`, v]))
  const rader: BrettCelle[][] = o.sol.map((rad, r) =>
    rad.map((v, c) => ({
      gitt: gitt.has(`${r},${c}`) ? String(gitt.get(`${r},${c}`)) : undefined,
      sol: String(v),
      tykk: INGEN,
      ulikhet: { h: m.h.get(`${r},${c}`), v: m.v.get(`${r},${c}`) },
    })),
  )
  return ferdig(rader, 1, siffer(o.n))
}

/** Latinsk kvadrat: hvert tall 1..n nøyaktig én gang i hver rad og kolonne. */
export function latinskOk(n: number, g: readonly (readonly number[])[]): boolean {
  for (let i = 0; i < n; i++) {
    if (new Set(g[i]).size !== n || new Set(g.map((r) => r[i])).size !== n) return false
    if (g[i].some((v) => v < 1 || v > n)) return false
  }
  return true
}

export function futoshikiOk(o: G<'futoshiki'>, g: readonly (readonly number[])[]): boolean {
  return (
    latinskOk(o.n, g) &&
    o.givens.every(([r, c, v]) => g[r][c] === v) &&
    o.ineq.every(([r1, c1, r2, c2]) => g[r1][c1] < g[r2][c2])
  )
}

/** Teller løsninger av et latinsk kvadrat med ekstra regel (stopper ved `grense`). */
function telLatinsk(n: number, fast: (r: number, c: number) => number, ok: (g: number[][], r: number, c: number) => boolean, grense: number): number {
  const g = Array.from({ length: n }, () => Array<number>(n).fill(0))
  let antall = 0
  const rek = (k: number) => {
    if (antall >= grense) return
    if (k === n * n) {
      antall++
      return
    }
    const r = Math.floor(k / n)
    const c = k % n
    const kandidater = fast(r, c) ? [fast(r, c)] : Array.from({ length: n }, (_, i) => i + 1)
    for (const x of kandidater) {
      if (g[r].slice(0, c).includes(x) || g.slice(0, r).some((rad) => rad[c] === x)) continue
      g[r][c] = x
      if (ok(g, r, c)) rek(k + 1)
      g[r][c] = 0
    }
    g[r][c] = 0
  }
  rek(0)
  return antall
}

const gittFra = (n: number, givens: readonly (readonly number[])[]) => {
  const t = Array.from({ length: n }, () => Array<number>(n).fill(0))
  for (const [r, c, v] of givens) t[r][c] = v
  return t
}

export function antallFutoshikiLosninger(o: G<'futoshiki'>, grense = 2): number {
  const fast = gittFra(o.n, o.givens)
  return telLatinsk(
    o.n,
    (r, c) => fast[r][c],
    (g) =>
      o.ineq.every(([r1, c1, r2, c2]) => {
        const a = g[r1][c1]
        const b = g[r2][c2]
        return !a || !b || a < b
      }),
    grense,
  )
}

// ---------- Skyskraper

/** Antall bygninger som er synlige når man ser langs raden (en høyere bygning skjuler lavere bak seg). */
export function synlige(rad: readonly number[]): number {
  let hoyest = 0
  let antall = 0
  for (const v of rad) if (v > hoyest) (hoyest = v), antall++
  return antall
}

function lagSkyskraper(o: G<'skyscraper'>): Brett {
  const gitt = new Map(o.givens.map(([r, c, v]) => [`${r},${c}`, v]))
  const rader: BrettCelle[][] = o.sol.map((rad, r) =>
    rad.map((v, c) => ({ gitt: gitt.has(`${r},${c}`) ? String(gitt.get(`${r},${c}`)) : undefined, sol: String(v), tykk: INGEN })),
  )
  const tekst = (l: number[]) => l.map((x) => (x ? String(x) : ''))
  const b = ferdig(rader, 1, siffer(o.n))
  b.kant = { opp: tekst(o.top), ned: tekst(o.bottom), venstre: tekst(o.left), hoyre: tekst(o.right) }
  return b
}

export function skyskraperOk(o: G<'skyscraper'>, g: readonly (readonly number[])[]): boolean {
  if (!latinskOk(o.n, g) || !o.givens.every(([r, c, v]) => g[r][c] === v)) return false
  for (let i = 0; i < o.n; i++) {
    const rad = g[i]
    const kol = g.map((r) => r[i])
    if (o.left[i] && synlige(rad) !== o.left[i]) return false
    if (o.right[i] && synlige([...rad].reverse()) !== o.right[i]) return false
    if (o.top[i] && synlige(kol) !== o.top[i]) return false
    if (o.bottom[i] && synlige([...kol].reverse()) !== o.bottom[i]) return false
  }
  return true
}

export function antallSkyskraperLosninger(o: G<'skyscraper'>, grense = 2): number {
  const fast = gittFra(o.n, o.givens)
  const n = o.n
  return telLatinsk(
    n,
    (r, c) => fast[r][c],
    (g, r, c) => {
      // sjekk ferdige rader og kolonner
      if (c === n - 1) {
        if (o.left[r] && synlige(g[r]) !== o.left[r]) return false
        if (o.right[r] && synlige([...g[r]].reverse()) !== o.right[r]) return false
      }
      if (r === n - 1) {
        const kol = g.map((x) => x[c])
        if (o.top[c] && synlige(kol) !== o.top[c]) return false
        if (o.bottom[c] && synlige([...kol].reverse()) !== o.bottom[c]) return false
      }
      return true
    },
    grense,
  )
}

// ---------- Killer-sudoku

function lagKiller(o: G<'killer'>): Brett {
  const bur = new Map<string, number>()
  o.cages.forEach((b, i) => b.cells.forEach(([r, c]) => bur.set(`${r},${c}`, i)))
  const id = (r: number, c: number) => bur.get(`${r},${c}`)
  const [br, bc] = o.box
  const gitt = new Map(o.givens.map(([r, c, v]) => [`${r},${c}`, v]))
  const rader: BrettCelle[][] = o.sol.map((rad, r) =>
    rad.map((v, c) => {
      const mine = id(r, c)
      const b = o.cages[mine!]
      const forste = b.cells.reduce((a, x) => (x[0] < a[0] || (x[0] === a[0] && x[1] < a[1]) ? x : a))
      const annen = (rr: number, cc: number) => id(rr, cc) !== mine
      return {
        gitt: gitt.has(`${r},${c}`) ? String(gitt.get(`${r},${c}`)) : undefined,
        sol: String(v),
        etikett: forste[0] === r && forste[1] === c ? String(b.sum) : undefined,
        tykk: [r % br === 0, (c + 1) % bc === 0, (r + 1) % br === 0, c % bc === 0],
        bur: [annen(r - 1, c), annen(r, c + 1), annen(r + 1, c), annen(r, c - 1)],
      }
    }),
  )
  return ferdig(rader, 1, siffer(o.n))
}

export function killerOk(o: G<'killer'>, g: readonly (readonly number[])[]): boolean {
  const n = o.n
  const [br, bc] = o.box
  if (!latinskOk(n, g)) return false
  for (let r0 = 0; r0 < n; r0 += br)
    for (let c0 = 0; c0 < n; c0 += bc) {
      const v = new Set<number>()
      for (let i = 0; i < br; i++) for (let j = 0; j < bc; j++) v.add(g[r0 + i][c0 + j])
      if (v.size !== n) return false
    }
  if (!o.givens.every(([r, c, v]) => g[r][c] === v)) return false
  return o.cages.every((b) => {
    const v = b.cells.map(([r, c]) => g[r][c])
    return new Set(v).size === v.length && v.reduce((a, x) => a + x, 0) === b.sum
  })
}

export function antallKillerLosninger(o: G<'killer'>, grense = 2): number {
  const n = o.n
  const [br, bc] = o.box
  const fast = gittFra(n, o.givens)
  const burAv = new Map<string, G<'killer'>['cages'][number]>()
  o.cages.forEach((b) => b.cells.forEach(([r, c]) => burAv.set(`${r},${c}`, b)))
  return telLatinsk(
    n,
    (r, c) => fast[r][c],
    (g, r, c) => {
      // boks
      const r0 = Math.floor(r / br) * br
      const c0 = Math.floor(c / bc) * bc
      for (let i = 0; i < br; i++)
        for (let j = 0; j < bc; j++) {
          const rr = r0 + i
          const cc = c0 + j
          if ((rr !== r || cc !== c) && g[rr][cc] === g[r][c]) return false
        }
      // bur
      const b = burAv.get(`${r},${c}`)!
      const v = b.cells.map(([rr, cc]) => g[rr][cc])
      const satt = v.filter(Boolean)
      if (new Set(satt).size !== satt.length) return false
      const sum = satt.reduce((a, x) => a + x, 0)
      return satt.length === v.length ? sum === b.sum : sum < b.sum
    },
    grense,
  )
}

// ---------- Kakuro

function lagKakuro(o: G<'kakuro'>): Brett {
  const rader: BrettCelle[][] = o.grid.map((rad, r) =>
    rad.map((ch, c) => {
      if (ch === '#') {
        const hoyre = o.clues.find((k) => k.dir === 'r' && k.r === r && k.c === c + 1)
        const ned = o.clues.find((k) => k.dir === 'd' && k.r === r + 1 && k.c === c)
        return { svart: true, tykk: INGEN, diag: hoyre || ned ? { hoyre: hoyre ? String(hoyre.sum) : undefined, ned: ned ? String(ned.sum) : undefined } : undefined }
      }
      return { sol: String(o.sol[r][c]), tykk: INGEN }
    }),
  )
  return ferdig(rader, 1, siffer(9))
}

/** Ruter i en kakuro-gruppe. */
export const kakuroRuter = (k: G<'kakuro'>['clues'][number]): [number, number][] =>
  Array.from({ length: k.len }, (_, i) => (k.dir === 'r' ? [k.r, k.c + i] : [k.r + i, k.c]) as [number, number])

export function kakuroOk(o: G<'kakuro'>, g: readonly (readonly number[])[]): boolean {
  for (let r = 0; r < o.rows; r++)
    for (let c = 0; c < o.cols; c++) {
      const hvit = o.grid[r][c] === '.'
      if (hvit !== (g[r][c] >= 1 && g[r][c] <= 9)) return false
    }
  return o.clues.every((k) => {
    const v = kakuroRuter(k).map(([r, c]) => g[r][c])
    return new Set(v).size === v.length && v.reduce((a, x) => a + x, 0) === k.sum
  })
}

export function antallKakuroLosninger(o: G<'kakuro'>, grense = 2): number {
  const hvite: [number, number][] = []
  o.grid.forEach((rad, r) => rad.forEach((ch, c) => ch === '.' && hvite.push([r, c])))
  const g = Array.from({ length: o.rows }, () => Array<number>(o.cols).fill(0))
  const grupper = hvite.map(([r, c]) => o.clues.filter((k) => kakuroRuter(k).some(([rr, cc]) => rr === r && cc === c)))
  let antall = 0
  const rek = (i: number) => {
    if (antall >= grense) return
    if (i === hvite.length) {
      antall++
      return
    }
    const [r, c] = hvite[i]
    for (let x = 1; x <= 9; x++) {
      g[r][c] = x
      const ok = grupper[i].every((k) => {
        const v = kakuroRuter(k).map(([rr, cc]) => g[rr][cc])
        const satt = v.filter(Boolean)
        if (new Set(satt).size !== satt.length) return false
        const sum = satt.reduce((a, y) => a + y, 0)
        return satt.length === v.length ? sum === k.sum : sum < k.sum
      })
      if (ok) rek(i + 1)
      g[r][c] = 0
    }
  }
  rek(0)
  return antall
}

// ---------- Numbrix

function lagNumbrix(o: G<'numbrix'>): Brett {
  const gitt = new Map(o.givens.map(([r, c, v]) => [`${r},${c}`, v]))
  const rader: BrettCelle[][] = o.sol.map((rad, r) => rad.map((v, c) => ({ gitt: gitt.has(`${r},${c}`) ? String(v) : undefined, sol: String(v), tykk: INGEN })))
  const b = ferdig(rader, String(o.n * o.n).length, ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'])
  return b
}

/** Tallene 1..n*n står i alle ruter, og v og v+1 er naboer (ikke på skrå). */
export function numbrixOk(o: G<'numbrix'>, g: readonly (readonly number[])[]): boolean {
  const n = o.n
  const pos = new Map<number, [number, number]>()
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) pos.set(g[r][c], [r, c])
  if (pos.size !== n * n) return false
  for (let v = 1; v <= n * n; v++) if (!pos.has(v)) return false
  for (let v = 1; v < n * n; v++) {
    const [a, b] = pos.get(v)!
    const [x, y] = pos.get(v + 1)!
    if (Math.abs(a - x) + Math.abs(b - y) !== 1) return false
  }
  return o.givens.every(([r, c, v]) => g[r][c] === v)
}

export function antallNumbrixLosninger(o: G<'numbrix'>, grense = 2): number {
  const n = o.n
  const g = Array.from({ length: n }, () => Array<number>(n).fill(0))
  const plass = new Map(o.givens.map(([r, c, v]) => [v, [r, c] as [number, number]]))
  const gitt = new Set(o.givens.map(([r, c]) => `${r},${c}`))
  let antall = 0
  const rek = (v: number, r: number, c: number) => {
    if (antall >= grense) return
    if (v === n * n) {
      antall++
      return
    }
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const rr = r + dr
      const cc = c + dc
      if (rr < 0 || cc < 0 || rr >= n || cc >= n || g[rr][cc]) continue
      const p = plass.get(v + 1)
      if (p ? p[0] !== rr || p[1] !== cc : gitt.has(`${rr},${cc}`)) continue
      g[rr][cc] = v + 1
      rek(v + 1, rr, cc)
      g[rr][cc] = 0
    }
  }
  const start = plass.get(1)
  const startPlasser: [number, number][] = start ? [start] : Array.from({ length: n * n }, (_, i) => [Math.floor(i / n), i % n] as [number, number]).filter(([r, c]) => !gitt.has(`${r},${c}`))
  for (const [r, c] of startPlasser) {
    g[r][c] = 1
    rek(1, r, c)
    g[r][c] = 0
  }
  return antall
}

// ---------- Nonogram

function lagNonogram(o: G<'nonogram'>): Brett {
  const rader: BrettCelle[][] = o.sol.map((rad, r) =>
    rad.map((v, c) => ({ sol: v ? '1' : '', tykk: [r % 5 === 0, (c + 1) % 5 === 0, (r + 1) % 5 === 0, c % 5 === 0] as Fire })),
  )
  const b = ferdig(rader, 1, [])
  b.antallFelt = o.n
  b.veksle = { merker: ['1', 'x'], visning: 'fyll' }
  b.kant = { opp: o.cols.map((c) => c.join('\n')), venstre: o.rows.map((r) => r.join(' ')) }
  b.felter = (v) => o.sol.map((rad, r) => rad.every((x, c) => (v[r * o.n + c] === '1') === (x === 1)))
  return b
}

/** Blokklengdene (rekkefølge og lengde) til en rad med 0/1. */
export function blokker(linje: readonly number[]): number[] {
  const ut: number[] = []
  let k = 0
  for (const x of [...linje, 0]) {
    if (x) k++
    else if (k) (ut.push(k), (k = 0))
  }
  return ut
}

export function nonogramOk(o: G<'nonogram'>, g: readonly (readonly number[])[]): boolean {
  const lik = (a: number[], b: number[]) => a.join() === b.join()
  return o.rows.every((r, i) => lik(blokker(g[i]), r)) && o.cols.every((c, j) => lik(blokker(g.map((r) => r[j])), c))
}

export function antallNonogramLosninger(o: G<'nonogram'>, grense = 2): number {
  const n = o.n
  const kandidater = (blokk: number[]): number[][] => {
    const ut: number[][] = []
    for (let m = 0; m < 1 << n; m++) {
      const l = Array.from({ length: n }, (_, i) => (m >> i) & 1)
      if (blokker(l).join() === blokk.join()) ut.push(l)
    }
    return ut
  }
  const rk = o.rows.map(kandidater)
  const g: number[][] = []
  let antall = 0
  const rek = (r: number) => {
    if (antall >= grense) return
    if (r === n) {
      if (nonogramOk(o, g)) antall++
      return
    }
    for (const l of rk[r]) {
      g[r] = l
      // delvis kolonnesjekk: blokkene så langt må ikke overskride kolonnens
      let ok = true
      for (let c = 0; c < n && ok; c++) {
        const del = g.slice(0, r + 1).map((x) => x[c])
        const b = blokker(del)
        const f = o.cols[c]
        if (b.length > f.length) ok = false
        else for (let i = 0; i < b.length - 1 && ok; i++) if (b[i] !== f[i]) ok = false
        if (ok && b.length && b[b.length - 1] > f[b.length - 1]) ok = false
      }
      if (ok) rek(r + 1)
      g.length = r
    }
  }
  rek(0)
  return antall
}

// ---------- Logikkgitter

/** Rader i gitteret: ett element per rad, for alle kategorier unntatt den første (navnene står fast). */
export const logikkRader = (o: G<'logic'>): { kat: number; elem: number }[] =>
  o.cats.slice(1).flatMap((c, k) => c.items.map((_, i) => ({ kat: k + 1, elem: i })))

function lagLogikk(o: G<'logic'>): Brett {
  const rader: BrettCelle[][] = logikkRader(o).map(({ kat, elem }, ri) =>
    Array.from({ length: o.n }, (_, plass) => ({
      sol: o.sol[kat][elem] === plass ? '1' : '',
      tykk: [elem === 0 && ri > 0, false, false, false] as Fire,
    })),
  )
  const b = ferdig(rader, 1, [])
  b.antallFelt = rader.length
  b.veksle = { merker: ['x', '1'], visning: 'hake' }
  b.forhold = 1.4
  b.kant = {
    opp: o.cats[0].items.map((navn, i) => `${i + 1}\n${navn}`),
    venstre: logikkRader(o).map(({ kat, elem }) => `${o.cats[kat].navn}\n${o.cats[kat].items[elem]}`),
  }
  // Hver rad: nøyaktig ett ✓, og det står på riktig plass. Kryss er hjelpemerker og teller ikke.
  b.felter = (v) =>
    logikkRader(o).map(({ kat, elem }, ri) => {
      const rad = Array.from({ length: o.n }, (_, p) => v[ri * o.n + p])
      return rad.filter((x) => x === '1').length === 1 && rad[o.sol[kat][elem]] === '1'
    })
  return b
}

/** Fyller svar-tabellen ut fra ✓-merkene: per plass, hvilket element hver kategori har (null = ikke bestemt). */
export function logikkTabell(o: G<'logic'>, verdier: readonly string[]): (string | null)[][] {
  const tabell: (string | null)[][] = o.cats.map((c, k) => (k === 0 ? [...c.items] : Array(o.n).fill(null)))
  logikkRader(o).forEach(({ kat, elem }, ri) => {
    for (let p = 0; p < o.n; p++) if (verdier[ri * o.n + p] === '1') tabell[kat][p] = o.cats[kat].items[elem]
  })
  return tabell
}

/** Stemmer ledetråden for en fordeling av plasser? `sol[kat][elem]` = plassen. */
export function logikkLedetraadOk(k: G<'logic'>['clues'][number], sol: readonly (readonly number[])[]): boolean {
  const a = sol[k.a[0]][k.a[1]]
  const b = sol[k.b[0]][k.b[1]]
  switch (k.k) {
    case 'same':
      return a === b
    case 'diff':
      return a !== b
    case 'left':
      return a < b
    case 'adj':
      return Math.abs(a - b) === 1
  }
}

export const logikkOk = (o: G<'logic'>, sol: readonly (readonly number[])[]) =>
  sol[0].every((p, i) => p === i) &&
  sol.every((kat) => new Set(kat).size === o.n && kat.every((p) => p >= 0 && p < o.n)) &&
  o.clues.every((k) => logikkLedetraadOk(k, sol))

export function antallLogikkLosninger(o: G<'logic'>, grense = 2): number {
  const n = o.n
  const perm = (l: number[]): number[][] => (l.length <= 1 ? [l] : l.flatMap((x, i) => perm([...l.slice(0, i), ...l.slice(i + 1)]).map((p) => [x, ...p])))
  const alle = perm(Array.from({ length: n }, (_, i) => i))
  let antall = 0
  const sol: number[][] = [alle[0]]
  const rek = (k: number) => {
    if (antall >= grense) return
    if (k === o.cats.length) {
      if (o.clues.every((c) => logikkLedetraadOk(c, sol))) antall++
      return
    }
    for (const p of alle) {
      sol[k] = p
      rek(k + 1)
    }
    sol.length = k
  }
  rek(1)
  return antall
}

// ---------- Fyrstikkgåter

/** Segmentene (a topp, b øvre høyre, c nedre høyre, d bunn, e nedre venstre, f øvre venstre, g midten) per siffer. */
export const SEGMENTER: Record<number, string> = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' }
/** Regnetegnene: «+» har to fyrstikker (h vannrett, v loddrett), «-» har én. */
export const OPSEGMENTER: Record<string, string> = { '+': 'hv', '-': 'h' }

const sorter = (s: string) => [...s].sort().join('')
const sifferAv = new Map(Object.entries(SEGMENTER).map(([d, s]) => [sorter(s), Number(d)]))
const opAv = new Map(Object.entries(OPSEGMENTER).map(([o, s]) => [sorter(s), o]))

/** Alle gyldige regnestykker man får ved å flytte nøyaktig én fyrstikk (også innen samme siffer). */
export function fyrstikkLosninger(tokens: readonly [number, string, number, number]): [number, string, number, number][] {
  const sym = [SEGMENTER[tokens[0]], OPSEGMENTER[tokens[1]], SEGMENTER[tokens[2]], SEGMENTER[tokens[3]]]
  const alfabet = ['abcdefg', 'hv', 'abcdefg', 'abcdefg']
  const ut = new Map<string, [number, string, number, number]>()
  for (let fra = 0; fra < 4; fra++)
    for (const s of sym[fra]) {
      for (let til = 0; til < 4; til++)
        for (const t of alfabet[til]) {
          const ny = [...sym]
          ny[fra] = ny[fra].replace(s, '')
          if (ny[til].includes(t)) continue
          if (fra === til && s === t) continue
          ny[til] += t
          const d1 = sifferAv.get(sorter(ny[0]))
          const op = opAv.get(sorter(ny[1]))
          const d2 = sifferAv.get(sorter(ny[2]))
          const d3 = sifferAv.get(sorter(ny[3]))
          if (d1 === undefined || op === undefined || d2 === undefined || d3 === undefined) continue
          if ((op === '+' ? d1 + d2 : d1 - d2) !== d3) continue
          ut.set(`${d1}${op}${d2}=${d3}`, [d1, op, d2, d3])
        }
    }
  return [...ut.values()]
}

/** «9 - 6 = 3», «9−6=3» og «9 – 6 = 3» godtas. Fasit er det regnestykket som kan lages med én flytt. */
export function lesRegnestykke(s: string): [number, string, number, number] | null {
  const m = /^(\d)([+-])(\d)=(\d)$/.exec(s.replace(/\s/g, '').replace(/[−–—‒]/g, '-'))
  return m ? [Number(m[1]), m[2], Number(m[3]), Number(m[4])] : null
}

export const regnestykkeTekst = (t: readonly [number, string, number, number]) => `${t[0]} ${t[1] === '-' ? '−' : '+'} ${t[2]} = ${t[3]}`

export function rettFyrstikk(svar: string, a: readonly [number, string, number, number]): boolean {
  const l = lesRegnestykke(svar)
  return !!l && l.join('|') === a.join('|')
}

// ---------- Kodeknekker

/** Tilbakemelding på en gjetning: [riktig tall på riktig plass, riktig tall på feil plass]. */
export function kodeTilbakemelding(gjetning: string, kode: string): [number, number] {
  let rp = 0
  let fp = 0
  for (let i = 0; i < gjetning.length; i++) {
    if (gjetning[i] === kode[i]) rp++
    else if (kode.includes(gjetning[i])) fp++
  }
  return [rp, fp]
}

/** Alle koder med L ulike sifre som passer alle ledetrådene. */
export function kodeLosninger(o: G<'code'>): string[] {
  const ut: string[] = []
  const rek = (kode: string) => {
    if (kode.length === o.L) {
      if (o.clues.every(([g, [rp, fp]]) => kodeTilbakemelding(g, kode).join() === [rp, fp].join())) ut.push(kode)
      return
    }
    for (let d = 0; d <= 9; d++) if (!kode.includes(String(d))) rek(kode + d)
  }
  rek('')
  return ut
}

/** Koden skrives som sifre uten mellomrom (0 først er lov, derfor sammenlignes den som tekst). */
export const rettKode = (svar: string, a: string) => svar.replace(/[\s,.-]/g, '') === a

// ---------- Vektgåter

/** Alle verdier (1–20 per figur) som passer likningene. Entydig løsning gir én. */
export function vektLosninger(o: G<'weights'>): number[][] {
  const k = o.shapes.length
  const ut: number[][] = []
  const rek = (v: number[]) => {
    if (v.length === k) {
      if (o.eqs.every((e) => e.terms.reduce((s, t, i) => s + t * v[i], 0) === e.total)) ut.push([...v])
      return
    }
    for (let x = 1; x <= 20; x++) rek([...v, x])
  }
  rek([])
  return ut
}

export const vektSvar = (o: G<'weights'>, v: readonly number[]) => o.q.reduce((s, t, i) => s + t * v[i], 0)

// ---------- Felles

function ferdig(rader: BrettCelle[][], maksTegn: number, taster: string[]): Brett {
  return { rader, maksTegn, taster, antallFelt: rader.flat().filter((c) => !c.svart && !c.gitt).length }
}

registrerBrett('futoshiki', lagFutoshiki)
registrerBrett('skyscraper', lagSkyskraper)
registrerBrett('killer', lagKiller)
registrerBrett('kakuro', lagKakuro)
registrerBrett('logic', lagLogikk)
registrerBrett('nonogram', lagNonogram)
registrerBrett('numbrix', lagNumbrix)


// ---------- Fasit som tekst (lærervisningen)

const mono = (linjer: string[]) => `<code style="font-family:ui-monospace,monospace;line-height:1.5">${linjer.join('<br>')}</code>`
const rutenettTekst = (g: readonly (readonly number[])[], tegn: (v: number) => string = String) => mono(g.map((r) => r.map(tegn).join(' ').replace(/ /g, '&nbsp;')))

/** Fasiten til de nye gåtene som HTML (rutenettet som tekst). Tom tekst for andre typer. */
export function gaateFasitHtml(o: Oppg): string {
  switch (o.type) {
    case 'sudoku':
      return o.symbols || o.diag ? rutenettTekst(o.sol, (v) => (o.symbols ? o.symbols[v - 1] : String(v))) : ''
    case 'futoshiki':
    case 'skyscraper':
    case 'killer':
    case 'numbrix':
      return rutenettTekst(o.sol, (v) => (o.type === 'numbrix' ? String(v).padStart(2, '\u00a0') : String(v)))
    case 'kakuro':
      return rutenettTekst(o.sol, (v) => (v ? String(v) : '#'))
    case 'nonogram':
      return rutenettTekst(o.sol, (v) => (v ? '█' : '·'))
    case 'logic':
      return Array.from({ length: o.n }, (_, p) => `<b>Plass ${p + 1}:</b> ${o.cats.map((c, k) => c.items[o.sol[k].indexOf(p)]).join(', ')}`).join('<br>')
    case 'matchsticks':
      return o.items.map((x, i) => `<b>${'ABCDEFGHIJKL'[i]})</b> ${regnestykkeTekst(x.a)}`).join(' &nbsp;·&nbsp; ')
    case 'code':
      return `Koden er <b>${o.a}</b>`
    case 'weights':
      return `${o.shapes.map((f, i) => `${f} = ${o.sol[i]}`).join(', ')}. Svar: <b>${o.a}</b>`
    default:
      return ''
  }
}
