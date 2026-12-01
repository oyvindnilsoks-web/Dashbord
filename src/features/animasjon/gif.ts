// Liten GIF89a-koder for animasjonsstudioet. Ren logikk uten DOM: tar inn rammer som
// palettindekser og gir tilbake bytene til en animert GIF som går i løkke.

export type Rgb = [number, number, number]

/** Fargene elevene tegner med. Hvit er også bakgrunnen. */
export const TEGNEFARGER: string[] = [
  '#1b1b1b', '#ffffff', '#8a8f98', '#e53935', '#fb8c00', '#fdd835', '#43a047',
  '#1e88e5', '#4fc3f7', '#8e24aa', '#ec407a', '#6d4c41', '#f1c27d',
]

export function hexTilRgb(hex: string): Rgb {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/**
 * GIF-paletten: tegnefargene, pluss hver farge blandet halvt med hvitt (myke kanter mot
 * den hvite bakgrunnen), fylt opp til 32 farger.
 */
export function lagPalett(farger: string[] = TEGNEFARGER): Rgb[] {
  const p: Rgb[] = farger.map(hexTilRgb)
  for (const [r, g, b] of [...p]) {
    if (r === 255 && g === 255 && b === 255) continue
    p.push([Math.round((r + 255) / 2), Math.round((g + 255) / 2), Math.round((b + 255) / 2)])
  }
  while (p.length < 32) p.push([0, 0, 0])
  return p.slice(0, 32)
}

/**
 * Lager en palett med opptil `maks` farger tilpasset bildene (popularitet i 15-bits bøtter,
 * snittfargen i hver bøtte). Gir mye penere GIF-er med egne farger, stempler og bakgrunnsbilder.
 */
export function lagAdaptivPalett(bilder: (Uint8ClampedArray | Uint8Array)[], maks = 256): Rgb[] {
  const antall = new Uint32Array(32768)
  const sumR = new Float64Array(32768)
  const sumG = new Float64Array(32768)
  const sumB = new Float64Array(32768)
  for (const d of bilder) {
    for (let i = 0; i < d.length; i += 4) {
      const k = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3)
      antall[k]++
      sumR[k] += d[i]
      sumG[k] += d[i + 1]
      sumB[k] += d[i + 2]
    }
  }
  const brukt: number[] = []
  for (let k = 0; k < 32768; k++) if (antall[k]) brukt.push(k)
  brukt.sort((a, b) => antall[b] - antall[a])
  const p: Rgb[] = brukt.slice(0, maks).map((k) => [Math.round(sumR[k] / antall[k]), Math.round(sumG[k] / antall[k]), Math.round(sumB[k] / antall[k])])
  if (!p.length) p.push([255, 255, 255])
  while (p.length < 2) p.push([0, 0, 0])
  return p
}

/** Gjør RGBA-piksler (allerede lagt på hvit bakgrunn) om til nærmeste palettfarge. */
export function tilIndekser(rgba: Uint8ClampedArray | Uint8Array, palett: Rgb[]): Uint8Array {
  const ut = new Uint8Array(rgba.length / 4)
  const husk = new Map<number, number>()
  for (let i = 0, j = 0; i < rgba.length; i += 4, j++) {
    const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2]
    const nokkel = (r << 16) | (g << 8) | b
    let idx = husk.get(nokkel)
    if (idx === undefined) {
      let best = Infinity
      idx = 0
      for (let k = 0; k < palett.length; k++) {
        const [pr, pg, pb] = palett[k]
        const d = (r - pr) * (r - pr) * 0.3 + (g - pg) * (g - pg) * 0.59 + (b - pb) * (b - pb) * 0.11
        if (d < best) { best = d; idx = k }
      }
      husk.set(nokkel, idx)
    }
    ut[j] = idx
  }
  return ut
}

/** LZW-komprimering slik GIF krever den, pakket i delblokker på maks 255 byte. */
export function lzw(indekser: Uint8Array, minKode: number): number[] {
  const clear = 1 << minKode
  const slutt = clear + 1
  const ut: number[] = []
  let bitBuffer = 0
  let bitAntall = 0
  let kodeBredde = minKode + 1
  let nesteKode = slutt + 1
  let tabell = new Map<number, number>()
  const skriv = (kode: number) => {
    bitBuffer |= kode << bitAntall
    bitAntall += kodeBredde
    while (bitAntall >= 8) {
      ut.push(bitBuffer & 255)
      bitBuffer >>>= 8
      bitAntall -= 8
    }
  }
  skriv(clear)
  let prefiks = indekser.length ? indekser[0] : 0
  for (let i = 1; i < indekser.length; i++) {
    const k = indekser[i]
    const nokkel = (prefiks << 8) | k
    const finnes = tabell.get(nokkel)
    if (finnes !== undefined) {
      prefiks = finnes
      continue
    }
    skriv(prefiks)
    if (nesteKode < 4096) {
      tabell.set(nokkel, nesteKode++)
      if (nesteKode > 1 << kodeBredde && kodeBredde < 12) kodeBredde++
    } else {
      skriv(clear)
      tabell = new Map()
      nesteKode = slutt + 1
      kodeBredde = minKode + 1
    }
    prefiks = k
  }
  skriv(prefiks)
  skriv(slutt)
  if (bitAntall > 0) ut.push(bitBuffer & 255)
  // Delblokker
  const blokker: number[] = []
  for (let i = 0; i < ut.length; i += 255) {
    const del = ut.slice(i, i + 255)
    blokker.push(del.length, ...del)
  }
  blokker.push(0)
  return blokker
}

/**
 * Lager en animert GIF. `rammer` er palettindekser (bredde × høyde hver),
 * `forsinkelse` er i hundredels sekunder (ett tall for alle, eller ett per ramme). Spilles i løkke.
 */
export function lagGif(rammer: Uint8Array[], bredde: number, hoyde: number, palett: Rgb[], forsinkelse: number | number[]): Uint8Array {
  const bits = Math.max(1, Math.ceil(Math.log2(palett.length)))
  const storrelse = 1 << bits
  const b: number[] = []
  const ord = (n: number) => b.push(n & 255, (n >> 8) & 255)
  const tekst = (s: string) => { for (const c of s) b.push(c.charCodeAt(0)) }
  tekst('GIF89a')
  ord(bredde)
  ord(hoyde)
  b.push(0x80 | 0x70 | (bits - 1), 0, 0)
  for (let i = 0; i < storrelse; i++) b.push(...(palett[i] ?? [0, 0, 0]))
  // NETSCAPE2.0: spill i løkke for alltid
  b.push(0x21, 0xff, 0x0b)
  tekst('NETSCAPE2.0')
  b.push(0x03, 0x01, 0x00, 0x00, 0x00)
  const minKode = Math.max(2, bits)
  rammer.forEach((r, i) => {
    const f = Array.isArray(forsinkelse) ? forsinkelse[i] ?? forsinkelse[forsinkelse.length - 1] : forsinkelse
    b.push(0x21, 0xf9, 0x04, 0x04)
    ord(Math.max(2, Math.round(f)))
    b.push(0x00, 0x00)
    b.push(0x2c)
    ord(0); ord(0); ord(bredde); ord(hoyde)
    b.push(0x00, minKode)
    for (const x of lzw(r, minKode)) b.push(x)
  })
  b.push(0x3b)
  return Uint8Array.from(b)
}
