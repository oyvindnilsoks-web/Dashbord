// Ren logikk for hjemskjermen som «skrivebord»: rekkefølge, mapper, dokk, skjulte apper
// og bakgrunn. Oppsettet lagres bare på enheten (localStorage), aldri på en server.

export interface AppElement {
  type: 'app'
  id: string
}
export interface MappeElement {
  type: 'mappe'
  id: string
  navn: string
  apper: string[]
}
export type Element = AppElement | MappeElement

export type Ikonstorrelse = 'liten' | 'middels' | 'stor'

export interface Oppsett {
  versjon: 1
  elementer: Element[]
  /** Apper festet i dokken nederst (snarveier; de står også på skjermen). */
  dokk: string[]
  /** Apper som er skjult fra hjemskjermen (kan hentes fram i innstillingene). */
  skjult: string[]
  /** Id fra BAKGRUNNER, eller 'egen' for et eget bilde. */
  bakgrunn: string
  ikonstorrelse: Ikonstorrelse
  visWidgets: boolean
  notat: string
}

export const MAKS_DOKK = 6
export const MAKS_NOTAT = 600

export interface Bakgrunn {
  id: string
  navn: string
  css: string
}

/** Ferdige bakgrunner. Alle er mørke, så hvit tekst og glass-flatene er lesbare. */
export const BAKGRUNNER: Bakgrunn[] = [
  {
    id: 'standard',
    navn: 'Tavla',
    css: 'radial-gradient(60% 70% at 12% 8%, #1f5e5a 0%, transparent 60%), radial-gradient(50% 60% at 90% 18%, #3b2f6e 0%, transparent 65%), radial-gradient(70% 60% at 60% 105%, #6b3a1e 0%, transparent 60%), #11151c',
  },
  {
    id: 'nordlys',
    navn: 'Nordlys',
    css: 'radial-gradient(80% 50% at 30% 0%, #1fae7a 0%, transparent 60%), radial-gradient(60% 50% at 85% 10%, #6a3fd1 0%, transparent 60%), linear-gradient(180deg, #071a24 0%, #050b14 100%)',
  },
  {
    id: 'hav',
    navn: 'Hav',
    css: 'radial-gradient(70% 60% at 20% 10%, #1e6fa8 0%, transparent 60%), radial-gradient(60% 60% at 90% 90%, #0f8a8a 0%, transparent 60%), linear-gradient(160deg, #0a1a2e, #06101c)',
  },
  {
    id: 'skog',
    navn: 'Skog',
    css: 'radial-gradient(70% 60% at 15% 15%, #3f7a35 0%, transparent 60%), radial-gradient(60% 60% at 85% 85%, #6b5a1e 0%, transparent 60%), linear-gradient(160deg, #10200f, #0a130a)',
  },
  {
    id: 'solnedgang',
    navn: 'Solnedgang',
    css: 'radial-gradient(80% 60% at 50% 110%, #d9572b 0%, transparent 60%), radial-gradient(60% 50% at 80% 20%, #8a2d6b 0%, transparent 60%), linear-gradient(180deg, #1b1030, #2a1020)',
  },
  {
    id: 'kritt',
    navn: 'Krittavle',
    css: 'radial-gradient(90% 80% at 50% 40%, #2f4a3a 0%, #1c2d23 70%), #16241c',
  },
  {
    id: 'natt',
    navn: 'Natt',
    css: 'radial-gradient(1px 1px at 20% 30%, #fff8 50%, transparent 51%), radial-gradient(1px 1px at 70% 20%, #fff6 50%, transparent 51%), radial-gradient(1.5px 1.5px at 40% 70%, #fff7 50%, transparent 51%), radial-gradient(1px 1px at 85% 60%, #fff5 50%, transparent 51%), linear-gradient(180deg, #0b1026, #05070f)',
  },
  {
    id: 'grafitt',
    navn: 'Grafitt',
    css: 'linear-gradient(160deg, #262a31, #15181d)',
  },
]

export function standardOppsett(appIder: string[], dokk: string[] = []): Oppsett {
  return {
    versjon: 1,
    elementer: appIder.map((id) => ({ type: 'app', id })),
    dokk: dokk.filter((d) => appIder.includes(d)).slice(0, MAKS_DOKK),
    skjult: [],
    bakgrunn: 'standard',
    ikonstorrelse: 'middels',
    visWidgets: true,
    notat: '',
  }
}

/** Alle app-id-er som står på skjermen, også dem i mapper. */
export function apperPaaSkjermen(o: Oppsett): string[] {
  return o.elementer.flatMap((e) => (e.type === 'app' ? [e.id] : e.apper))
}

/**
 * Leser tilbake et lagret (eller importert) oppsett og gjør det gyldig mot dagens appregister:
 * ukjente apper fjernes, nye apper legges til sist, duplikater og tomme mapper forsvinner.
 */
export function rensOppsett(lagret: unknown, appIder: string[], standardDokk: string[] = []): Oppsett {
  const std = standardOppsett(appIder, standardDokk)
  if (typeof lagret !== 'object' || lagret === null) return std
  const l = lagret as Partial<Oppsett>
  const kjente = new Set(appIder)
  const brukt = new Set<string>()
  const ta = (id: unknown): id is string => {
    if (typeof id !== 'string' || !kjente.has(id) || brukt.has(id)) return false
    brukt.add(id)
    return true
  }
  const mappeIder = new Set<string>()
  const elementer: Element[] = []
  for (const e of Array.isArray(l.elementer) ? l.elementer : []) {
    if (e?.type === 'app' && ta(e.id)) elementer.push({ type: 'app', id: e.id })
    else if (e?.type === 'mappe' && typeof e.id === 'string' && !mappeIder.has(e.id) && Array.isArray(e.apper)) {
      const apper = e.apper.filter(ta)
      if (!apper.length) continue
      mappeIder.add(e.id)
      const navn = typeof e.navn === 'string' && e.navn.trim() ? e.navn.trim().slice(0, 40) : 'Mappe'
      elementer.push({ type: 'mappe', id: e.id, navn, apper })
    }
  }
  const skjult = Array.isArray(l.skjult) ? [...new Set(l.skjult.filter((id) => kjente.has(id as string)))] : []
  // Nye apper (som ikke står noe sted og ikke er skjult) havner sist.
  for (const id of appIder) if (!brukt.has(id) && !skjult.includes(id)) elementer.push({ type: 'app', id })
  // Skjulte apper som likevel står på skjermen, er ikke skjult.
  const paaSkjermen = new Set(elementer.flatMap((e) => (e.type === 'app' ? [e.id] : e.apper)))
  const dokk = Array.isArray(l.dokk) ? [...new Set(l.dokk.filter((id) => kjente.has(id as string)))].slice(0, MAKS_DOKK) : std.dokk
  return {
    versjon: 1,
    elementer,
    dokk,
    skjult: skjult.filter((id) => !paaSkjermen.has(id)),
    bakgrunn: typeof l.bakgrunn === 'string' && (l.bakgrunn === 'egen' || BAKGRUNNER.some((b) => b.id === l.bakgrunn)) ? l.bakgrunn : 'standard',
    ikonstorrelse: l.ikonstorrelse === 'liten' || l.ikonstorrelse === 'stor' ? l.ikonstorrelse : 'middels',
    visWidgets: typeof l.visWidgets === 'boolean' ? l.visWidgets : true,
    notat: typeof l.notat === 'string' ? l.notat.slice(0, MAKS_NOTAT) : '',
  }
}

function indeksAv(o: Oppsett, id: string): number {
  return o.elementer.findIndex((e) => e.id === id)
}

/** Flytter et element (app eller mappe) til plassen `til` i listen. */
export function flytt(o: Oppsett, id: string, til: number): Oppsett {
  const fra = indeksAv(o, id)
  if (fra < 0) return o
  const liste = [...o.elementer]
  const [e] = liste.splice(fra, 1)
  liste.splice(Math.max(0, Math.min(til > fra ? til - 1 : til, liste.length)), 0, e)
  return { ...o, elementer: liste }
}

/** Flytter et element ett steg (tastatur: piltaster i redigeringsmodus). */
export function flyttSteg(o: Oppsett, id: string, steg: number): Oppsett {
  const fra = indeksAv(o, id)
  if (fra < 0) return o
  const til = Math.max(0, Math.min(fra + steg, o.elementer.length - 1))
  return flytt(o, id, til > fra ? til + 1 : til)
}

function nyMappeId(o: Oppsett): string {
  let n = 1
  while (o.elementer.some((e) => e.id === `mappe-${n}`)) n++
  return `mappe-${n}`
}

/**
 * Slipper app `appId` oppå `malId`. Er målet en app, lages en ny mappe på målets plass;
 * er målet en mappe, legges appen i den. `navn` foreslås av UI-et (f.eks. felles fag).
 */
export function slippPaa(o: Oppsett, appId: string, malId: string, navn = 'Ny mappe'): Oppsett {
  if (appId === malId) return o
  const kilde = o.elementer.find((e) => e.id === appId)
  const mal = o.elementer.find((e) => e.id === malId)
  if (!kilde || kilde.type !== 'app' || !mal) return o
  if (mal.type === 'mappe') {
    return {
      ...o,
      elementer: o.elementer
        .filter((e) => e.id !== appId)
        .map((e) => (e.id === malId && e.type === 'mappe' ? { ...e, apper: [...e.apper, appId] } : e)),
    }
  }
  const mappe: MappeElement = { type: 'mappe', id: nyMappeId(o), navn, apper: [malId, appId] }
  return {
    ...o,
    elementer: o.elementer.filter((e) => e.id !== appId).map((e) => (e.id === malId ? mappe : e)),
  }
}

/** Tar en app ut av en mappe og legger den rett etter mappen. Tom mappe forsvinner. */
export function taUt(o: Oppsett, mappeId: string, appId: string): Oppsett {
  const i = indeksAv(o, mappeId)
  const m = o.elementer[i]
  if (!m || m.type !== 'mappe' || !m.apper.includes(appId)) return o
  const igjen = m.apper.filter((a) => a !== appId)
  const liste = [...o.elementer]
  liste.splice(i, 1, ...(igjen.length ? [{ ...m, apper: igjen }] : []), { type: 'app', id: appId })
  return { ...o, elementer: liste }
}

/** Ny rekkefølge inne i en mappe. */
export function flyttIMappe(o: Oppsett, mappeId: string, appId: string, til: number): Oppsett {
  return {
    ...o,
    elementer: o.elementer.map((e) => {
      if (e.id !== mappeId || e.type !== 'mappe') return e
      const fra = e.apper.indexOf(appId)
      if (fra < 0) return e
      const apper = [...e.apper]
      apper.splice(fra, 1)
      apper.splice(Math.max(0, Math.min(til > fra ? til - 1 : til, apper.length)), 0, appId)
      return { ...e, apper }
    }),
  }
}

export function giNavn(o: Oppsett, mappeId: string, navn: string): Oppsett {
  const rent = navn.trim().slice(0, 40)
  if (!rent) return o
  return { ...o, elementer: o.elementer.map((e) => (e.id === mappeId && e.type === 'mappe' ? { ...e, navn: rent } : e)) }
}

/** Løser opp en mappe: appene legges tilbake på mappens plass. */
export function losOppMappe(o: Oppsett, mappeId: string): Oppsett {
  const i = indeksAv(o, mappeId)
  const m = o.elementer[i]
  if (!m || m.type !== 'mappe') return o
  const liste = [...o.elementer]
  liste.splice(i, 1, ...m.apper.map((id): AppElement => ({ type: 'app', id })))
  return { ...o, elementer: liste }
}

export function skjul(o: Oppsett, appId: string): Oppsett {
  if (!apperPaaSkjermen(o).includes(appId)) return o
  const elementer: Element[] = []
  for (const e of o.elementer) {
    if (e.type === 'app') {
      if (e.id !== appId) elementer.push(e)
    } else {
      const apper = e.apper.filter((a) => a !== appId)
      if (apper.length) elementer.push({ ...e, apper })
    }
  }
  return { ...o, elementer, skjult: [...o.skjult, appId], dokk: o.dokk.filter((d) => d !== appId) }
}

export function visIgjen(o: Oppsett, appId: string): Oppsett {
  if (!o.skjult.includes(appId)) return o
  return { ...o, skjult: o.skjult.filter((s) => s !== appId), elementer: [...o.elementer, { type: 'app', id: appId }] }
}

/** Fester eller løsner en app i dokken. Dokken har plass til MAKS_DOKK apper. */
export function vekslDokk(o: Oppsett, appId: string): Oppsett {
  if (o.dokk.includes(appId)) return { ...o, dokk: o.dokk.filter((d) => d !== appId) }
  if (o.dokk.length >= MAKS_DOKK) return o
  return { ...o, dokk: [...o.dokk, appId] }
}

/** Foreslår et mappenavn ut fra fagene appene har felles (f.eks. «Engelsk»). */
export function foreslaMappenavn(fag: string[][]): string {
  if (!fag.length) return 'Ny mappe'
  const felles = fag[0].filter((f) => fag.every((liste) => liste.includes(f)))
  const f = felles.find((x) => x !== 'alle fag') ?? (felles.length ? 'verktøy' : '')
  return f ? f.charAt(0).toUpperCase() + f.slice(1) : 'Ny mappe'
}
