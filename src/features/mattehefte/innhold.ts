// Innholdet i matteheftet: sidene i samme rekkefølge og med samme sidetall som papirheftet.
import data from '../../data/mattehefte.json'
import type { Maal, Meta, Oppg, Seksjon, Side } from './typer'

const rå = data as unknown as { meta: Meta; sider: Omit<Side, 'nr'>[] }

/**
 * Side-id-er og oppgave-id-er skal være unike (svarene lagres på oppgave-id). Kilden kan ha doble id-er
 * (kopien i repoet skal være lik kilden), så den andre og senere forekomsten får et suffiks: `kode1` blir `kode1_2`.
 */
export function gjorIderUnike<T extends { id: string; tasks: { id: string }[] }>(liste: readonly T[]): T[] {
  const sideSett = new Set<string>()
  const oppgSett = new Set<string>()
  const unik = (id: string, sett: Set<string>) => {
    let ny = id
    for (let k = 2; sett.has(ny); k++) ny = `${id}_${k}`
    sett.add(ny)
    return ny
  }
  return liste.map((s) => {
    const id = unik(s.id, sideSett)
    return id === s.id && s.tasks.every((t) => !oppgSett.has(t.id)) && (s.tasks.forEach((t) => oppgSett.add(t.id)), true)
      ? s
      : { ...s, id, tasks: s.tasks.map((t) => ({ ...t, id: unik(t.id, oppgSett) })) }
  })
}

export const meta: Meta = rå.meta
export const seksjoner: Seksjon[] = meta.seksjoner
export const seksjonMap: Record<string, Seksjon> = Object.fromEntries(seksjoner.map((s) => [s.id, s]))
export const sider: Side[] = gjorIderUnike(rå.sider).map((s, i) => ({ ...s, nr: i + 1 }) as Side)
export const sideIndeks = new Map(sider.map((s, i) => [s.id, i]))
export const maal: Maal[] = meta.maal

/** Heftet har faste fasitsider etter innholdssidene i papirutgaven. */
export const SISTE_INNHOLDSSIDE = sider.length
export const SISTE_SIDE_I_PAPIRHEFTET = 66

/** Finner en side fra adressen: sidetall (`12`) eller id (`prosent1`). */
export function finnSide(del: string | undefined): Side | undefined {
  if (!del) return undefined
  if (/^\d+$/.test(del)) return sider[Number(del) - 1]
  return sider[sideIndeks.get(del) ?? -1]
}

export const lenke = (s: Side | number | string) => `#mattehefte/${typeof s === 'object' ? s.nr : s}`

/** Oppgaver som eleven svarer på (alt unntatt infobokser). */
export const oppgaverPaaSiden = (s: Side): Exclude<Oppg, { type: 'info' }>[] => s.tasks.filter((t): t is Exclude<Oppg, { type: 'info' }> => t.type !== 'info')

/** Kompetansemål → hvilke sider som trener det (som tabellen i papirheftet). */
export function maalSider(): { maal: Maal; sider: Side[] }[] {
  return maal.map((m) => ({ maal: m, sider: sider.filter((s) => s.goals.includes(m.id)) }))
}

/** 5×5-brett med «FREE» i midten, som i det engelske heftet. */
export function bingoRuter(s: Side): string[] {
  const t = (s.bingo ?? []).map((b) => b.t)
  return [...t.slice(0, 12), 'FREE', ...t.slice(12)]
}

/** Sider i den trykte utgaven som ikke ligger i JSON: fasiten (regnes ut og vises i lærervisningen). */
export const erFasitside = (nr: number) => nr > SISTE_INNHOLDSSIDE && nr <= SISTE_SIDE_I_PAPIRHEFTET
