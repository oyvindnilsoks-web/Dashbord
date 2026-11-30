// Blokkode i programmeringsoppgavene (sett, hvis, for hver rad) til linjer med innrykk. Samme tekst som i papirheftet.
import { vis } from './notasjon'
import type { Kode } from './typer'

export interface Kodelinje {
  innrykk: number
  type: 'sett' | 'skriv' | 'hvis' | 'for'
  html: string
}

const x = (s: unknown) => {
  let t = vis(String(s)).replace(/ and /g, ' og ').replace(/ or /g, ' eller ')
  if (t.includes("'")) t = t.replace("'", '«').replace("'", '»')
  return t
}

export function kodeLinjer(prog: readonly Kode[], innrykk = 0): Kodelinje[] {
  const ut: Kodelinje[] = []
  for (const s of prog) {
    switch (s[0]) {
      case 'sett':
        ut.push({ innrykk, type: 'sett', html: `sett <b>${s[1]}</b> til ${x(s[2])}` })
        break
      case 'skriv':
        ut.push({ innrykk, type: 'skriv', html: `skriv ut ${x(s[1])}` })
        break
      case 'hvis':
        ut.push({ innrykk, type: 'hvis', html: `hvis ${x(s[1])}:` }, ...kodeLinjer(s[2] as Kode[], innrykk + 1))
        if (s.length > 3) ut.push({ innrykk, type: 'hvis', html: 'ellers:' }, ...kodeLinjer(s[3] as Kode[], innrykk + 1))
        break
      case 'for_rad':
        ut.push({ innrykk, type: 'for', html: 'for hver rad i tabellen:' }, ...kodeLinjer(s[1] as Kode[], innrykk + 1))
        break
    }
  }
  return ut
}
