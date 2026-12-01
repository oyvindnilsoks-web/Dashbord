// Åpen mappe på hjemskjermen. I redigeringsmodus kan mappen få nytt navn, appene kan dras
// i ny rekkefølge, og en app som dras ut av vinduet havner på hjemskjermen igjen.
import { useEffect, useRef, useState, type CSSProperties, type Dispatch, type SetStateAction } from 'react'
import type { TavlaApp } from '../features/apper'
import { giNavn, losOppMappe, type MappeElement, type Oppsett } from '../features/skrivebord'
import { AppFlis, type Mal } from './Skrivebord'
import { glass, knapp } from './stil'

export default function Mappevindu({
  mappe,
  apper,
  px,
  redigerer,
  draId,
  mal,
  setOppsett,
  onLukk,
  onVelg,
  flisProps,
}: {
  mappe: MappeElement
  apper: Map<string, TavlaApp>
  px: number
  redigerer: boolean
  draId: string | null
  mal: Mal | null
  setOppsett: Dispatch<SetStateAction<Oppsett>>
  onLukk: () => void
  onVelg: (a: TavlaApp) => void
  flisProps: (id: string) => Record<string, unknown>
}) {
  const [navn, setNavn] = useState(mappe.navn)
  const lukkRef = useRef<HTMLButtonElement>(null)
  useEffect(() => setNavn(mappe.navn), [mappe.navn])
  useEffect(() => lukkRef.current?.focus(), [])

  const lagreNavn = () => setOppsett((o) => giNavn(o, mappe.id, navn))
  const markering = (id: string): CSSProperties | undefined =>
    mal?.type === 'foran' && mal.id === id ? { boxShadow: `${mal.etter ? '' : '-'}6px 0 0 -2px var(--color-fokus)` } : undefined

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && !draId && onLukk()}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 15,
        display: 'grid',
        placeItems: 'center',
        padding: 16,
        background: mal?.type === 'ut' ? 'rgba(10,12,18,.25)' : 'rgba(10,12,18,.55)',
        backdropFilter: 'blur(8px)',
        transition: 'background .15s',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Mappe: ${mappe.navn}`}
        data-mappevindu
        style={{ ...glass, background: 'rgba(30,34,44,.82)', borderRadius: 28, padding: 22, width: 'min(560px, 100%)', display: 'flex', flexDirection: 'column', gap: 18 }}
      >
        {redigerer ? (
          <input
            aria-label="Navn på mappen"
            value={navn}
            maxLength={40}
            onChange={(e) => setNavn(e.target.value)}
            onBlur={lagreNavn}
            onKeyDown={(e) => e.key === 'Enter' && (lagreNavn(), (e.target as HTMLInputElement).blur())}
            style={{ all: 'unset', font: '700 1.5rem/1.2 var(--font-display)', textAlign: 'center', padding: '6px 10px', borderRadius: 12, background: 'rgba(255,255,255,.08)' }}
          />
        ) : (
          <h2 style={{ margin: 0, font: '700 1.5rem/1.2 var(--font-display)', textAlign: 'center' }}>{mappe.navn}</h2>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${px + 32}px, 1fr))`, gap: '22px 10px' }}>
          {mappe.apper.map((id) => {
            const a = apper.get(id)
            return a ? (
              <AppFlis key={id} app={a} px={px} redigerer={redigerer} skjult={draId === id} ekstra={markering(id)} onKlikk={() => onVelg(a)} flisProps={flisProps(id)} />
            ) : null
          })}
        </div>
        {redigerer && (
          <p style={{ margin: 0, fontSize: '.85rem', color: 'var(--color-dempet)', textAlign: 'center' }}>
            Dra en app ut av vinduet for å ta den ut av mappen.
          </p>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          {redigerer ? (
            <button style={knapp} onClick={() => setOppsett((o) => losOppMappe(o, mappe.id))}>
              Løs opp mappen
            </button>
          ) : (
            <span />
          )}
          <button ref={lukkRef} style={knapp} onClick={onLukk}>
            Lukk
          </button>
        </div>
      </div>
    </div>
  )
}
