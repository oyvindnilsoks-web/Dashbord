// Bøtte-fyll (flomfyll) på rå RGBA-piksler. Ren logikk: virker på ImageData.data fra et lerret.

/**
 * Fyller området rundt (x, y) som har samme farge som startpunktet (innenfor `toleranse`
 * per kanal, så myke kanter fra pennen også fylles) med `farge` [r, g, b, a].
 * Returnerer antall piksler som ble fylt.
 */
export function flomfyll(
  data: Uint8ClampedArray | Uint8Array,
  bredde: number,
  hoyde: number,
  x: number,
  y: number,
  farge: [number, number, number, number],
  toleranse = 48,
): number {
  x = Math.floor(x)
  y = Math.floor(y)
  if (x < 0 || y < 0 || x >= bredde || y >= hoyde) return 0
  const start = (y * bredde + x) * 4
  const mal = [data[start], data[start + 1], data[start + 2], data[start + 3]]
  if (mal.every((v, i) => Math.abs(v - farge[i]) <= 2)) return 0 // samme farge fra før
  const likner = (i: number) =>
    Math.abs(data[i] - mal[0]) <= toleranse &&
    Math.abs(data[i + 1] - mal[1]) <= toleranse &&
    Math.abs(data[i + 2] - mal[2]) <= toleranse &&
    Math.abs(data[i + 3] - mal[3]) <= toleranse
  const sett = new Uint8Array(bredde * hoyde)
  const stabel = [x, y]
  let antall = 0
  while (stabel.length) {
    const py = stabel.pop()!
    let px = stabel.pop()!
    // Gå til venstre kant av denne raden, og fyll mot høyre (skanlinje).
    while (px > 0 && !sett[py * bredde + px - 1] && likner((py * bredde + px - 1) * 4)) px--
    let opp = false
    let ned = false
    for (; px < bredde; px++) {
      const p = py * bredde + px
      if (sett[p] || !likner(p * 4)) break
      sett[p] = 1
      data.set(farge, p * 4)
      antall++
      for (const [ny, flagg] of [[py - 1, 'opp'], [py + 1, 'ned']] as const) {
        if (ny < 0 || ny >= hoyde) continue
        const q = ny * bredde + px
        const kan = !sett[q] && likner(q * 4)
        const aktiv = flagg === 'opp' ? opp : ned
        if (kan && !aktiv) stabel.push(px, ny)
        if (flagg === 'opp') opp = kan
        else ned = kan
      }
    }
  }
  return antall
}
