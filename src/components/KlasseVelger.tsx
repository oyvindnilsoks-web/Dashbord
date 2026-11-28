import { useState } from 'react'
import { lagKlasseId, lesKlasser, parseNavn, type Klasse } from '../features/klasser'
import { useLagret } from '../lib/lagring'
import { felt, knapp, primar } from './stil'

/** Felles klasselister for alle verktøyene. Lagres bare i denne nettleseren. */
export function useKlasser() {
  const [klasser, setKlasser] = useLagret<Klasse[]>('tavla.klasser', [], lesKlasser)
  const [valgtId, setValgtId] = useLagret<string>('tavla.valgtKlasse', '')
  const valgt = klasser.find((k) => k.id === valgtId) ?? klasser[0] ?? null
  return { klasser, setKlasser, valgt, setValgtId }
}

export default function KlasseVelger({ kl }: { kl: ReturnType<typeof useKlasser> }) {
  const { klasser, setKlasser, valgt, setValgtId } = kl
  const [redigerer, setRedigerer] = useState<Klasse | 'ny' | null>(klasser.length ? null : 'ny')

  if (redigerer) return <KlasseSkjema start={redigerer === 'ny' ? null : redigerer} onAvbryt={klasser.length ? () => setRedigerer(null) : undefined}
    onSlett={redigerer !== 'ny' ? () => { setKlasser(klasser.filter((k) => k.id !== redigerer.id)); setRedigerer(null) } : undefined}
    onLagre={(navn, elever) => {
      if (redigerer === 'ny') {
        const id = lagKlasseId(navn, klasser.map((k) => k.id))
        setKlasser([...klasser, { id, navn, elever }])
        setValgtId(id)
      } else {
        setKlasser(klasser.map((k) => (k.id === redigerer.id ? { ...k, navn, elever } : k)))
      }
      setRedigerer(null)
    }} />

  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <label htmlFor="klasse" style={{ color: 'var(--color-dempet)', fontSize: '.9rem' }}>Klasse</label>
      <select id="klasse" value={valgt?.id ?? ''} onChange={(e) => setValgtId(e.target.value)} style={{ ...felt, width: 'auto', padding: '8px 10px' }}>
        {klasser.map((k) => (
          <option key={k.id} value={k.id}>{k.navn} ({k.elever.length})</option>
        ))}
      </select>
      {valgt && <button style={{ ...knapp, padding: '8px 12px' }} onClick={() => setRedigerer(valgt)}>Rediger</button>}
      <button style={{ ...knapp, padding: '8px 12px' }} onClick={() => setRedigerer('ny')}>+ Ny klasse</button>
    </div>
  )
}

function KlasseSkjema({ start, onLagre, onAvbryt, onSlett }: {
  start: Klasse | null
  onLagre: (navn: string, elever: string[]) => void
  onAvbryt?: () => void
  onSlett?: () => void
}) {
  const [navn, setNavn] = useState(start?.navn ?? '')
  const [tekst, setTekst] = useState(start?.elever.join('\n') ?? '')
  const [bekreftSlett, setBekreftSlett] = useState(false)
  const elever = parseNavn(tekst)
  const kanLagre = navn.trim() && elever.length > 0
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (kanLagre) onLagre(navn.trim(), elever) }}
      style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%', maxWidth: 520 }}
    >
      <h2 style={{ margin: 0, font: '700 1.15rem/1.2 var(--font-display)' }}>{start ? 'Rediger klasse' : 'Legg inn en klasse'}</h2>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ fontSize: '.9rem', color: 'var(--color-dempet)' }}>Navn på klassen</span>
        <input id="klassenavn" value={navn} onChange={(e) => setNavn(e.target.value)} placeholder="7B" style={felt} />
      </label>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ fontSize: '.9rem', color: 'var(--color-dempet)' }}>Elever, ett navn per linje (eller lim inn fra et regneark)</span>
        <textarea id="elevliste" value={tekst} onChange={(e) => setTekst(e.target.value)} rows={8} placeholder={'Ada\nBjørn\nChen'} style={{ ...felt, resize: 'vertical' }} />
      </label>
      <p style={{ margin: 0, fontSize: '.82rem', color: 'var(--color-svak)' }}>
        {elever.length} elever. Listen lagres bare i denne nettleseren og sendes ikke noe sted. Bruk gjerne bare fornavn.
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="submit" style={{ ...primar, opacity: kanLagre ? 1 : 0.5 }} disabled={!kanLagre}>Lagre</button>
        {onAvbryt && <button type="button" style={knapp} onClick={onAvbryt}>Avbryt</button>}
        {onSlett && (bekreftSlett
          ? <button type="button" style={{ ...knapp, color: '#ff8a80' }} onClick={onSlett}>Ja, slett klassen</button>
          : <button type="button" style={knapp} onClick={() => setBekreftSlett(true)}>Slett</button>)}
      </div>
    </form>
  )
}
