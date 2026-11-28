// Klasselister. Lagres kun i lærerens nettleser, aldri på en server.

export interface Klasse {
  id: string
  navn: string
  elever: string[]
}

/** Leser navn fra fritekst: ett per linje, eller skilt med komma/semikolon. Fjerner dubletter. */
export function parseNavn(tekst: string): string[] {
  const sett = new Set<string>()
  const ut: string[] = []
  for (const r of tekst.split(/[\n,;]+/)) {
    const navn = r.replace(/\s+/g, ' ').trim()
    const nokkel = navn.toLocaleLowerCase('nb')
    if (navn && !sett.has(nokkel)) {
      sett.add(nokkel)
      ut.push(navn)
    }
  }
  return ut
}

export function lagKlasseId(navn: string, brukt: string[]): string {
  const grunn =
    navn
      .toLocaleLowerCase('nb')
      .replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'klasse'
  let id = grunn
  for (let i = 2; brukt.includes(id); i++) id = `${grunn}-${i}`
  return id
}

/** Godtar bare gyldige klasser fra lagring; alt annet forkastes stille. */
export function lesKlasser(data: unknown): Klasse[] {
  if (!Array.isArray(data)) return []
  return data.filter(
    (k): k is Klasse =>
      typeof k?.id === 'string' &&
      typeof k?.navn === 'string' &&
      Array.isArray(k?.elever) &&
      k.elever.every((e: unknown) => typeof e === 'string'),
  )
}
