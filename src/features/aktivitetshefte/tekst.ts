// Tekstbehandling for aktivitetsheftet: formatering, luker, merkeoppgaver og sammenligning av svar.

export interface Formatert {
  tekst: string
  fet?: boolean
  kursiv?: boolean
}

/** Deler `**fet**` og `*kursiv*` opp i biter. Alt annet er vanlig tekst. */
export function formater(tekst: string): Formatert[] {
  const ut: Formatert[] = []
  const re = /\*\*(.+?)\*\*|\*(.+?)\*/g
  let sist = 0
  for (let m = re.exec(tekst); m; m = re.exec(tekst)) {
    if (m.index > sist) ut.push({ tekst: tekst.slice(sist, m.index) })
    if (m[1] !== undefined) ut.push({ tekst: m[1], fet: true })
    else ut.push({ tekst: m[2], kursiv: true })
    sist = m.index + m[0].length
  }
  if (sist < tekst.length) ut.push({ tekst: tekst.slice(sist) })
  return ut
}

/** Fjerner formateringstegn, f.eks. til aria-etiketter. */
export function rensFormat(tekst: string): string {
  return formater(tekst).map((b) => b.tekst).join('')
}

// ---------- Sammenligning

/**
 * Gjør et svar sammenlignbart. Standard: store/små bokstaver, ekstra mellomrom, typografiske
 * apostrofer og punktum/spørsmålstegn/utropstegn til slutt spiller ingen rolle.
 * `streng`: bare mellomrom og apostrofer normaliseres (oppgaver om stor forbokstav og tegnsetting).
 */
export function normaliser(s: string, streng = false): string {
  let t = s
    .normalize('NFC')
    .replace(/[‘’ʼ`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/ ([,.!?;:])/g, '$1')
    .replace(/([,;:])(?=[^\s\d])/g, '$1 ')
    .trim()
  if (!streng) t = t.toLowerCase().replace(/[.!?]+$/, '').trim()
  return t
}

export function erRiktig(svar: string, fasit: readonly string[], streng = false): boolean {
  const s = normaliser(svar, streng)
  if (!s) return false
  return fasit.some((f) => normaliser(f, streng) === s)
}

// ---------- Luker: «I {am} so excited!» · «{was|were}» · «{}» (åpen)

export type LukeDel = string | { svar: string[] }

export function parseLuker(linje: string): LukeDel[] {
  const ut: LukeDel[] = []
  const re = /\{([^}]*)\}/g
  let sist = 0
  for (let m = re.exec(linje); m; m = re.exec(linje)) {
    if (m.index > sist) ut.push(linje.slice(sist, m.index))
    ut.push({ svar: m[1] ? m[1].split('|').map((x) => x.trim()) : [] })
    sist = m.index + m[0].length
  }
  if (sist < linje.length) ut.push(linje.slice(sist))
  return ut
}

/** Alle luker i en oppgave, i rekkefølge (indeksen brukes som nøkkel i lagringen). */
export function alleLuker(linjer: readonly string[]): { svar: string[] }[] {
  return linjer.flatMap((l) => parseLuker(l).filter((d): d is { svar: string[] } => typeof d !== 'string'))
}

// ---------- Merk: «The [small|A] [cat|N] sleeps.»

export type MerkBit = { tekst: string; trykkbar: false } | { tekst: string; trykkbar: true; fasit: string | null; nr: number }

/** Deler en tekst i trykkbare ord (eller bokstaver) og alt imellom. `nr` teller trykkfelt fra `start`. */
export function parseMerk(tekst: string, bokstaver = false, start = 0): MerkBit[] {
  const ut: MerkBit[] = []
  let nr = start
  const re = /\[([^\]|]+)(?:\|([^\]]*))?\]|([A-Za-zÀ-ÿ0-9'’-]+)|([^[A-Za-zÀ-ÿ0-9'’-]+)/g
  for (let m = re.exec(tekst); m; m = re.exec(tekst)) {
    if (m[1] !== undefined) {
      ut.push({ tekst: m[1], trykkbar: true, fasit: m[2]?.trim() || null, nr: nr++ })
    } else if (m[3] !== undefined) {
      if (bokstaver) for (const b of m[3]) ut.push({ tekst: b, trykkbar: true, fasit: null, nr: nr++ })
      else ut.push({ tekst: m[3], trykkbar: true, fasit: null, nr: nr++ })
    } else {
      ut.push({ tekst: m[4], trykkbar: false })
    }
  }
  return ut
}

/** Alle trykkfelt i en merkeoppgave, nummerert fortløpende over alle tekstene. */
export function merkFelt(tekster: readonly string[], bokstaver = false): { tekst: string; fasit: string | null }[][] {
  let start = 0
  return tekster.map((t) => {
    const biter = parseMerk(t, bokstaver, start).filter((b) => b.trykkbar) as Extract<MerkBit, { trykkbar: true }>[]
    start += biter.length
    return biter.map((b) => ({ tekst: b.tekst, fasit: b.fasit }))
  })
}

/** Neste kategori når eleven trykker: ingen → første → … → siste → ingen. */
export function nesteKategori(naa: string | null, koder: readonly string[]): string | null {
  if (naa === null) return koder[0] ?? null
  const i = koder.indexOf(naa)
  return i < 0 || i === koder.length - 1 ? null : koder[i + 1]
}
