// Enkel hash-ruting: «#verbbingo/elev/past» → { app: 'verbbingo', deler: ['elev', 'past'] }.

export interface Rute {
  app: string | null
  deler: string[]
}

export function parseRute(hash: string): Rute {
  const ren = decodeURIComponent(hash.replace(/^#\/?/, '')).trim()
  if (!ren) return { app: null, deler: [] }
  const [app, ...deler] = ren.split('/').filter(Boolean)
  return { app: app.toLowerCase(), deler }
}
