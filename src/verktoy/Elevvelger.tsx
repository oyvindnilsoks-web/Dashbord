import { useRef, useState } from 'react'
import { trekk } from '../features/tilfeldig'
import VerktoySide from '../components/VerktoySide'
import KlasseVelger, { useKlasser } from '../components/KlasseVelger'
import { knapp, panel, primar } from '../components/stil'

export default function Elevvelger() {
  const kl = useKlasser()
  const elever = kl.valgt?.elever ?? []
  const [trukketPerKlasse, setTrukket] = useState<Record<string, string[]>>({})
  const [vist, setVist] = useState<string | null>(null)
  const [spinner, setSpinner] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  const nokkel = kl.valgt?.id ?? ''
  const trukket = trukketPerKlasse[nokkel] ?? []

  function trekkElev() {
    if (!elever.length || spinner) return
    const { valgt, trukket: ny } = trekk(elever, trukket)
    const rask = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (rask) {
      setVist(valgt)
      setTrukket({ ...trukketPerKlasse, [nokkel]: ny })
      return
    }
    setSpinner(true)
    let n = 0
    const steg = () => {
      n++
      setVist(elever[Math.floor(Math.random() * elever.length)])
      if (n < 14) timer.current = window.setTimeout(steg, 40 + n * 12)
      else {
        setVist(valgt)
        setSpinner(false)
        setTrukket((t) => ({ ...t, [nokkel]: ny }))
      }
    }
    steg()
  }

  return (
    <VerktoySide tittel="Elevvelger">
      <KlasseVelger kl={kl} />
      {kl.valgt && (
        <>
          <div style={{ ...panel, minHeight: 260, display: 'grid', placeItems: 'center', textAlign: 'center' }}>
            <div
              aria-live="polite"
              style={{
                font: '700 clamp(2.8rem, 11vw, 7rem)/1.05 var(--font-display)',
                letterSpacing: '-0.02em',
                color: spinner ? 'var(--color-dempet)' : 'var(--color-tekst)',
                wordBreak: 'break-word',
              }}
            >
              {vist ?? 'Hvem blir det?'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <button style={{ ...primar, fontSize: '1.1rem', padding: '14px 28px' }} onClick={trekkElev} disabled={spinner}>
              Trekk en elev
            </button>
            <button style={knapp} onClick={() => { setTrukket({ ...trukketPerKlasse, [nokkel]: [] }); setVist(null) }}>
              Ny runde
            </button>
            <span style={{ color: 'var(--color-dempet)', fontSize: '.9rem' }}>
              {trukket.length} av {elever.length} trukket denne runden
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {elever.map((e) => {
              const ferdig = trukket.includes(e)
              return (
                <span key={e} style={{ padding: '6px 12px', borderRadius: 999, fontSize: '.9rem', background: ferdig ? 'var(--color-glass)' : 'transparent', border: '1px solid var(--color-glass-kant)', color: ferdig ? 'var(--color-svak)' : 'var(--color-tekst)', textDecoration: ferdig ? 'line-through' : 'none' }}>
                  {e}
                </span>
              )
            })}
          </div>
        </>
      )}
    </VerktoySide>
  )
}
