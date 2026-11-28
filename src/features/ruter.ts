// Enkel hash-ruting: «#ordbingo/elev/4» → { app: 'ordbingo', deler: ['elev', '4'] }.

export interface Rute {
  app: string | null
  deler: string[]
}

export function parseRute(hash: string): Rute {
  const ren = hash.replace(/^#\/?/, '').trim()
  if (!ren) return { app: null, deler: [] }
  // Del opp først og dekod hver del etterpå, så «%2F» inni en del ikke blir en ny del.
  const [app, ...deler] = ren.split('/').filter(Boolean).map(dekod)
  return { app: app.toLowerCase(), deler }
}

function dekod(s: string): string {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}
