// «Lever til læreren» (elevsiden), mottak hos læreren og klasseoversikten. Alt uten server:
// elevens fremgang ligger i selve lenken/QR-koden, og lærerens liste ligger bare i lærerens nettleser.
import { useMemo, useState, type CSSProperties } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import VerktoySide from '../components/VerktoySide'
import { felt, knapp, panel, primar } from '../components/stil'
import { les, skriv, useLagret } from '../lib/lagring'
import { seksjoner, sider } from '../features/aktivitetshefte/innhold'
import { puslespill } from '../features/aktivitetshefte/puslespill'
import {
  fjernLevering, kodLevering, lagLevering, leggTilLevering, lesKlasseliste, lesLevering, leveringLenke, MAKS_NAVN, NOKKEL_ELEVNAVN, NOKKEL_LEVERINGER, oppsummer, prosent,
  renskNavn, skrivesvarTekst, trekkUtKode, type Klasseliste, type Levering, type Utfall,
} from '../features/aktivitetshefte/levering'
import { OK, trykk, useHefte } from './AktivitetshefteFelles'

const tekstTittel: CSSProperties = { margin: 0, font: '700 1.25rem/1.2 var(--font-display)' }
const dato = (ms: number) => new Date(ms).toLocaleString('nb-NO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

async function kopier(tekst: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(tekst)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = tekst
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      ta.remove()
      return ok
    } catch {
      return false
    }
  }
}

function KopierKnapp({ tekst, merke, ferdig, primaer }: { tekst: string; merke: string; ferdig: string; primaer?: boolean }) {
  const [status, setStatus] = useState<'' | 'ok' | 'feil'>('')
  return (
    <button
      style={{ ...(primaer ? primar : knapp), minHeight: 48, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
      onClick={async () => {
        setStatus((await kopier(tekst)) ? 'ok' : 'feil')
        setTimeout(() => setStatus(''), 2500)
      }}
    >
      {status === 'ok' ? ferdig : status === 'feil' ? 'Klarte ikke å kopiere' : merke}
    </button>
  )
}

const statusTekst = ['Ikke startet', 'Påbegynt', 'Ferdig'] as const

function Sammendrag({ l }: { l: Levering }) {
  const { sum } = oppsummer(l, sider)
  const p = prosent(sum)
  return (
    <p style={{ margin: 0, fontSize: '1.05rem' }}>
      <strong>{l.navn}</strong>: {sum.ferdige} av {sum.antall} sider ferdige
      {p !== null && <> · {sum.riktige} av {sum.totalt} riktige ({p} %)</>}
      <span style={{ color: 'var(--color-dempet)' }}> · {dato(l.tid)}</span>
    </p>
  )
}

// ---------- Elev

export function Lever() {
  const { t } = useHefte()
  const [navn, setNavn] = useState(() => {
    const n = les<unknown>(NOKKEL_ELEVNAVN, '')
    return typeof n === 'string' ? n.slice(0, MAKS_NAVN) : ''
  })
  const [tid, setTid] = useState(() => Date.now())
  const ren = renskNavn(navn)
  const levering = useMemo(() => (ren ? lagLevering(ren, tid, sider, t, puslespill) : null), [ren, tid, t])
  const kode = levering ? kodLevering(levering, sider) : ''
  const lenke = kode ? leveringLenke(location.origin + location.pathname, kode) : ''
  const skrivesvar = ren ? skrivesvarTekst(ren, sider, t) : ''
  const antall = { 0: 0, 1: 0, 2: 0 } as Record<number, number>
  levering?.sider.forEach((s) => antall[s.status]++)

  return (
    <VerktoySide tittel="Lever til læreren" verktoy={<a href="#aktivitetshefte" style={{ ...knapp, minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>Innhold</a>}>
      <section style={{ ...panel, display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 640 }}>
        <label htmlFor="lev-navn" style={{ fontWeight: 600 }}>
          Fornavn eller initialer
        </label>
        <input
          id="lev-navn"
          value={navn}
          maxLength={MAKS_NAVN}
          autoComplete="off"
          onChange={(e) => {
            setNavn(e.target.value)
            skriv(NOKKEL_ELEVNAVN, renskNavn(e.target.value))
            setTid(Date.now())
          }}
          style={{ ...felt, minHeight: 48, fontSize: '1.1rem' }}
        />
        <p style={{ margin: 0, fontSize: '.9rem', color: 'var(--color-dempet)' }}>
          Navnet huskes bare i denne nettleseren og sendes ikke til noen server. Det havner bare i koden du viser læreren.
        </p>
      </section>

      {levering ? (
        <>
          <section aria-label="Oppsummering" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Sammendrag l={levering} />
            <span style={{ color: 'var(--color-dempet)' }}>
              {statusTekst.map((n, i) => `${antall[i]} ${n.toLowerCase()}`).join(' · ')}
            </span>
          </section>

          <section style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <div style={{ background: '#fff', padding: 18, borderRadius: 20, lineHeight: 0, width: 'min(100%, 460px)', boxSizing: 'border-box' }}>
              <QRCodeSVG value={lenke} size={512} level="L" marginSize={0} style={{ width: '100%', height: 'auto' }} role="img" aria-label="QR-kode med innleveringen din" />
            </div>
            <div style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: 12, maxWidth: '46ch' }}>
              <p style={{ margin: 0 }}>Vis QR-koden til læreren, så skanner hen den. Du kan også kopiere koden og sende den.</p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <KopierKnapp primaer tekst={lenke} merke="Kopier kode" ferdig="Kopiert ✓" />
                <button style={{ ...knapp, minHeight: 48 }} onClick={() => setTid(Date.now())}>
                  Lag ny kode nå
                </button>
              </div>
              <p style={{ margin: 0, fontSize: '.85rem', color: 'var(--color-dempet)' }}>
                Koden viser bare hvilke sider du har gjort og hvor mange som er riktige, ikke det du har skrevet.
              </p>
              <div style={{ borderTop: '1px solid var(--color-glass-kant)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {skrivesvar ? (
                  <>
                    <KopierKnapp tekst={skrivesvar} merke="Kopier skrivesvar" ferdig="Skrivesvar kopiert ✓" />
                    <span style={{ fontSize: '.85rem', color: 'var(--color-dempet)' }}>Teksten du har skrevet, som vanlig tekst. Lim den inn der læreren ber om den.</span>
                  </>
                ) : (
                  <span style={{ fontSize: '.9rem', color: 'var(--color-dempet)' }}>Du har ikke skrevet noen egne svar ennå.</span>
                )}
              </div>
            </div>
          </section>
        </>
      ) : (
        <p role="status" style={{ margin: 0, color: 'var(--color-dev)' }}>
          Skriv navnet ditt for å lage koden.
        </p>
      )}
    </VerktoySide>
  )
}

// ---------- Lærer: mottak

function useKlasseliste() {
  return useLagret<Klasseliste>(NOKKEL_LEVERINGER, [], (d) => lesKlasseliste(d, sider))
}

const utfallTekst: Record<Utfall, string> = {
  ny: 'Lagt til i klasseoversikten.',
  erstattet: 'Oppdatert: den nye leveringen erstattet den forrige fra samme navn.',
  beholdt: 'Du har allerede en nyere levering fra dette navnet, så den gamle ble ikke lagt inn.',
}

export function Mottak({ kode }: { kode: string }) {
  const [liste, setListe] = useKlasseliste()
  const [utfall, setUtfall] = useState<Utfall | null>(null)
  const r = useMemo(() => lesLevering(kode, sider), [kode])
  return (
    <VerktoySide tittel="Levering fra elev" verktoy={<a href="#aktivitetshefte/laerer" style={{ ...knapp, minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>For læreren</a>}>
      {r.ok ? (
        <section style={{ ...panel, display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 720 }}>
          <Sammendrag l={r.verdi} />
          <SideListe l={r.verdi} />
          {utfall ? (
            <>
              <p role="status" style={{ margin: 0, color: OK, fontWeight: 600 }}>{utfallTekst[utfall]}</p>
              <a href="#aktivitetshefte/laerer" style={{ ...primar, minHeight: 48, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' }}>
                Åpne klasseoversikten
              </a>
            </>
          ) : (
            <button
              style={{ ...primar, minHeight: 48, alignSelf: 'flex-start' }}
              onClick={() => {
                const x = leggTilLevering(liste, r.verdi)
                setListe(x.liste)
                setUtfall(x.utfall)
              }}
            >
              Legg til i klasseoversikten
            </button>
          )}
          <p style={{ margin: 0, fontSize: '.85rem', color: 'var(--color-dempet)' }}>Navnet lagres bare i denne nettleseren.</p>
        </section>
      ) : (
        <section style={{ ...panel, maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <p role="alert" style={{ margin: 0, color: 'var(--color-dev)', fontWeight: 600 }}>{r.feil}</p>
          <a href="#aktivitetshefte/laerer" style={{ ...knapp, minHeight: 44, display: 'inline-flex', alignItems: 'center', alignSelf: 'flex-start' }}>
            Til klasseoversikten
          </a>
        </section>
      )}
    </VerktoySide>
  )
}

function SideListe({ l }: { l: Levering }) {
  const { perSeksjon } = oppsummer(l, sider)
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: 6 }}>
      {seksjoner.filter((s) => perSeksjon[s.id]).map((s) => {
        const x = perSeksjon[s.id]!
        const p = prosent(x)
        return (
          <li key={s.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
            <span lang="en" style={{ color: s.farge }}>{s.navn}</span>
            <span>{x.ferdige}/{x.antall}{p !== null && ` · ${p} %`}</span>
          </li>
        )
      })}
    </ul>
  )
}

// ---------- Lærer: klasseoversikt

export function Klasseoversikt() {
  const [liste, setListe] = useKlasseliste()
  const [innlimt, setInnlimt] = useState('')
  const [melding, setMelding] = useState<{ tekst: string; feil: boolean } | null>(null)
  const [bekreft, setBekreft] = useState(false)
  const kolonner = seksjoner.filter((s) => sider.some((x) => x.seksjon === s.id && x.oppgaver.length))
  const celle: CSSProperties = { borderBottom: '1px solid var(--color-glass-kant)', padding: '10px 7px', textAlign: 'left', verticalAlign: 'middle', fontSize: '1rem' }

  function leggTilManuelt() {
    const r = lesLevering(trekkUtKode(innlimt), sider)
    if (!r.ok) return setMelding({ tekst: r.feil, feil: true })
    const x = leggTilLevering(liste, r.verdi)
    setListe(x.liste)
    setInnlimt('')
    setMelding({ tekst: `${r.verdi.navn}: ${utfallTekst[x.utfall]}`, feil: x.utfall === 'beholdt' })
  }

  return (
    <section aria-labelledby="klasseoversikt" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2 id="klasseoversikt" style={tekstTittel}>Klasseoversikt</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          leggTilManuelt()
        }}
        style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}
      >
        <input
          aria-label="Lim inn kode eller lenke fra en elev"
          placeholder="Lim inn kode eller lenke fra en elev"
          value={innlimt}
          onChange={(e) => setInnlimt(e.target.value)}
          style={{ ...felt, flex: '1 1 260px', width: 'auto', minHeight: 48 }}
        />
        <button type="submit" style={{ ...primar, minHeight: 48 }} disabled={!innlimt.trim()}>
          Legg til
        </button>
      </form>
      {melding && (
        <p role={melding.feil ? 'alert' : 'status'} style={{ margin: 0, color: melding.feil ? 'var(--color-dev)' : OK, fontWeight: 600 }}>
          {melding.tekst}
        </p>
      )}

      {liste.length === 0 ? (
        <p style={{ margin: 0, color: 'var(--color-dempet)', maxWidth: '65ch' }}>
          Ingen leveringer ennå. Elevene trykker «Lever til læreren» i heftet; du skanner QR-koden, eller limer inn koden her.
        </p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table data-testid="klasseoversikt" style={{ borderCollapse: 'collapse', width: '100%', minWidth: 760 }}>
            <caption style={{ textAlign: 'left', color: 'var(--color-dempet)', paddingBottom: 6, fontSize: '.9rem' }}>
              Sider ferdige og andel riktige (bare oppgaver som rettes automatisk). Sortert etter navn.
            </caption>
            <thead>
              <tr>
                <th scope="col" style={celle}>Navn</th>
                {kolonner.map((k) => (
                  <th key={k.id} scope="col" lang="en" style={{ ...celle, color: k.farge, fontSize: '.88rem' }}>{k.navn}</th>
                ))}
                <th scope="col" style={celle}>Totalt</th>
                <th scope="col" style={celle}>Sist levert</th>
                <th scope="col" style={celle}><span className="sr-only" style={{ position: 'absolute', left: -9999 }}>Slett</span></th>
              </tr>
            </thead>
            <tbody>
              {liste.map((l) => {
                const { perSeksjon, sum } = oppsummer(l, sider)
                const vis = (x: { ferdige: number; antall: number; riktige: number; totalt: number } | undefined) => {
                  if (!x) return '–'
                  const p = prosent(x)
                  return (
                    <>
                      <strong>{x.ferdige}/{x.antall}</strong>
                      {p !== null && <span style={{ color: 'var(--color-dempet)' }}> · {p} %</span>}
                    </>
                  )
                }
                return (
                  <tr key={l.navn}>
                    <th scope="row" style={{ ...celle, fontWeight: 700 }}>{l.navn}</th>
                    {kolonner.map((k) => (
                      <td key={k.id} style={celle}>{vis(perSeksjon[k.id])}</td>
                    ))}
                    <td style={{ ...celle, whiteSpace: 'nowrap' }}>{vis(sum)}</td>
                    <td style={{ ...celle, color: 'var(--color-dempet)', fontSize: '.9rem', minWidth: 84 }}>{dato(l.tid)}</td>
                    <td style={celle}>
                      <button style={{ ...trykk, minWidth: 44 }} aria-label={`Slett ${l.navn}`} onClick={() => setListe(fjernLevering(liste, l.navn))}>
                        ✕
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        {liste.length > 0 &&
          (bekreft ? (
            <>
              <span>Tømme hele klasseoversikten? Det kan ikke angres.</span>
              <button style={{ ...trykk, color: '#ff8a80' }} onClick={() => { setListe([]); setBekreft(false) }}>Ja, tøm</button>
              <button style={trykk} onClick={() => setBekreft(false)}>Avbryt</button>
            </>
          ) : (
            <button style={trykk} onClick={() => setBekreft(true)}>Tøm klasseoversikt</button>
          ))}
      </div>
      <p style={{ margin: 0, fontSize: '.85rem', color: 'var(--color-dempet)' }}>
        Navnene lagres bare på denne enheten, i denne nettleseren. Husk å tømme oversikten før du låner bort maskinen eller viser skjermen til andre.
      </p>
    </section>
  )
}
