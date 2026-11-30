// Besøkstelling med GoatCounter (uten informasjonskapsler, EU). Ren logikk: hva som
// telles og når. Selve skriptet lastes i src/lib/teller.ts.

/** GoatCounter-koden: kontoen heter https://<kode>.goatcounter.com. */
export const GOATCOUNTER_KODE = 'digitavla'

/** Bare den publiserte siden telles, ikke forhåndsvisninger eller lokal utvikling. */
export const TELL_PAA_VERT = 'digitavla.netlify.app'

export function skalTelle(vert: string): boolean {
  return vert === TELL_PAA_VERT
}

/**
 * Stien som sendes til GoatCounter. Bare appnavnet tas med, aldri resten av adressen:
 * elevlenker (f.eks. Ordbingo) har ordlister og navn i adressen, og de skal ikke ut.
 * «#sjakk» → «/sjakk», «#ordbingo/elev/4/…» → «/ordbingo/elev», tom → «/».
 */
export function besokSti(hash: string): string {
  const deler = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  const app = (deler[0] ?? '').toLowerCase()
  if (!/^[a-z0-9-]+$/.test(app)) return '/'
  const under = (deler[1] ?? '').toLowerCase()
  // «Les mer»-sidene telles per app: «#om/sjakk» → «/om/sjakk».
  if (app === 'om') return /^[a-z0-9-]+$/.test(under) ? `/om/${under}` : '/om'
  // Kjente faste undersider kan telles for seg; alt annet slås sammen med appen.
  return ['elev', 'utskrift', 'laerer'].includes(under) ? `/${app}/${under}` : `/${app}`
}
