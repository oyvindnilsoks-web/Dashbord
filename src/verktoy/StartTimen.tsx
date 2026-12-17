import { useEffect, useState } from 'react'
import VerktoySide from '../components/VerktoySide'
import { etikett, felt, knapp, panel, primar } from '../components/stil'
import {
  MAKS_OPPGAVE_LENGDE,
  lesDagensOppgave,
  lokalDato,
  pauseNedtelling,
  startNedtelling,
  tidIgjen,
  type DagensOppgave,
} from '../features/startTimen'
import { formaterTid } from '../features/timer'
import { useLagret } from '../lib/lagring'

export default function StartTimen() {
  const [na, setNa] = useState(Date.now)
  const [nedtelling, setNedtelling] = useState(() => startNedtelling(na))
  const [oppgave, setOppgave] = useLagret<DagensOppgave | null>('tavla.start-timen', null)
  const [redigerer, setRedigerer] = useState(false)
  const [utkast, setUtkast] = useState('')
  const dato = lokalDato(new Date(na))
  const igjen = tidIgjen(nedtelling, na)
  const ferdig = igjen === 0
  const gar = nedtelling.slutt !== null && !ferdig
  const tekst = lesDagensOppgave(oppgave, dato)

  useEffect(() => {
    if (!gar) return
    const id = window.setInterval(() => setNa(Date.now()), 200)
    return () => window.clearInterval(id)
  }, [gar])

  function trykkTimer() {
    const tidspunkt = Date.now()
    setNa(tidspunkt)
    setNedtelling(gar
      ? pauseNedtelling(nedtelling, tidspunkt)
      : startNedtelling(tidspunkt, ferdig ? undefined : nedtelling.restMs))
  }

  return (
    <VerktoySide tittel="Start timen" verktoy={document.documentElement.requestFullscreen ? (
      <button style={knapp} onClick={() => { void document.documentElement.requestFullscreen().catch(() => {}) }}>
        Fullskjerm
      </button>
    ) : undefined}>
      <div style={{ flex: 1, display: 'grid', alignContent: 'center', justifyItems: 'center', gap: 16, textAlign: 'center' }}>
        <div role="timer" aria-label="Tid igjen" aria-live="off" style={{
          font: '700 clamp(5rem, 20vw, 12rem)/1 var(--font-display)',
          fontVariantNumeric: 'tabular-nums', letterSpacing: '-.04em',
          color: ferdig ? 'var(--color-live)' : igjen <= 60_000 ? 'var(--color-dev)' : 'var(--color-tekst)',
        }}>
          {formaterTid(igjen / 1000)}
        </div>
        <p role="status" style={{ margin: 0, minHeight: '1.5em', color: 'var(--color-dempet)' }}>
          {ferdig ? 'Tiden er ute' : gar ? '' : 'På pause'}
        </p>
        <section aria-labelledby="start-timen-oppgave" style={{ ...panel, width: 'min(46rem, 100%)' }}>
          <h2 id="start-timen-oppgave" style={etikett}>Dagens oppstartoppgave</h2>
          <p style={{ font: '600 clamp(1.4rem, 4vw, 2.55rem)/1.22 var(--font-display)', margin: '12px 0 4px', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {tekst}
          </p>
        </section>
        <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 8 }}>
          <button style={primar} onClick={trykkTimer}>{gar ? 'Pause' : ferdig ? 'Start på nytt' : 'Fortsett'}</button>
          {!ferdig && <button style={knapp} onClick={() => {
            const tidspunkt = Date.now()
            setNa(tidspunkt)
            setNedtelling(startNedtelling(tidspunkt))
          }}>Start på nytt</button>}
          <button style={knapp} aria-expanded={redigerer} onClick={() => {
            setUtkast(tekst)
            setRedigerer(!redigerer)
          }}>{redigerer ? 'Lukk redigering' : 'Endre oppgaven'}</button>
        </div>
        {redigerer && (
          <form style={{ ...panel, width: 'min(34rem, 100%)', display: 'grid', gap: 10, textAlign: 'left' }} onSubmit={(e) => {
            e.preventDefault()
            const tidspunkt = Date.now()
            setNa(tidspunkt)
            setOppgave({ dato: lokalDato(new Date(tidspunkt)), tekst: utkast.trim() })
            setRedigerer(false)
          }}>
            <label htmlFor="start-timen-tekst">Oppgaven du vil vise</label>
            <textarea id="start-timen-tekst" style={{ ...felt, resize: 'vertical' }} rows={3} maxLength={MAKS_OPPGAVE_LENGDE}
              value={utkast} onChange={(e) => setUtkast(e.target.value)} />
            <small style={{ color: 'var(--color-dempet)' }}>Lagres bare i denne nettleseren for i dag. Et tomt felt gir standardoppgaven.</small>
            <button type="submit" style={{ ...primar, justifySelf: 'start' }}>Lagre oppgaven</button>
          </form>
        )}
      </div>
    </VerktoySide>
  )
}
