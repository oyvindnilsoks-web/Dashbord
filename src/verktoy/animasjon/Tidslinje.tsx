// Tidslinjen: miniatyrer av rammene, knapper for nye/kopierte/flyttede rammer og hvor
// lenge den valgte rammen skal vises (hold).
import { etikett, glass, knapp } from '../../components/stil'
import { MAKS_HOLD, type Ramme } from '../../features/animasjon/rammer'
import { valgStil } from './Verktoylinje'
import Figurer from './Figurer'

export default function Tidslinje({
  rammer,
  bakgrunn,
  aktiv,
  spillIndeks,
  onVelg,
  onNy,
  onKopier,
  onFlytt,
  onSlett,
  onHold,
  onSnu,
}: {
  rammer: Ramme[]
  bakgrunn: string
  aktiv: number
  spillIndeks: number | null
  onVelg: (i: number) => void
  onNy: () => void
  onKopier: () => void
  onFlytt: (steg: number) => void
  onSlett: () => void
  onHold: (hold: number) => void
  onSnu: () => void
}) {
  const hold = rammer[aktiv]?.hold ?? 1
  return (
    <section aria-label="Rammer" style={{ ...glass, borderRadius: 20, padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ ...etikett, marginRight: 'auto' }}>
          Ramme {aktiv + 1} av {rammer.length}
        </span>
        <button style={knapp} onClick={onNy} title="Ny tom ramme (N)">
          + Ny ramme
        </button>
        <button style={knapp} onClick={onKopier} title="Kopier rammen og endre litt: slik animerer man (D)">
          ⧉ Kopier ramme
        </button>
        <button style={knapp} onClick={() => onFlytt(-1)} disabled={aktiv === 0} aria-label="Flytt rammen til venstre">
          ◀
        </button>
        <button style={knapp} onClick={() => onFlytt(1)} disabled={aktiv === rammer.length - 1} aria-label="Flytt rammen til høyre">
          ▶
        </button>
        <button style={knapp} onClick={onSnu} title="Snu rekkefølgen på alle rammene">
          ⇄ Snu alle
        </button>
        <button style={{ ...knapp, color: '#ffb4a8' }} onClick={onSlett}>
          Slett ramme
        </button>
      </div>

      <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 6 }}>
        {rammer.map((r, i) => (
          <button
            key={i}
            onClick={() => onVelg(i)}
            aria-label={`Ramme ${i + 1}${r.hold > 1 ? `, vises ${r.hold} ganger så lenge` : ''}`}
            aria-current={i === aktiv}
            style={{ all: 'unset', cursor: 'pointer', flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}
          >
            <span
              style={{
                position: 'relative',
                width: 96 + (r.hold - 1) * 20,
                height: 72,
                borderRadius: 8,
                background: '#fff',
                overflow: 'hidden',
                outline: i === aktiv ? '3px solid var(--color-fokus)' : i === spillIndeks ? '3px solid var(--color-dev)' : '1px solid var(--color-glass-kant)',
                outlineOffset: i === aktiv ? 2 : 0,
              }}
            >
              {bakgrunn && <img src={bakgrunn} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
              {r.bilde && <img src={r.bilde} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
              <Figurer figurer={r.figurer} />
              {r.hold > 1 && (
                <span style={{ position: 'absolute', right: 4, bottom: 4, padding: '1px 6px', borderRadius: 999, background: 'rgba(17,21,28,.8)', color: '#fff', fontSize: '.7rem', fontWeight: 700 }}>×{r.hold}</span>
              )}
            </span>
            <span style={{ fontSize: '.75rem', color: 'var(--color-dempet)', fontVariantNumeric: 'tabular-nums' }}>{i + 1}</span>
          </button>
        ))}
        <button onClick={onNy} aria-label="Legg til ramme" style={{ all: 'unset', cursor: 'pointer', flex: 'none', width: 96, height: 72, borderRadius: 8, border: '2px dashed var(--color-glass-kant)', display: 'grid', placeItems: 'center', fontSize: '1.6rem', color: 'var(--color-dempet)' }}>
          +
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '.9rem' }}>Vis ramme {aktiv + 1} i</span>
        <div role="radiogroup" aria-label="Hvor lenge rammen vises" style={{ display: 'flex', gap: 6 }}>
          {Array.from({ length: MAKS_HOLD }, (_, k) => k + 1).map((n) => (
            <button key={n} role="radio" aria-checked={hold === n} onClick={() => onHold(n)} style={{ ...valgStil(hold === n), padding: '0 12px' }}>
              {n}×
            </button>
          ))}
        </div>
        <span style={{ fontSize: '.8rem', color: 'var(--color-svak)' }}>Lengre tid = en pause eller langsom bevegelse.</span>
      </div>
    </section>
  )
}
