// «Colour by grammar»: velg en farge (ordklasse) og trykk på rutene. Når alt er riktig, vises det hemmelige bildet.
import { useState } from 'react'
import { KLASSER, rettIndekser } from '../features/aktivitetshefte/sjekk'
import { puslespill } from '../features/aktivitetshefte/puslespill'
import { somTallliste } from '../features/aktivitetshefte/tilstand'
import type { FargeruteOppgave } from '../features/aktivitetshefte/typer'
import { FasitTekst, IGJEN, OK, trykk, useHefte } from './AktivitetshefteFelles'
import type { OppgaveProps } from './AktivitetshefteOppgaver'

const PALETT = [
  { navn: 'nouns', farge: 'green', hex: '#3fae6e' },
  { navn: 'verbs', farge: 'brown', hex: '#b5804e' },
  { navn: 'adjectives', farge: 'light blue', hex: '#9fd0f5' },
  { navn: 'numbers', farge: 'yellow', hex: '#f6c945' },
]

export default function Fargerute({ nokkel, fasit }: OppgaveProps<FargeruteOppgave>) {
  const h = useHefte()
  const d = puslespill.fargerute
  const svar = somTallliste(h.t.svar[nokkel], d.ruter.length)
  const fasitIdx = d.ruter.map((r) => KLASSER.indexOf(r.klasse))
  const rett = rettIndekser(fasitIdx, svar)
  const [pensel, setPensel] = useState<number | null>(0)
  const [visFeil, setVisFeil] = useState(false)
  const ferdig = rett.every((x) => x === true)
  const feil = rett.filter((x) => x === false).length
  const fargelagt = svar.filter((x) => x !== null).length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div role="radiogroup" aria-label="Choose a colour" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {PALETT.map((p, i) => (
          <button
            key={p.navn}
            role="radio"
            aria-checked={pensel === i}
            onClick={() => setPensel(i)}
            style={{ ...trykk, fontWeight: 500, borderColor: pensel === i ? 'var(--color-tekst)' : 'var(--color-glass-kant)', background: pensel === i ? 'rgba(255,255,255,.18)' : 'var(--color-glass)' }}
          >
            <i style={{ width: 20, height: 20, borderRadius: 5, background: p.hex }} />
            <span>
              <strong>{p.navn}</strong> → {p.farge}
            </span>
          </button>
        ))}
        <button role="radio" aria-checked={pensel === null} onClick={() => setPensel(null)} style={{ ...trykk, fontWeight: 500, borderColor: pensel === null ? 'var(--color-tekst)' : 'var(--color-glass-kant)' }}>
          Viskelær
        </button>
      </div>
      <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
        <div role="grid" aria-label="Colour by grammar" style={{ display: 'grid', gridTemplateColumns: `repeat(${d.kolonner}, minmax(54px, 1fr))`, gap: 2, minWidth: d.kolonner * 56 }}>
          {d.ruter.map((r, i) => {
            const v = svar[i]
            const galt = visFeil && rett[i] === false
            return (
              <button
                key={i}
                role="gridcell"
                aria-label={`${r.ord}${v !== null ? `: ${PALETT[v].farge}` : ''}`}
                onClick={() => {
                  const ny = [...svar]
                  ny[i] = ny[i] === pensel ? null : pensel
                  h.sett(nokkel, ny)
                }}
                style={{
                  all: 'unset',
                  cursor: 'pointer',
                  boxSizing: 'border-box',
                  minHeight: 44,
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: '.82rem',
                  fontWeight: 600,
                  borderRadius: 4,
                  background: v !== null ? PALETT[v].hex : 'rgba(255,255,255,.07)',
                  color: v !== null ? '#11151c' : 'var(--color-tekst)',
                  outline: galt ? `2px dashed ${IGJEN}` : fasit && v === null ? `2px solid ${PALETT[fasitIdx[i]].hex}` : undefined,
                  outlineOffset: -3,
                }}
              >
                {r.ord}
              </button>
            )
          })}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button style={trykk} onClick={() => setVisFeil(!visFeil)} aria-pressed={visFeil}>
          {visFeil ? 'Skjul retting' : 'Sjekk'}
        </button>
        <span role="status" style={{ fontWeight: 600, color: ferdig ? OK : visFeil && feil ? IGJEN : 'var(--color-dempet)' }}>
          {ferdig
            ? 'Alt riktig! Kan du se det hemmelige bildet?'
            : visFeil && feil
              ? `${feil} ${feil === 1 ? 'rute har' : 'ruter har'} feil farge (stiplet). Prøv igjen!`
              : `${fargelagt} av ${d.ruter.length} ruter fargelagt`}
        </span>
      </div>
      {fasit && <FasitTekst>Secret picture: a Christmas tree with a yellow star and yellow decorations, a brown trunk and a light blue sky.</FasitTekst>}
    </div>
  )
}
