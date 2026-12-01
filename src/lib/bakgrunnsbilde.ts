// Eget bakgrunnsbilde: skaleres ned i nettleseren og lagres bare på enheten (localStorage).
// Bildet sendes aldri til noen server.

const NOKKEL = 'tavla.bakgrunnsbilde'
const MAKS_SIDE = 1920

export function hentBakgrunnsbilde(): string | null {
  try {
    return localStorage.getItem(NOKKEL)
  } catch {
    return null
  }
}

/** Lagrer bildet. Returnerer false hvis nettleseren ikke har plass. */
export function lagreBakgrunnsbilde(dataUrl: string | null): boolean {
  try {
    if (dataUrl) localStorage.setItem(NOKKEL, dataUrl)
    else localStorage.removeItem(NOKKEL)
    window.dispatchEvent(new Event('tavla-bakgrunn'))
    return true
  } catch {
    return false
  }
}

/** Leser en bildefil og gjør den om til en JPEG på maks 1920 px på lengste side. */
export function skalerBilde(fil: File): Promise<string> {
  return new Promise((ok, feil) => {
    const url = URL.createObjectURL(fil)
    const img = new Image()
    img.onload = () => {
      const skala = Math.min(1, MAKS_SIDE / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * skala)
      c.height = Math.round(img.height * skala)
      const ctx = c.getContext('2d')
      if (!ctx) return feil(new Error('Ingen canvas'))
      ctx.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      ok(c.toDataURL('image/jpeg', 0.8))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      feil(new Error('Kunne ikke lese bildet'))
    }
    img.src = url
  })
}
