import { describe, expect, it } from 'vitest'
import { TEGNEFARGER, lagAdaptivPalett, lagGif, lagPalett, tilIndekser } from './gif'
import { MAKS_RAMMER, flytt, gifRekke, klamFps, leggTil, rensProsjekt, slett, snu, speil, spilleRekke, tikkRekke, tomRamme } from './rammer'

/** Uavhengig GIF-leser etter spesifikasjonen, brukt til å sjekke koderen. */
function lesGif(b: Uint8Array) {
  let p = 0
  const ord = () => b[p++] | (b[p++] << 8)
  const sig = String.fromCharCode(...b.slice(0, 6)); p = 6
  const bredde = ord(), hoyde = ord()
  const pakket = b[p++]; p += 2
  const palettStr = 1 << ((pakket & 7) + 1)
  p += palettStr * 3
  const rammer: number[][] = []
  const forsinkelser: number[] = []
  let loop = false
  while (p < b.length) {
    const t = b[p++]
    if (t === 0x3b) break
    if (t === 0x21) {
      const etikett = b[p++]
      if (etikett === 0xf9) { p++; p++; forsinkelser.push(ord()); p += 2 }
      else if (etikett === 0xff) { const n = b[p++]; loop = String.fromCharCode(...b.slice(p, p + n)) === 'NETSCAPE2.0'; p += n; while (b[p]) p += b[p] + 1; p++ ; continue }
      else { while (b[p]) p += b[p] + 1; p++; continue }
      continue
    }
    if (t === 0x2c) {
      p += 8; p++
      const minKode = b[p++]
      const data: number[] = []
      while (b[p]) { const n = b[p++]; data.push(...b.slice(p, p + n)); p += n }
      p++
      rammer.push(dekodLzw(data, minKode, bredde * hoyde))
    }
  }
  return { sig, bredde, hoyde, rammer, forsinkelser, loop }
}

function dekodLzw(data: number[], minKode: number, antall: number): number[] {
  const clear = 1 << minKode, slutt = clear + 1
  let bredde = minKode + 1, neste = slutt + 1
  let tabell: number[][] = []
  const nullstill = () => { tabell = []; for (let i = 0; i < clear; i++) tabell[i] = [i]; tabell[clear] = []; tabell[slutt] = []; bredde = minKode + 1; neste = slutt + 1 }
  nullstill()
  const ut: number[] = []
  let bitPos = 0
  let forrige: number[] | null = null
  const les = () => { let k = 0; for (let i = 0; i < bredde; i++, bitPos++) k |= ((data[bitPos >> 3] >> (bitPos & 7)) & 1) << i; return k }
  while (bitPos + bredde <= data.length * 8) {
    const k = les()
    if (k === clear) { nullstill(); forrige = null; continue }
    if (k === slutt) break
    let post: number[]
    if (k < neste && tabell[k]) post = tabell[k]
    else if (k === neste && forrige) post = [...forrige, forrige[0]]
    else throw new Error('ugyldig kode ' + k)
    ut.push(...post)
    if (forrige && neste < 4096) {
      tabell[neste++] = [...forrige, post[0]]
      if (neste === 1 << bredde && bredde < 12) bredde++
    }
    forrige = post
  }
  return ut.slice(0, antall)
}

describe('palett', () => {
  it('har 32 farger med tegnefargene først', () => {
    const p = lagPalett()
    expect(p).toHaveLength(32)
    expect(p[0]).toEqual([0x1b, 0x1b, 0x1b])
    expect(p[1]).toEqual([255, 255, 255])
  })
  it('finner nærmeste farge', () => {
    const p = lagPalett()
    const px = Uint8Array.from([255, 255, 255, 255, 230, 60, 50, 255, 20, 20, 20, 255])
    expect([...tilIndekser(px, p)]).toEqual([1, TEGNEFARGER.indexOf('#e53935'), 0])
  })
})

describe('lagGif', () => {
  it('lager en gyldig animert GIF som leses tilbake piksel for piksel', () => {
    const p = lagPalett()
    const B = 37, H = 23
    let s = 7
    const tilfeldig = () => ((s = (s * 16807) % 2147483647) % 32)
    const rammer = [
      new Uint8Array(B * H).fill(1),
      Uint8Array.from({ length: B * H }, (_, i) => (i % B < 10 ? 3 : 1)),
      Uint8Array.from({ length: B * H }, tilfeldig), // mye støy: tvinger fram brede koder
    ]
    const gif = lagGif(rammer, B, H, p, 17)
    const lest = lesGif(gif)
    expect(lest.sig).toBe('GIF89a')
    expect([lest.bredde, lest.hoyde]).toEqual([B, H])
    expect(lest.loop).toBe(true)
    expect(lest.forsinkelser).toEqual([17, 17, 17])
    expect(lest.rammer).toHaveLength(3)
    rammer.forEach((r, i) => expect(lest.rammer[i]).toEqual([...r]))
  })
  it('tåler store bilder som fyller hele kodetabellen', () => {
    const p = lagPalett()
    let s = 3
    const r = Uint8Array.from({ length: 320 * 240 }, () => ((s = (s * 48271) % 2147483647) % 32))
    const lest = lesGif(lagGif([r], 320, 240, p, 10))
    expect(lest.rammer[0]).toEqual([...r])
  })
})

describe('rammer', () => {
  it('legger til, kopierer, sletter, flytter og snur', () => {
    let { rammer, ny } = leggTil(['a', 'b'], 0, '')
    expect(rammer).toEqual(['a', '', 'b'])
    expect(ny).toBe(1)
    ;({ rammer, ny } = leggTil(rammer, 2, 'b'))
    expect(rammer).toEqual(['a', '', 'b', 'b'])
    ;({ rammer, ny } = flytt(rammer, 0, 1))
    expect(rammer).toEqual(['', 'a', 'b', 'b'])
    expect(ny).toBe(1)
    expect(flytt(rammer, 0, -1).ny).toBe(0)
    ;({ rammer, ny } = slett(rammer, 3, ''))
    expect(rammer).toEqual(['', 'a', 'b'])
    expect(ny).toBe(2)
    expect(slett(['x'], 0, '')).toEqual({ rammer: [''], ny: 0 })
    expect(snu([1, 2, 3])).toEqual([3, 2, 1])
  })
  it('har et tak på antall rammer', () => {
    const full = Array(MAKS_RAMMER).fill('')
    expect(leggTil(full, 3, '').rammer).toHaveLength(MAKS_RAMMER)
  })
  it('renser prosjekter, også det eldre formatet med bare bilder', () => {
    expect(rensProsjekt(null).rammer).toEqual([tomRamme()])
    const gammel = rensProsjekt({ rammer: ['', 'data:image/png;base64,AAA', 'javascript:x', 5], fps: 99 })
    expect(gammel.rammer).toEqual([tomRamme(), tomRamme('data:image/png;base64,AAA')])
    expect(gammel.fps).toBe(24)
    const ny = rensProsjekt({
      rammer: [{ bilde: 'data:image/png;base64,B', hold: 9 }, { bilde: 'https://ondt', hold: 1 }],
      bakgrunn: 'data:image/jpeg;base64,J',
      modus: 'frem-tilbake',
    })
    expect(ny.rammer).toEqual([{ bilde: 'data:image/png;base64,B', hold: 4 }])
    expect(ny.bakgrunn).toBe('data:image/jpeg;base64,J')
    expect(ny.modus).toBe('frem-tilbake')
    expect(rensProsjekt({ bakgrunn: 'data:text/html,x', modus: 'baklengs' })).toMatchObject({ bakgrunn: '', modus: 'lokke' })
    expect(klamFps(0)).toBe(1)
  })
  it('spiller i løkke eller frem og tilbake, med hold per ramme', () => {
    expect(spilleRekke(4, 'lokke')).toEqual([0, 1, 2, 3])
    expect(spilleRekke(4, 'frem-tilbake')).toEqual([0, 1, 2, 3, 2, 1])
    expect(spilleRekke(2, 'frem-tilbake')).toEqual([0, 1])
    const r = [{ hold: 1 }, { hold: 3 }, { hold: 2 }]
    expect(tikkRekke(r, 'lokke')).toEqual([0, 1, 1, 1, 2, 2])
    expect(tikkRekke(r, 'frem-tilbake')).toEqual([0, 1, 1, 1, 2, 2, 1, 1, 1])
    expect(gifRekke(r, 10, 'lokke')).toEqual([
      { indeks: 0, forsinkelse: 10 },
      { indeks: 1, forsinkelse: 30 },
      { indeks: 2, forsinkelse: 20 },
    ])
  })
  it('speiler om midtlinjen', () => {
    expect(speil(100, 640)).toBe(540)
    expect(speil(320, 640)).toBe(320)
  })
})

describe('adaptiv palett', () => {
  it('tar med de vanligste fargene og leser dem tilbake nøyaktig', () => {
    const px = (r: number, g: number, b: number, n: number) => Array.from({ length: n }, () => [r, g, b, 255]).flat()
    const bilde = Uint8Array.from([...px(255, 255, 255, 50), ...px(10, 120, 200, 20), ...px(250, 100, 0, 5)])
    const p = lagAdaptivPalett([bilde], 256)
    expect(p[0]).toEqual([255, 255, 255])
    expect(p).toContainEqual([10, 120, 200])
    expect(p).toContainEqual([250, 100, 0])
    const idx = tilIndekser(bilde, p)
    expect(p[idx[60]]).toEqual([10, 120, 200])
  })
  it('lager GIF med ulik visningstid per ramme', () => {
    const p = lagAdaptivPalett([Uint8Array.from([0, 0, 0, 255, 255, 255, 255, 255])])
    const r = new Uint8Array(4)
    const lest = lesGif(lagGif([r, r, r], 2, 2, p, [10, 30, 20]))
    expect(lest.forsinkelser).toEqual([10, 30, 20])
  })
})

import { flomfyll } from './fyll'

describe('flomfyll', () => {
  // 6×5: en «vegg» av svarte piksler i kolonne 3 deler bildet i to.
  const lag = () => {
    const d = new Uint8Array(6 * 5 * 4) // alt gjennomsiktig
    for (let y = 0; y < 5; y++) d.set([0, 0, 0, 255], (y * 6 + 3) * 4)
    return d
  }
  const farge = (d: Uint8Array, x: number, y: number) => [...d.slice((y * 6 + x) * 4, (y * 6 + x) * 4 + 4)]
  it('fyller bare området på samme side av streken', () => {
    const d = lag()
    expect(flomfyll(d, 6, 5, 0, 0, [255, 0, 0, 255])).toBe(15)
    expect(farge(d, 2, 4)).toEqual([255, 0, 0, 255])
    expect(farge(d, 3, 2)).toEqual([0, 0, 0, 255])
    expect(farge(d, 4, 2)).toEqual([0, 0, 0, 0])
  })
  it('gjør ingenting utenfor bildet eller med samme farge', () => {
    const d = lag()
    expect(flomfyll(d, 6, 5, 9, 9, [255, 0, 0, 255])).toBe(0)
    expect(flomfyll(d, 6, 5, 3, 0, [0, 0, 0, 255])).toBe(0)
  })
})
