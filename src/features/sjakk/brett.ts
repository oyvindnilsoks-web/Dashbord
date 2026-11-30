// Raskt internt brett for sjakkmotoren (0x88-representasjon). chess.js brukes i
// brukerflaten og til å sjekke trekk; dette brettet er bare for søket, som må
// regne gjennom hundretusener av stillinger.
//
// Brikker: positive tall er hvite, negative svarte. 1 bonde, 2 springer, 3 løper,
// 4 tårn, 5 dronning, 6 konge. Felt: 0x88-indeks, rad 0 = 8. rad (a8 = 0, h1 = 0x77).

export const B = 1, S = 2, L = 3, T = 4, D = 5, K = 6

const BOKSTAV: Record<string, number> = { p: B, n: S, b: L, r: T, q: D, k: K }
const TIL_BOKSTAV = ['', 'p', 'n', 'b', 'r', 'q', 'k']

const SPRINGER = [-33, -31, -18, -14, 14, 18, 31, 33]
const KONGE = [-17, -16, -15, -1, 1, 15, 16, 17]
const LOPER = [-17, -15, 15, 17]
const TAARN = [-16, -1, 1, 16]

// Rokaderettigheter som bitmaske.
const HK = 1, HD = 2, SK = 4, SD = 8

export interface Trekk {
  fra: number
  til: number
  brikke: number
  slag: number
  forvandling: number
  /** 1 = en passant, 2 = rokade */
  spesial: number
}

interface Angre {
  trekk: Trekk
  rokade: number
  ep: number
  halv: number
}

export function feltNavn(f: number): string {
  return String.fromCharCode(97 + (f & 7)) + String(8 - (f >> 4))
}

function feltFraNavn(n: string): number {
  return (8 - Number(n[1])) * 16 + (n.charCodeAt(0) - 97)
}

export class Brett {
  felt = new Int8Array(128)
  /** 1 = hvit i trekket, -1 = svart */
  side = 1
  rokade = 0
  ep = -1
  halv = 0
  konge = [0, 0] // [hvit, svart]
  private historie: Angre[] = []

  constructor(fen: string) {
    const [plass, side, rok, ep, halv] = fen.split(' ')
    let f = 0
    for (const c of plass) {
      if (c === '/') f += 8
      else if (/\d/.test(c)) f += Number(c)
      else {
        const t = BOKSTAV[c.toLowerCase()]
        const v = c === c.toUpperCase() ? t : -t
        this.felt[f] = v
        if (t === K) this.konge[v > 0 ? 0 : 1] = f
        f++
      }
    }
    this.side = side === 'w' ? 1 : -1
    this.rokade = (rok.includes('K') ? HK : 0) | (rok.includes('Q') ? HD : 0) | (rok.includes('k') ? SK : 0) | (rok.includes('q') ? SD : 0)
    this.ep = ep && ep !== '-' ? feltFraNavn(ep) : -1
    this.halv = Number(halv) || 0
  }

  /** Er feltet angrepet av siden `av` (1 hvit, -1 svart)? */
  angrepet(f: number, av: number): boolean {
    // Bønder
    const bRet = av === 1 ? 16 : -16
    for (const d of [bRet - 1, bRet + 1]) {
      const g = f + d
      if (!(g & 0x88) && this.felt[g] === B * av) return true
    }
    for (const d of SPRINGER) {
      const g = f + d
      if (!(g & 0x88) && this.felt[g] === S * av) return true
    }
    for (const d of KONGE) {
      const g = f + d
      if (!(g & 0x88) && this.felt[g] === K * av) return true
    }
    for (const d of LOPER) {
      for (let g = f + d; !(g & 0x88); g += d) {
        const p = this.felt[g]
        if (p) {
          if (p === L * av || p === D * av) return true
          break
        }
      }
    }
    for (const d of TAARN) {
      for (let g = f + d; !(g & 0x88); g += d) {
        const p = this.felt[g]
        if (p) {
          if (p === T * av || p === D * av) return true
          break
        }
      }
    }
    return false
  }

  iSjakk(side = this.side): boolean {
    return this.angrepet(this.konge[side === 1 ? 0 : 1], -side)
  }

  /** Pseudolovlige trekk (kan sette egen konge i sjakk); `bareSlag` for rolig søk. */
  trekk(bareSlag = false): Trekk[] {
    const ut: Trekk[] = []
    const s = this.side
    const leggTil = (fra: number, til: number, brikke: number, slag: number, spesial = 0) => {
      if (Math.abs(brikke) === B && (til >> 4 === 0 || til >> 4 === 7)) {
        ut.push({ fra, til, brikke, slag, forvandling: D * s, spesial })
        if (!bareSlag) for (const u of [S, T, L]) ut.push({ fra, til, brikke, slag, forvandling: u * s, spesial })
      } else ut.push({ fra, til, brikke, slag, forvandling: 0, spesial })
    }
    for (let f = 0; f < 128; f++) {
      if (f & 0x88) { f += 7; continue }
      const p = this.felt[f]
      if (!p || Math.sign(p) !== s) continue
      const t = Math.abs(p)
      if (t === B) {
        const fram = s === 1 ? -16 : 16
        const en = f + fram
        if (!(en & 0x88) && !this.felt[en]) {
          const forv = en >> 4 === 0 || en >> 4 === 7
          if (!bareSlag || forv) leggTil(f, en, p, 0)
          const startRad = s === 1 ? 6 : 1
          if (!bareSlag && f >> 4 === startRad && !this.felt[en + fram]) leggTil(f, en + fram, p, 0)
        }
        for (const d of [fram - 1, fram + 1]) {
          const g = f + d
          if (g & 0x88) continue
          const q = this.felt[g]
          if (q && Math.sign(q) === -s) leggTil(f, g, p, q)
          else if (g === this.ep) leggTil(f, g, p, -B * s, 1)
        }
      } else if (t === S || t === K) {
        for (const d of t === S ? SPRINGER : KONGE) {
          const g = f + d
          if (g & 0x88) continue
          const q = this.felt[g]
          if (!q) { if (!bareSlag) leggTil(f, g, p, 0) }
          else if (Math.sign(q) === -s) leggTil(f, g, p, q)
        }
        if (t === K && !bareSlag) this.rokadeTrekk(f, p, ut)
      } else {
        const ret = t === L ? LOPER : t === T ? TAARN : [...LOPER, ...TAARN]
        for (const d of ret) {
          for (let g = f + d; !(g & 0x88); g += d) {
            const q = this.felt[g]
            if (!q) { if (!bareSlag) leggTil(f, g, p, 0); continue }
            if (Math.sign(q) === -s) leggTil(f, g, p, q)
            break
          }
        }
      }
    }
    return ut
  }

  private rokadeTrekk(f: number, p: number, ut: Trekk[]) {
    const s = this.side
    const [kort, lang, start] = s === 1 ? [HK, HD, 0x74] : [SK, SD, 0x04]
    if (f !== start || this.iSjakk()) return
    if (this.rokade & kort && !this.felt[f + 1] && !this.felt[f + 2] && this.felt[f + 3] === T * s
      && !this.angrepet(f + 1, -s) && !this.angrepet(f + 2, -s)) {
      ut.push({ fra: f, til: f + 2, brikke: p, slag: 0, forvandling: 0, spesial: 2 })
    }
    if (this.rokade & lang && !this.felt[f - 1] && !this.felt[f - 2] && !this.felt[f - 3] && this.felt[f - 4] === T * s
      && !this.angrepet(f - 1, -s) && !this.angrepet(f - 2, -s)) {
      ut.push({ fra: f, til: f - 2, brikke: p, slag: 0, forvandling: 0, spesial: 2 })
    }
  }

  /** Gjør trekket. Returnerer false (og angrer) hvis egen konge står i sjakk etterpå. */
  gjor(t: Trekk): boolean {
    this.historie.push({ trekk: t, rokade: this.rokade, ep: this.ep, halv: this.halv })
    const s = this.side
    this.felt[t.til] = t.forvandling || t.brikke
    this.felt[t.fra] = 0
    if (t.spesial === 1) this.felt[t.til + (s === 1 ? 16 : -16)] = 0
    if (t.spesial === 2) {
      if (t.til > t.fra) { this.felt[t.fra + 1] = this.felt[t.fra + 3]; this.felt[t.fra + 3] = 0 }
      else { this.felt[t.fra - 1] = this.felt[t.fra - 4]; this.felt[t.fra - 4] = 0 }
    }
    if (Math.abs(t.brikke) === K) this.konge[s === 1 ? 0 : 1] = t.til
    // Rokaderettigheter forsvinner når konge eller tårn flytter seg eller tårnet slås.
    for (const f of [t.fra, t.til]) {
      if (f === 0x74) this.rokade &= ~(HK | HD)
      if (f === 0x04) this.rokade &= ~(SK | SD)
      if (f === 0x77) this.rokade &= ~HK
      if (f === 0x70) this.rokade &= ~HD
      if (f === 0x07) this.rokade &= ~SK
      if (f === 0x00) this.rokade &= ~SD
    }
    this.ep = Math.abs(t.brikke) === B && Math.abs(t.til - t.fra) === 32 ? (t.fra + t.til) / 2 : -1
    this.halv = Math.abs(t.brikke) === B || t.slag ? 0 : this.halv + 1
    this.side = -s
    if (this.iSjakk(s)) {
      this.angre()
      return false
    }
    return true
  }

  angre(): void {
    const a = this.historie.pop()
    if (!a) return
    const t = a.trekk
    this.side = -this.side
    const s = this.side
    this.felt[t.fra] = t.brikke
    this.felt[t.til] = t.spesial === 1 ? 0 : t.slag
    if (t.spesial === 1) this.felt[t.til + (s === 1 ? 16 : -16)] = t.slag
    if (t.spesial === 2) {
      if (t.til > t.fra) { this.felt[t.fra + 3] = this.felt[t.fra + 1]; this.felt[t.fra + 1] = 0 }
      else { this.felt[t.fra - 4] = this.felt[t.fra - 1]; this.felt[t.fra - 1] = 0 }
    }
    if (Math.abs(t.brikke) === K) this.konge[s === 1 ? 0 : 1] = t.fra
    this.rokade = a.rokade
    this.ep = a.ep
    this.halv = a.halv
  }

  /** Lovlige trekk (filtrerer bort dem som setter egen konge i sjakk). */
  lovlige(): Trekk[] {
    return this.trekk().filter((t) => {
      const ok = this.gjor(t)
      if (ok) this.angre()
      return ok
    })
  }
}

export function trekkTilUci(t: Trekk): { from: string; to: string; promotion?: string } {
  return { from: feltNavn(t.fra), to: feltNavn(t.til), promotion: t.forvandling ? TIL_BOKSTAV[Math.abs(t.forvandling)] : undefined }
}
