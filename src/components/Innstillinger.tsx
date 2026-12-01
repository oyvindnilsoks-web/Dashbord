// Innstillinger for hjemskjermen: bakgrunn (ferdig eller eget bilde), ikonstørrelse,
// widgets, skjulte apper og eksport/import av oppsettet til en annen maskin.
import { useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import type { TavlaApp } from '../features/apper'
import { BAKGRUNNER, type Ikonstorrelse, type Oppsett, visIgjen } from '../features/skrivebord'
import { hentBakgrunnsbilde, lagreBakgrunnsbilde, skalerBilde } from '../lib/bakgrunnsbilde'
import { Ikon } from './AppIkon'
import { rens } from './Skrivebord'
import { etikett, glass, knapp, primar } from './stil'

const STORRELSER: { id: Ikonstorrelse; navn: string }[] = [
  { id: 'liten', navn: 'Små' },
  { id: 'middels', navn: 'Middels' },
  { id: 'stor', navn: 'Store' },
]

export default function Innstillinger({
  oppsett,
  setOppsett,
  apper,
  onLukk,
}: {
  oppsett: Oppsett
  setOppsett: Dispatch<SetStateAction<Oppsett>>
  apper: Map<string, TavlaApp>
  onLukk: () => void
}) {
  const [melding, setMelding] = useState('')
  const [egetBilde, setEgetBilde] = useState(hentBakgrunnsbilde)
  const bildeRef = useRef<HTMLInputElement>(null)
  const importRef = useRef<HTMLInputElement>(null)
  const lukkRef = useRef<HTMLButtonElement>(null)

  useEffect(() => lukkRef.current?.focus(), [])
  useEffect(() => {
    const tast = (e: KeyboardEvent) => e.key === 'Escape' && onLukk()
    document.addEventListener('keydown', tast)
    return () => document.removeEventListener('keydown', tast)
  }, [onLukk])

  const sett = (endring: Partial<Oppsett>) => setOppsett((o) => ({ ...o, ...endring }))

  async function velgBilde(fil: File | undefined) {
    if (!fil) return
    try {
      const data = await skalerBilde(fil)
      if (!lagreBakgrunnsbilde(data)) {
        setMelding('Bildet ble for stort for nettleseren. Prøv et mindre bilde.')
        return
      }
      setEgetBilde(data)
      sett({ bakgrunn: 'egen' })
      setMelding('Bakgrunnsbildet er lagret på denne enheten.')
    } catch {
      setMelding('Kunne ikke lese bildet. Prøv en JPG eller PNG.')
    }
  }

  function fjernBilde() {
    lagreBakgrunnsbilde(null)
    setEgetBilde(null)
    if (oppsett.bakgrunn === 'egen') sett({ bakgrunn: 'standard' })
  }

  function lastNed() {
    const blob = new Blob([JSON.stringify(oppsett, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'tavla-oppsett.json'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  async function hentFil(fil: File | undefined) {
    if (!fil) return
    try {
      const nytt = rens(JSON.parse(await fil.text()))
      // Et eget bilde følger ikke med filen; har denne enheten ikke et, brukes standard.
      if (nytt.bakgrunn === 'egen' && !hentBakgrunnsbilde()) nytt.bakgrunn = 'standard'
      setOppsett(nytt)
      setMelding('Oppsettet er hentet.')
    } catch {
      setMelding('Filen kunne ikke leses. Velg en tavla-oppsett.json.')
    }
  }

  function tilbakestill() {
    if (!confirm('Tilbakestille hjemskjermen? Mapper, rekkefølge, dokk og notat blir som da Tavla var ny.')) return
    setOppsett(rens(null))
    setMelding('Hjemskjermen er tilbakestilt.')
  }

  const skjulte = oppsett.skjult.map((id) => apper.get(id)).filter((a): a is TavlaApp => !!a)

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onLukk()}
      style={{ position: 'fixed', inset: 0, zIndex: 25, display: 'grid', placeItems: 'center', padding: 16, background: 'rgba(10,12,18,.6)', backdropFilter: 'blur(8px)', overflowY: 'auto' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="innst-tittel"
        style={{ ...glass, background: 'rgba(26,30,39,.95)', borderRadius: 24, padding: 22, width: 'min(620px, 100%)', maxHeight: 'calc(100vh - 32px)', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 22 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <h2 id="innst-tittel" style={{ margin: 0, font: '700 1.5rem/1.2 var(--font-display)' }}>
            Innstillinger
          </h2>
          <button ref={lukkRef} style={knapp} onClick={onLukk}>
            Ferdig
          </button>
        </div>

        <Del tittel="Bakgrunn">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(104px, 1fr))', gap: 10 }}>
            {BAKGRUNNER.map((b) => (
              <Prove key={b.id} navn={b.navn} valgt={oppsett.bakgrunn === b.id} bakgrunn={b.css} onVelg={() => sett({ bakgrunn: b.id })} />
            ))}
            {egetBilde && (
              <Prove navn="Eget bilde" valgt={oppsett.bakgrunn === 'egen'} bakgrunn={`url("${egetBilde}") center / cover`} onVelg={() => sett({ bakgrunn: 'egen' })} />
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button style={knapp} onClick={() => bildeRef.current?.click()}>
              {egetBilde ? 'Bytt eget bilde …' : 'Bruk eget bilde …'}
            </button>
            {egetBilde && (
              <button style={knapp} onClick={fjernBilde}>
                Fjern eget bilde
              </button>
            )}
            <input ref={bildeRef} type="file" accept="image/*" hidden onChange={(e) => { velgBilde(e.target.files?.[0]); e.target.value = '' }} />
          </div>
          <p style={{ margin: 0, fontSize: '.8rem', color: 'var(--color-svak)' }}>Bildet lagres bare på denne enheten og sendes ikke noe sted.</p>
        </Del>

        <Del tittel="Ikoner">
          <div role="group" aria-label="Ikonstørrelse" style={{ display: 'flex', gap: 6 }}>
            {STORRELSER.map((s) => (
              <button
                key={s.id}
                aria-pressed={oppsett.ikonstorrelse === s.id}
                onClick={() => sett({ ikonstorrelse: s.id })}
                style={oppsett.ikonstorrelse === s.id ? primar : knapp}
              >
                {s.navn}
              </button>
            ))}
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
            <input type="checkbox" checked={oppsett.visWidgets} onChange={(e) => sett({ visWidgets: e.target.checked })} style={{ width: 20, height: 20 }} />
            Vis widgets (apper i bruk og notatlapp) øverst
          </label>
        </Del>

        <Del tittel={`Skjulte apper (${skjulte.length})`}>
          {skjulte.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--color-dempet)', fontSize: '.9rem' }}>Ingen. Skjul apper du ikke bruker fra appvinduet eller med − i redigeringsmodus.</p>
          ) : (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {skjulte.map((a) => (
                <li key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Ikon app={a} storrelse={36} />
                  <span style={{ flex: 1, fontWeight: 600 }}>{a.navn}</span>
                  <button style={{ ...knapp, padding: '6px 12px', fontSize: '.85rem' }} onClick={() => setOppsett((o) => visIgjen(o, a.id))}>
                    Vis igjen
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Del>

        <Del tittel="Oppsett">
          <p style={{ margin: 0, fontSize: '.9rem', color: 'var(--color-dempet)' }}>
            Hjemskjermen lagres i nettleseren på denne enheten. Last ned oppsettet for å ta det med til en annen maskin.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button style={knapp} onClick={lastNed}>
              Last ned oppsett
            </button>
            <button style={knapp} onClick={() => importRef.current?.click()}>
              Hent oppsett …
            </button>
            <button style={{ ...knapp, color: '#ffb4a8' }} onClick={tilbakestill}>
              Tilbakestill
            </button>
            <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={(e) => { hentFil(e.target.files?.[0]); e.target.value = '' }} />
          </div>
        </Del>

        {melding && (
          <p role="status" style={{ margin: 0, padding: '10px 14px', borderRadius: 12, background: 'rgba(124,196,255,.14)', fontSize: '.9rem' }}>
            {melding}
          </p>
        )}
      </div>
    </div>
  )
}

function Del({ tittel, children }: { tittel: string; children: ReactNode }) {
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <h3 style={{ ...etikett, margin: 0 }}>{tittel}</h3>
      {children}
    </section>
  )
}

function Prove({ navn, valgt, bakgrunn, onVelg }: { navn: string; valgt: boolean; bakgrunn: string; onVelg: () => void }) {
  return (
    <button
      aria-pressed={valgt}
      onClick={onVelg}
      style={{ all: 'unset', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'stretch', textAlign: 'center', fontSize: '.8rem', fontWeight: 600 }}
    >
      <span style={{ height: 64, borderRadius: 14, background: bakgrunn, outline: valgt ? '3px solid var(--color-fokus)' : '1px solid var(--color-glass-kant)', outlineOffset: valgt ? 2 : 0 }} />
      {navn}
    </button>
  )
}
