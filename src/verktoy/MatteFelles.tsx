// Byggeklosser som flere oppgavetyper i matteheftet deler: svarfelt, valgknapper og typene for oppgavekomponentene.
import type { CSSProperties, ReactNode } from 'react'
import type { Svarverdi } from '../features/aktivitetshefte/tilstand'
import { brokerIHtml } from '../features/mattehefte/notasjon'
import type { Oppgave } from '../features/mattehefte/retting'
import { hintTekst, rettTall } from '../features/mattehefte/tall'
import type { Oppg } from '../features/mattehefte/typer'
import { FasitTekst, IGJEN, inndata, Merke, OK, rettStil, trykk } from './HefteGrunn'
import { Html } from './MatteFigurer'

export type Gruppe<T extends Oppg['type']> = Extract<Oppg, { type: T }>

export interface P<T = Oppgave> {
  o: T
  sv: Svarverdi | undefined
  sett: (v: Svarverdi) => void
  /** Retting per delsvar (tom liste hvis oppgaven er åpen). */
  r: boolean[]
  vis: boolean
  fasit: boolean
}

export const rad: CSSProperties = { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }
export const kol: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 14 }
export const bokstav: CSSProperties = { fontWeight: 700, color: 'var(--color-dempet)', minWidth: 22 }

/** Et svarfelt (tekst, tall, brøk, uttrykk) med riktig/prøv igjen-merke. */
export function Felt({ verdi, onChange, etikett, riktig, vis, bredde = 120, plass, hint }: { verdi: string; onChange: (v: string) => void; etikett: string; riktig?: boolean; vis: boolean; bredde?: number | string; plass?: string; hint?: string }) {
  return (
    <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <input
          value={verdi}
          onChange={(e) => onChange(e.target.value)}
          aria-label={etikett}
          aria-invalid={vis && riktig === false ? true : undefined}
          placeholder={plass}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          style={{ ...inndata, width: typeof bredde === 'number' ? `min(100%, ${bredde}px)` : bredde, ...rettStil(riktig, vis) }}
        />
        <Merke riktig={riktig} vis={vis} />
      </span>
      {vis && riktig === false && hint && <span style={{ fontSize: '.8rem', color: IGJEN }}>{hint}</span>}
    </span>
  )
}

export const FasitSvar = ({ a }: { a: string }) => (
  <FasitTekst>
    <Html h={brokerIHtml(a)} />
  </FasitTekst>
)

export function tallHint(svar: string, fasit: string, strengForm = false) {
  const r = rettTall(svar, fasit, { strengForm })
  return r.hint ? hintTekst[r.hint] : undefined
}


export function Chip({ valgt, onClick, children, status, label }: { valgt: boolean; onClick: () => void; children: ReactNode; status?: boolean; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={valgt}
      aria-label={label}
      style={{
        ...trykk,
        minWidth: 44,
        background: valgt ? 'var(--color-tekst)' : 'var(--color-glass)',
        color: valgt ? 'var(--color-bakgrunn)' : 'var(--color-tekst)',
        ...(status === undefined ? {} : status ? { borderColor: OK, boxShadow: `0 0 0 2px ${OK}` } : { borderColor: IGJEN, borderStyle: 'dashed', boxShadow: `0 0 0 2px ${IGJEN}` }),
      }}
    >
      {children}
    </button>
  )
}

