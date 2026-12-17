// Ren logikk for appregisteret. Ingen DOM- eller nettverksavhengigheter.

export type AppStatus = 'live' | 'dev' | 'idea'

export interface Lenke {
  navn: string
  url: string
}

/** Samme form som `tavla.json` i hver app-repo. */
export interface TavlaApp {
  id: string
  navn: string
  kort: string
  fag: string[]
  trinn: string
  status: AppStatus
  /** Adressen elevene åpner. Mangler for idéer og for verktøy som er bygget inn i Tavla. */
  url?: string
  /** Verktøy som ligger inne i Tavla og åpnes på `#<id>`. */
  intern?: boolean
  /** Adressen QR-koden peker til, hvis den skiller seg fra `url` (kan være `#…` for interne verktøy). */
  elevUrl?: string
  /** Kort lenke elevene kan skrive inn (f.eks. bit.ly), vises stort i appvinduet. */
  kortlenke?: string
  laerer: Lenke[]
  ikon: string
  farge: [string, string]
  repo?: string
  /** Lengre beskrivelse til «Les mer»-siden (#om/<id>). */
  lesMer?: LesMer
}

export interface LesMer {
  ingress: string
  /** Slik bruker du appen i timen, steg for steg. */
  bruk: string[]
  tips?: string[]
  skjermbilder: { bilde: string; tekst: string }[]
  /** Kort demovideo (mp4 i public/video/) som vises øverst på «Les mer»-siden. */
  video?: { fil: string; plakat: string; tekst: string }
}

export const statusTekst: Record<AppStatus, string> = {
  live: 'I bruk',
  dev: 'Under arbeid',
  idea: 'Idé',
}

const statusRekkefolge: Record<AppStatus, number> = { live: 0, dev: 1, idea: 2 }

/** Sjekker ett manifest og returnerer en liste med feil (tom = gyldig). */
export function validerManifest(m: unknown): string[] {
  const feil: string[] = []
  if (typeof m !== 'object' || m === null) return ['Manifestet er ikke et objekt']
  const a = m as Record<string, unknown>
  for (const felt of ['id', 'navn', 'kort', 'trinn', 'ikon']) {
    if (typeof a[felt] !== 'string' || !(a[felt] as string).trim()) feil.push(`Mangler «${felt}»`)
  }
  if (typeof a.id === 'string' && !/^[a-z0-9-]+$/.test(a.id)) feil.push('«id» kan bare ha små bokstaver, tall og bindestrek')
  if (!Array.isArray(a.fag) || a.fag.length === 0) feil.push('«fag» må være en liste med minst ett fag')
  if (!['live', 'dev', 'idea'].includes(a.status as string)) feil.push('«status» må være live, dev eller idea')
  if (a.status !== 'idea' && !a.intern && typeof a.url !== 'string') feil.push('«url» mangler (påkrevd unntatt for idéer og interne verktøy)')
  if (a.intern && a.url !== undefined) feil.push('Interne verktøy skal ikke ha «url»')
  if (typeof a.url === 'string' && !/^https:\/\//.test(a.url)) feil.push('«url» må starte med https://')
  if (a.kortlenke !== undefined && (typeof a.kortlenke !== 'string' || !/^https:\/\//.test(a.kortlenke)))
    feil.push('«kortlenke» må starte med https://')
  if (!Array.isArray(a.farge) || a.farge.length !== 2) feil.push('«farge» må være to fargekoder')
  if (!Array.isArray(a.laerer)) feil.push('«laerer» må være en liste (kan være tom)')
  if (a.lesMer !== undefined) {
    const l = a.lesMer as Partial<LesMer>
    if (typeof l.ingress !== 'string' || !l.ingress.trim()) feil.push('«lesMer.ingress» mangler')
    if (!Array.isArray(l.bruk) || l.bruk.length === 0) feil.push('«lesMer.bruk» må ha minst ett punkt')
    if (!Array.isArray(l.skjermbilder) || l.skjermbilder.some((b) => typeof b?.bilde !== 'string' || !b.bilde.startsWith('/skjermbilder/') || typeof b?.tekst !== 'string'))
      feil.push('«lesMer.skjermbilder» må være en liste med { bilde: "/skjermbilder/…", tekst }')
    if (l.video !== undefined && (!l.video.fil?.startsWith('/video/') || !l.video.plakat?.startsWith('/video/') || !l.video.tekst?.trim()))
      feil.push('«lesMer.video» må være { fil: "/video/…", plakat: "/video/…", tekst }')
  }
  return feil
}

/** Validerer hele registeret, inkludert at ingen id-er går igjen. */
export function validerRegister(liste: unknown[]): string[] {
  const feil: string[] = []
  const sett = new Set<string>()
  liste.forEach((m, i) => {
    const id = (m as { id?: string })?.id ?? `#${i}`
    validerManifest(m).forEach((f) => feil.push(`${id}: ${f}`))
    if (sett.has(id)) feil.push(`${id}: id-en er brukt flere ganger`)
    sett.add(id)
  })
  return feil
}

/** Normaliserer tekst for søk: små bokstaver, uten tankestrek-varianter. */
function norm(s: string) {
  return s.toLowerCase().replace(/[–—]/g, '-')
}

/**
 * Filtrerer på fritekst. Alle ord i søket må treffe navn, fag, trinn eller beskrivelse.
 * Et tall treffer også trinnintervaller: «7» treffer «5–10».
 */
export function filtrerApper(apper: TavlaApp[], sok: string): TavlaApp[] {
  const ord = norm(sok).split(/\s+/).filter(Boolean)
  if (!ord.length) return sorterApper(apper)
  return sorterApper(
    apper.filter((a) => {
      const tekst = norm([a.navn, a.kort, a.fag.join(' '), a.trinn].join(' '))
      return ord.every((o) => {
        const tall = Number(o.replace(/\.$/, ''))
        if (Number.isInteger(tall) && tall > 0) return passerTrinn(a.trinn, tall)
        return tekst.includes(o)
      })
    }),
  )
}

/** «5–10» → 7 gir true; «7» → 7 gir true. */
export function passerTrinn(trinn: string, n: number): boolean {
  const m = norm(trinn).match(/^(\d+)(?:\s*-\s*(\d+))?$/)
  if (!m) return false
  const fra = Number(m[1])
  const til = m[2] ? Number(m[2]) : fra
  return n >= fra && n <= til
}

/** Live først, så under arbeid, så idéer. Innenfor hver gruppe beholdes registerets rekkefølge. */
export function sorterApper(apper: TavlaApp[]): TavlaApp[] {
  return [...apper].sort((a, b) => statusRekkefolge[a.status] - statusRekkefolge[b.status])
}

export function hilsen(time: number): string {
  if (time < 5) return 'God natt'
  if (time < 10) return 'God morgen'
  if (time < 17) return 'God dag'
  return 'God kveld'
}

/** Adressen «Åpne app» går til. Interne verktøy åpnes i samme fane. */
export function apneUrl(app: TavlaApp): string | null {
  if (app.intern) return `#${app.id}`
  return app.url ?? null
}

/** Full adresse for QR-koden. `opprinnelse` er f.eks. `location.origin`. */
export function qrUrl(app: TavlaApp, opprinnelse: string): string | null {
  const mal = app.elevUrl ?? (app.intern ? `#${app.id}` : app.url)
  if (!mal) return null
  return new URL(mal, opprinnelse + '/').toString()
}

/** Kortlenken uten https:// – slik elevene skriver den inn. */
export function visKortlenke(app: TavlaApp): string | null {
  return app.kortlenke ? app.kortlenke.replace(/^https?:\/\//, '') : null
}
