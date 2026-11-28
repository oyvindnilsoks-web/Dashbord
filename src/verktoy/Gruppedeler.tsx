import { useState } from 'react'
import { antallForStorrelse, delIGrupper, type Gruppedeling, type Par } from '../features/grupper'
import VerktoySide from '../components/VerktoySide'
import KlasseVelger, { useKlasser } from '../components/KlasseVelger'
import { etikett, felt, knapp, panel, primar } from '../components/stil'
import { useLagret } from '../lib/lagring'

type Modus = 'antall' | 'storrelse'

export default function Gruppedeler() {
  const kl = useKlasser()
  const elever = kl.valgt?.elever ?? []
  const nokkel = kl.valgt?.id ?? ''
  const [modus, setModus] = useState<Modus>('storrelse')
  const [tall, setTall] = useState(4)
  const [reglerPerKlasse, setRegler] = useLagret<Record<string, Par[]>>('tavla.ikkeSammen', {})
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [resultat, setResultat] = useState<Gruppedeling | null>(null)

  const regler = (reglerPerKlasse[nokkel] ?? []).filter(([x, y]) => elever.includes(x) && elever.includes(y))
  const antall = modus === 'antall' ? tall : antallForStorrelse(elever.length, tall)

  function leggTilRegel() {
    if (!a || !b || a === b) return
    if (regler.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return
    setRegler({ ...reglerPerKlasse, [nokkel]: [...regler, [a, b]] })
    setA('')
    setB('')
  }

  return (
    <VerktoySide tittel="Gruppedeler">
      <KlasseVelger kl={kl} />
      {kl.valgt && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
            <div style={{ ...panel, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <span style={etikett}>Størrelse</span>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <select id="gruppemodus" value={modus} onChange={(e) => setModus(e.target.value as Modus)} style={{ ...felt, width: 'auto' }}>
                  <option value="storrelse">Maks elever per gruppe</option>
                  <option value="antall">Antall grupper</option>
                </select>
                <input id="gruppetall" type="number" min={1} max={Math.max(1, elever.length)} value={tall} onChange={(e) => setTall(Math.max(1, Number(e.target.value) || 1))} style={{ ...felt, width: 80 }} aria-label={modus === 'antall' ? 'Antall grupper' : 'Elever per gruppe'} />
              </div>
              <span style={{ color: 'var(--color-dempet)', fontSize: '.9rem' }}>
                {elever.length} elever blir {Math.min(antall, elever.length)} grupper
              </span>
            </div>
            <div style={{ ...panel, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <span style={etikett}>Skal ikke være sammen</span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {[{ v: a, s: setA, id: 'regel-a' }, { v: b, s: setB, id: 'regel-b' }].map((f) => (
                  <select key={f.id} id={f.id} value={f.v} onChange={(e) => f.s(e.target.value)} style={{ ...felt, width: 'auto', flex: 1, minWidth: 110 }} aria-label="Elev">
                    <option value="">Velg elev</option>
                    {elever.map((e) => <option key={e} value={e}>{e}</option>)}
                  </select>
                ))}
                <button style={{ ...knapp, padding: '8px 12px' }} onClick={leggTilRegel}>Legg til</button>
              </div>
              {regler.length > 0 && (
                <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {regler.map(([x, y]) => (
                    <li key={x + y} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 4px 4px 12px', borderRadius: 999, border: '1px solid var(--color-glass-kant)', fontSize: '.88rem' }}>
                      {x} ≠ {y}
                      <button aria-label={`Fjern regel ${x} og ${y}`} style={{ ...knapp, padding: '2px 8px', borderRadius: 999 }}
                        onClick={() => setRegler({ ...reglerPerKlasse, [nokkel]: regler.filter((r) => r[0] !== x || r[1] !== y) })}>×</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div>
            <button style={{ ...primar, fontSize: '1.05rem', padding: '12px 24px' }} onClick={() => setResultat(delIGrupper(elever, antall, regler))}>
              {resultat ? 'Lag nye grupper' : 'Lag grupper'}
            </button>
          </div>
          {resultat && (
            <>
              {resultat.brudd > 0 && (
                <p role="status" style={{ margin: 0, color: 'var(--color-dev)' }}>
                  Fant ingen deling som oppfyller alle reglene. {resultat.brudd} par havnet sammen likevel. Prøv flere grupper eller færre regler.
                </p>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14 }}>
                {resultat.grupper.map((g, i) => (
                  <div key={i} style={{ ...panel, padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <span style={etikett}>Gruppe {i + 1}</span>
                    <ul style={{ margin: 0, padding: 0, listStyle: 'none', fontSize: '1.15rem', fontWeight: 600, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {g.map((e) => <li key={e}>{e}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </VerktoySide>
  )
}
