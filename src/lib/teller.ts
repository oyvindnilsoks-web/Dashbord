// Laster GoatCounter og teller sidevisninger og «Åpne app»-klikk (se features/besok.ts).
// Ingen informasjonskapsler og ingen personopplysninger; bare appnavn og henvisende side.
import { GOATCOUNTER_KODE, besokSti, skalTelle } from '../features/besok'

interface GoatCounter {
  count: (v: { path: string; title?: string; event?: boolean }) => void
}
declare global {
  interface Window {
    goatcounter?: GoatCounter & { no_onload?: boolean }
  }
}

let lastet: Promise<GoatCounter | null> | null = null

function last(): Promise<GoatCounter | null> {
  if (lastet) return lastet
  if (typeof window === 'undefined' || !skalTelle(location.hostname)) return (lastet = Promise.resolve(null))
  lastet = new Promise((ferdig) => {
    window.goatcounter = { ...(window.goatcounter ?? {}), no_onload: true } as GoatCounter
    const s = document.createElement('script')
    s.async = true
    s.src = 'https://gc.zgo.at/count.js'
    s.dataset.goatcounter = `https://${GOATCOUNTER_KODE}.goatcounter.com/count`
    s.onload = () => ferdig(window.goatcounter?.count ? window.goatcounter : null)
    s.onerror = () => ferdig(null)
    document.head.appendChild(s)
  })
  return lastet
}

/** Teller en sidevisning for gjeldende adresse. */
export function tellSide(hash: string, tittel?: string) {
  void last().then((gc) => gc?.count({ path: besokSti(hash), title: tittel }))
}

/** Teller en hendelse, f.eks. at en app ble åpnet fra Tavla. */
export function tellHendelse(navn: string, tittel?: string) {
  if (!/^[a-z0-9-]+$/.test(navn)) return
  void last().then((gc) => gc?.count({ path: `apne-${navn}`, title: tittel ?? navn, event: true }))
}
