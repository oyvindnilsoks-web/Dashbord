export type Rng = () => number

export function stokk<T>(liste: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...liste]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * Trekker et element som ikke er trukket før. Når alle er trukket, starter en ny runde.
 * Returnerer den nye «trukket»-lista sammen med valget.
 */
export function trekk<T>(alle: readonly T[], trukket: readonly T[], rng: Rng = Math.random): { valgt: T | null; trukket: T[] } {
  if (!alle.length) return { valgt: null, trukket: [] }
  const igjen = alle.filter((x) => !trukket.includes(x))
  const nyRunde = igjen.length === 0
  const pott = nyRunde ? alle : igjen
  const valgt = pott[Math.floor(rng() * pott.length)]
  return { valgt, trukket: [...(nyRunde ? [] : trukket), valgt] }
}
