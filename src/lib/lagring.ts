import { useEffect, useState } from 'react'

// localStorage kan kaste (privat modus, blokkerte data). Da fungerer alt, men huskes ikke.
export function les<T>(nokkel: string, standard: T): T {
  try {
    const r = localStorage.getItem(nokkel)
    return r === null ? standard : (JSON.parse(r) as T)
  } catch {
    return standard
  }
}

export function skriv(nokkel: string, verdi: unknown) {
  try {
    localStorage.setItem(nokkel, JSON.stringify(verdi))
  } catch {
    /* ignoreres */
  }
}

/** useState som huskes i nettleseren. `rens` kan validere det som leses tilbake. */
export function useLagret<T>(nokkel: string, standard: T, rens?: (d: unknown) => T) {
  const [verdi, setVerdi] = useState<T>(() => {
    const d = les<unknown>(nokkel, standard)
    return rens ? rens(d) : (d as T)
  })
  useEffect(() => skriv(nokkel, verdi), [nokkel, verdi])
  return [verdi, setVerdi] as const
}
