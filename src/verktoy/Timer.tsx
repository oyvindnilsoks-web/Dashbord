import { useEffect, useRef, useState } from 'react'
import { formaterTid, timerFase } from '../features/timer'
import VerktoySide from '../components/VerktoySide'
import { felt, knapp, primar } from '../components/stil'

const forvalg = [1, 2, 3, 5, 10, 15, 20]
const fargePerFase = { rolig: 'var(--color-tekst)', snart: 'var(--color-dev)', ferdig: '#ff6b6b' }

function pip() {
  try {
    const ctx = new AudioContext()
    ;[0, 0.35, 0.7].forEach((t) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = 880
      g.gain.setValueAtTime(0.25, ctx.currentTime + t)
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3)
      o.connect(g).connect(ctx.destination)
      o.start(ctx.currentTime + t)
      o.stop(ctx.currentTime + t + 0.3)
    })
  } catch {
    /* uten lyd */
  }
}

export default function Timer() {
  const [total, setTotal] = useState(5 * 60)
  const [igjen, setIgjen] = useState(5 * 60)
  const [slutt, setSlutt] = useState<number | null>(null) // tidsstempel når timeren går
  const [egne, setEgne] = useState('')
  const ferdigRef = useRef(false)

  useEffect(() => {
    if (slutt === null) return
    const t = setInterval(() => {
      const rest = (slutt - Date.now()) / 1000
      setIgjen(rest)
      if (rest <= 0) {
        setSlutt(null)
        setIgjen(0)
        if (!ferdigRef.current) { ferdigRef.current = true; pip() }
      }
    }, 200)
    return () => clearInterval(t)
  }, [slutt])

  function settTid(sek: number) {
    setSlutt(null)
    setTotal(sek)
    setIgjen(sek)
    ferdigRef.current = false
  }
  const gar = slutt !== null
  const fase = timerFase(igjen, total)
  const andel = total > 0 ? Math.max(0, igjen / total) : 0

  return (
    <VerktoySide tittel="Timer" verktoy={
      <button style={knapp} onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}>Fullskjerm</button>
    }>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28 }}>
        <div
          role="timer"
          aria-live="off"
          style={{
            font: '700 clamp(5rem, 24vw, 16rem)/1 var(--font-display)',
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: '-0.04em',
            color: fargePerFase[fase],
            transition: 'color .4s',
          }}
        >
          {fase === 'ferdig' ? 'Tiden er ute' : formaterTid(igjen)}
        </div>
        <div style={{ width: 'min(640px, 100%)', height: 10, borderRadius: 99, background: 'var(--color-glass)', overflow: 'hidden' }}>
          <div style={{ width: `${andel * 100}%`, height: '100%', background: fargePerFase[fase], transition: 'width .2s linear' }} />
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          {gar ? (
            <button style={primar} onClick={() => { setSlutt(null) }}>Pause</button>
          ) : (
            <button style={primar} disabled={igjen <= 0} onClick={() => { ferdigRef.current = false; setSlutt(Date.now() + igjen * 1000) }}>
              {igjen < total && igjen > 0 ? 'Fortsett' : 'Start'}
            </button>
          )}
          <button style={knapp} onClick={() => settTid(total)}>Nullstill</button>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
          {forvalg.map((m) => (
            <button key={m} style={{ ...knapp, padding: '8px 12px', background: total === m * 60 ? 'rgba(255,255,255,.16)' : undefined }} onClick={() => settTid(m * 60)}>
              {m} min
            </button>
          ))}
          <form onSubmit={(e) => { e.preventDefault(); const m = parseFloat(egne.replace(',', '.')); if (m > 0 && m <= 180) settTid(Math.round(m * 60)) }} style={{ display: 'flex', gap: 6 }}>
            <input id="egne-minutter" inputMode="decimal" value={egne} onChange={(e) => setEgne(e.target.value)} placeholder="Minutter" aria-label="Egne minutter" style={{ ...felt, width: 110, padding: '8px 10px' }} />
            <button type="submit" style={{ ...knapp, padding: '8px 12px' }}>Sett</button>
          </form>
        </div>
      </div>
    </VerktoySide>
  )
}
