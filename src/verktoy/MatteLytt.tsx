// «Lytt til oppgaven» med nettleserens talesyntese (norsk stemme hvis den finnes). Ingen nettverk, ingen eksterne tjenester.
// Knappen skjules hvis nettleseren ikke har speechSynthesis.
import { useEffect, useRef, useState } from 'react'
import { delISetninger, velgStemme } from '../features/mattehefte/tale'
import { trykk } from './HefteGrunn'

export const harTale = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

export default function LyttKnapp({ tekst }: { tekst: string }) {
  const [leser, setLeser] = useState(false)
  const aktiv = useRef(false)
  useEffect(
    () => () => {
      if (aktiv.current) window.speechSynthesis.cancel()
    },
    [],
  )
  if (!harTale()) return null
  const stopp = () => {
    aktiv.current = false
    window.speechSynthesis.cancel()
    setLeser(false)
  }
  const les = () => {
    const syn = window.speechSynthesis
    syn.cancel()
    const stemme = velgStemme(syn.getVoices())
    const deler = delISetninger(tekst)
    aktiv.current = true
    setLeser(true)
    deler.forEach((d, i) => {
      const u = new SpeechSynthesisUtterance(d)
      u.lang = 'nb-NO'
      if (stemme) u.voice = stemme
      u.rate = 0.95
      if (i === deler.length - 1) {
        u.onend = () => {
          aktiv.current = false
          setLeser(false)
        }
        u.onerror = u.onend
      }
      syn.speak(u)
    })
  }
  return (
    <button type="button" style={trykk} onClick={leser ? stopp : les} aria-pressed={leser}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
        <path d="M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
      </svg>
      {leser ? 'Stopp opplesing' : 'Lytt til oppgaven'}
    </button>
  )
}
