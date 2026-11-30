// Aktivitetshefte 7 Engelsk – den digitale utgaven av «Word Explorers – Activity Book 5».
// `#aktivitetshefte` = innhold, `#aktivitetshefte/<side>` = en side, `#aktivitetshefte/laerer` = for læreren.
import { useMemo, useState, type CSSProperties } from 'react'
import VerktoySide from '../components/VerktoySide'
import { knapp, primar } from '../components/stil'
import { useLagret } from '../lib/lagring'
import { kompetansemaal, LYTTEROM, seksjoner, seksjonMap, sideIndeks, sider } from '../features/aktivitetshefte/innhold'
import { bingoStatus, fremdrift, harSvar, sideStatus } from '../features/aktivitetshefte/sjekk'
import { lesTilstand, medFlagg, medSvar, NOKKEL, tomTilstand } from '../features/aktivitetshefte/tilstand'
import { puslespill } from '../features/aktivitetshefte/puslespill'
import type { Side } from '../features/aktivitetshefte/typer'
import { Blokker, HefteKontekst, OK, trykk, useHefte, type HefteApi } from './AktivitetshefteFelles'
import { OppgaveKort } from './AktivitetshefteOppgaver'

export default function Aktivitetshefte({ deler }: { deler: string[] }) {
  const [t, setT] = useLagret(NOKKEL, tomTilstand(), lesTilstand)
  const api = useMemo<HefteApi>(
    () => ({
      t,
      sett: (n, v) => setT((x) => medSvar(x, n, v)),
      flagg: (felt, n, pa) => setT((x) => medFlagg(x, felt, n, pa)),
    }),
    [t, setT],
  )
  const del = deler[0]
  const side = del ? sider[sideIndeks.get(del) ?? -1] : undefined
  return (
    <HefteKontekst.Provider value={api}>
      {del === 'laerer' ? (
        <Laerer onNullstill={() => setT(tomTilstand())} onVisFasit={(v) => setT((x) => ({ ...x, visFasit: v || undefined }))} />
      ) : side ? (
        <SideVisning key={side.id} side={side} />
      ) : (
        <Innhold onNullstill={() => setT(tomTilstand())} />
      )}
    </HefteKontekst.Provider>
  )
}

const lenke = (id: string) => `#aktivitetshefte/${id}`

function Fremdrift() {
  const { t } = useHefte()
  const f = fremdrift(sider, t, puslespill)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 420 }}>
      <span style={{ fontSize: '.95rem' }}>
        <strong>{f.ferdige}</strong> av {f.antall} sider ferdige
      </span>
      <div role="progressbar" aria-valuenow={f.ferdige} aria-valuemin={0} aria-valuemax={f.antall} aria-label="Sider ferdige" style={{ height: 10, borderRadius: 99, background: 'rgba(255,255,255,.1)', overflow: 'hidden' }}>
        <div style={{ width: `${f.prosent}%`, height: '100%', background: OK, transition: 'width .3s' }} />
      </div>
    </div>
  )
}

function Nullstill({ onNullstill }: { onNullstill: () => void }) {
  const [bekreft, setBekreft] = useState(false)
  return bekreft ? (
    <span style={{ display: 'inline-flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
      <span>Slette alle svar på denne enheten? Det kan ikke angres.</span>
      <button
        style={{ ...trykk, color: '#ff8a80' }}
        onClick={() => {
          onNullstill()
          setBekreft(false)
        }}
      >
        Ja, nullstill
      </button>
      <button style={trykk} onClick={() => setBekreft(false)}>
        Avbryt
      </button>
    </span>
  ) : (
    <button style={trykk} onClick={() => setBekreft(true)}>
      Nullstill hefte
    </button>
  )
}

// ---------- Innhold

function Innhold({ onNullstill }: { onNullstill: () => void }) {
  const { t } = useHefte()
  const forste = sider.find((s) => s.seksjon !== 'bingo' && s.oppgaver.length && !sideStatus(s, t, puslespill).ferdig)
  const begynt = sider.some((s) => s.oppgaver.some((o) => harSvar(s.id, o, t)))

  return (
    <VerktoySide tittel="Aktivitetshefte 7 Engelsk" verktoy={<a href={lenke('laerer')} style={{ ...knapp, minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>For læreren</a>}>
      <BingoKort />
      <section style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
        <img src="/aktivitetshefte/cover4.jpg" alt="Children celebrating around a Christmas tree and a snowman" style={{ width: 'min(100%, 340px)', borderRadius: 20, aspectRatio: '7 / 4', objectFit: 'cover' }} />
        <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 lang="en" style={{ margin: 0, font: '700 clamp(1.6rem, 4vw, 2.3rem)/1.1 var(--font-display)' }}>
            Word Explorers
          </h2>
          <p style={{ margin: 0, color: 'var(--color-dempet)', maxWidth: '56ch' }}>
            Engelsk aktivitetshefte for 7. trinn, laget etter LK20. Gjør oppgavene rett på skjermen. Svarene lagres bare på denne enheten.
          </p>
          <Fremdrift />
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {forste && (
              <a href={lenke(forste.id)} style={{ ...primar, minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>
                {begynt ? `Fortsett: ${forste.tittel}` : 'Start heftet'}
              </a>
            )}
          </div>
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 330px), 1fr))', gap: 16, alignItems: 'start' }}>
        {seksjoner.filter((sek) => sek.id !== 'bingo').map((sek) => {
          const liste = sider.filter((s) => s.seksjon === sek.id)
          const ferdige = liste.filter((s) => sideStatus(s, t, puslespill).ferdig).length
          const telles = liste.filter((s) => s.oppgaver.length).length
          return (
            <section
              key={sek.id}
              aria-labelledby={`sek-${sek.id}`}
              style={{ background: 'var(--color-glass)', border: '1px solid var(--color-glass-kant)', borderRadius: 20, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              <header style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                {sek.bilde && <img src={sek.bilde} alt="" width={64} height={64} style={{ borderRadius: 14, objectFit: 'cover', background: '#fff', flex: 'none' }} />}
                <div style={{ flex: 1 }}>
                  <h2 id={`sek-${sek.id}`} lang="en" style={{ margin: 0, font: '700 1.2rem/1.2 var(--font-display)', color: sek.farge }}>
                    {sek.navn}
                  </h2>
                  <span style={{ fontSize: '.85rem', color: 'var(--color-dempet)' }}>{sek.om}</span>
                </div>
                {telles > 0 && (
                  <span style={{ fontSize: '.85rem', color: ferdige === telles ? OK : 'var(--color-svak)', whiteSpace: 'nowrap' }}>
                    {ferdige}/{telles}
                  </span>
                )}
              </header>
              <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column' }}>
                {liste.map((s) => {
                  const st = sideStatus(s, t, puslespill)
                  const paabegynt = !st.ferdig && s.oppgaver.some((o) => harSvar(s.id, o, t))
                  return (
                    <li key={s.id}>
                      <a
                        href={lenke(s.id)}
                        style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, padding: '4px 6px', borderRadius: 10, color: 'inherit', textDecoration: 'none' }}
                      >
                        <Statusprikk ferdig={st.ferdig} paabegynt={paabegynt} info={!s.oppgaver.length} />
                        <span lang="en" style={{ flex: 1 }}>
                          {s.tittel}
                        </span>
                        {s.ekspert && <span style={{ fontSize: '.75rem', padding: '2px 8px', borderRadius: 99, border: `1px solid ${sek.farge}`, color: sek.farge }}>Ekspert</span>}
                        {s.oppgaver.length > 0 && !st.ferdig && st.ferdige > 0 && (
                          <span style={{ fontSize: '.8rem', color: 'var(--color-svak)' }}>
                            {st.ferdige}/{st.antall}
                          </span>
                        )}
                      </a>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>

      <footer style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', color: 'var(--color-dempet)', fontSize: '.9rem' }}>
        <Nullstill onNullstill={onNullstill} />
        <span>Ingen navn, ingen innlogging. Alt ligger bare i denne nettleseren.</span>
      </footer>
    </VerktoySide>
  )
}

/** Aktivitetsbingoen er en egen oppgave som står øverst på innholdssiden. */
function BingoKort() {
  const { t } = useHefte()
  const side = sider.find((s) => s.seksjon === 'bingo')
  const o = side?.oppgaver[0]
  if (!side || !o || o.type !== 'bingo') return null
  const sek = seksjonMap.bingo
  const b = bingoStatus(o.ruter, t.svar[`${side.id}.${o.id}`])
  const superBingo = b.kryss === b.totalt
  return (
    <section
      aria-labelledby="sek-bingo"
      style={{
        display: 'flex',
        gap: 20,
        flexWrap: 'wrap',
        alignItems: 'center',
        padding: 20,
        borderRadius: 24,
        border: `2px solid ${sek.farge}`,
        background: 'var(--color-glass)',
      }}
    >
      <div aria-hidden="true" style={{ fontSize: '3rem', lineHeight: 1 }}>
        🎯
      </div>
      <div style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <h2 id="sek-bingo" lang="en" style={{ margin: 0, font: '700 clamp(1.4rem, 3.5vw, 1.9rem)/1.1 var(--font-display)', color: sek.farge }}>
          {sek.navn}
        </h2>
        <span style={{ color: 'var(--color-dempet)' }}>{sek.om}</span>
        <span style={{ fontSize: '.95rem' }}>
          <strong>{b.kryss}</strong> av {b.totalt} ruter krysset av
          {b.bingoer > 0 && <strong style={{ color: OK }}> · {superBingo ? 'SUPER BINGO! 🎉' : `${b.bingoer} BINGO${b.bingoer > 1 ? 'er' : ''}! 🎉`}</strong>}
        </span>
      </div>
      <a href={lenke(side.id)} style={{ ...primar, minHeight: 48, display: 'inline-flex', alignItems: 'center', fontSize: '1.05rem' }}>
        {b.kryss > 1 ? 'Fortsett bingoen' : 'Åpne bingoen'}
      </a>
    </section>
  )
}

function Statusprikk({ ferdig, paabegynt, info }: { ferdig: boolean; paabegynt: boolean; info: boolean }) {
  const stil: CSSProperties = { width: 22, height: 22, borderRadius: '50%', flex: 'none', display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 800 }
  if (info) return <span aria-label="Informasjonsside" style={{ ...stil, border: '1.5px dotted var(--color-svak)' }} />
  if (ferdig)
    return (
      <span aria-label="Ferdig" style={{ ...stil, background: OK, color: '#11151c' }}>
        ✓
      </span>
    )
  return (
    <span
      aria-label={paabegynt ? 'Påbegynt' : 'Ikke startet'}
      style={{ ...stil, border: '2px solid var(--color-svak)', background: paabegynt ? 'linear-gradient(90deg, var(--color-dev) 50%, transparent 50%)' : 'transparent' }}
    />
  )
}

// ---------- En side

function SideVisning({ side }: { side: Side }) {
  const { t } = useHefte()
  const i = sideIndeks.get(side.id)!
  const forrige = sider[i - 1]
  const neste = sider[i + 1]
  const sek = seksjonMap[side.seksjon]
  const st = sideStatus(side, t, puslespill)
  const navLenke: CSSProperties = { ...knapp, minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: 6, maxWidth: '100%' }

  return (
    <VerktoySide
      tittel="Aktivitetshefte 7 Engelsk"
      verktoy={
        <a href="#aktivitetshefte" style={navLenke}>
          Innhold
        </a>
      }
    >
      <div style={{ '--aksent': sek.farge, display: 'flex', flexDirection: 'column', gap: 20 } as CSSProperties}>
        <header style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', fontSize: '.92rem' }}>
            <span lang="en" style={{ color: sek.farge, fontWeight: 600 }}>
              {sek.navn}
            </span>
            {side.ekspert && <span style={{ fontSize: '.78rem', padding: '2px 8px', borderRadius: 99, border: `1px solid ${sek.farge}`, color: sek.farge }}>Ekspert · Year 7+</span>}
            <span style={{ color: 'var(--color-svak)' }}>
              Side {i + 1} av {sider.length}
            </span>
            {st.antall > 0 && (
              <span style={{ color: st.ferdig ? OK : 'var(--color-svak)' }}>
                · {st.ferdig ? 'Ferdig ✓' : `${st.ferdige} av ${st.antall} oppgaver ferdige`}
              </span>
            )}
          </div>
          <h2 lang="en" style={{ margin: 0, font: '700 clamp(1.7rem, 4.5vw, 2.4rem)/1.1 var(--font-display)' }}>
            {side.tittel}
          </h2>
          {side.mal && (
            <p lang="en" style={{ margin: 0, color: 'var(--color-dempet)', maxWidth: '75ch', fontSize: '.95rem' }}>
              <strong>Learning goal:</strong> {side.mal}
            </p>
          )}
          {t.visFasit && (
            <p role="note" style={{ margin: 0, color: 'var(--color-fasit)', fontSize: '.9rem' }}>
              Fasit vises på alle oppgaver (lærervalg). Slå av under «For læreren».
            </p>
          )}
        </header>

        {side.intro && (
          <div lang="en" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Blokker blokker={side.intro} />
          </div>
        )}

        {side.oppgaver.map((o) => (
          <OppgaveKort key={`${side.id}.${o.id}`} sideId={side.id} o={o} farge={sek.farge} />
        ))}

        <nav aria-label="Bla i heftet" style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap', borderTop: '1px solid var(--color-glass-kant)', paddingTop: 16 }}>
          {forrige ? (
            <a href={lenke(forrige.id)} style={navLenke} rel="prev">
              ← Forrige<span style={{ fontWeight: 400, color: 'var(--color-dempet)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>: {forrige.tittel}</span>
            </a>
          ) : (
            <span />
          )}
          {neste ? (
            <a href={lenke(neste.id)} style={{ ...navLenke, ...primar, minHeight: 44, display: 'inline-flex', alignItems: 'center' }} rel="next">
              Neste: {neste.tittel} →
            </a>
          ) : (
            <a href="#aktivitetshefte" style={{ ...navLenke, ...primar, minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>
              Tilbake til innholdet
            </a>
          )}
        </nav>
      </div>
      <HjorneNav forrige={forrige} neste={neste} />
    </VerktoySide>
  )
}

// ---------- For læreren

function Laerer({ onNullstill, onVisFasit }: { onNullstill: () => void; onVisFasit: (v: boolean) => void }) {
  const { t } = useHefte()
  const celle: CSSProperties = { borderBottom: '1px solid var(--color-glass-kant)', padding: '8px 10px', textAlign: 'left', verticalAlign: 'top' }
  const navn = (id: string) => sider.find((s) => s.id === id)?.tittel ?? id
  return (
    <VerktoySide tittel="For læreren" verktoy={<a href="#aktivitetshefte" style={{ ...knapp, minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>Innhold</a>}>
      <section style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: '75ch' }}>
        <p style={{ margin: 0 }}>
          Dette er den digitale utgaven av <em lang="en">Word Explorers – Activity Book 5</em> (7. trinn). Oppgavene er de samme som i papirheftet, med samme nivåer
          (★ til ★★★). Lukkede oppgaver rettes med «Sjekk svar», og fasiten vises bare når eleven ber om den. Åpne skrive- og snakkeoppgaver krysses av som «Gjort».
        </p>
        <p style={{ margin: 0, color: 'var(--color-dempet)' }}>
          Svarene lagres bare i nettleseren på enheten eleven bruker, uten navn og uten nettverk. Delte maskiner bør nullstilles mellom elever.
        </p>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, cursor: 'pointer', fontWeight: 600 }}>
          <input type="checkbox" checked={!!t.visFasit} onChange={(e) => onVisFasit(e.target.checked)} style={{ width: 22, height: 22, accentColor: 'var(--color-ok)' }} />
          Vis fasit på alle oppgaver (f.eks. ved gjennomgang på tavla)
        </label>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <a href={LYTTEROM} target="_blank" rel="noopener noreferrer" style={{ ...trykk }}>
            Lytterommet (lesetekstene lest høyt)
          </a>
          <Nullstill onNullstill={onNullstill} />
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h2 style={{ margin: 0, font: '700 1.25rem/1.2 var(--font-display)' }}>Kompetansemål (LK20 engelsk, forkortet)</h2>
        <div style={{ overflowX: 'auto' }}>
          <table lang="en" style={{ borderCollapse: 'collapse', width: '100%', minWidth: 560 }}>
            <thead>
              <tr>
                <th style={celle}>Section</th>
                <th style={celle}>Competence aims</th>
                <th style={celle}>Pages</th>
              </tr>
            </thead>
            <tbody>
              {kompetansemaal.map((k) => {
                const [fra, til] = k.sider.split('–')
                return (
                  <tr key={k.seksjon}>
                    <td style={{ ...celle, fontWeight: 600 }}>{k.seksjon}</td>
                    <td style={celle}>{k.maal}</td>
                    <td style={{ ...celle, whiteSpace: 'nowrap' }}>
                      <a href={lenke(fra)} style={{ color: 'var(--color-fokus)' }}>
                        {navn(fra)}
                      </a>{' '}
                      –{' '}
                      <a href={lenke(til)} style={{ color: 'var(--color-fokus)' }}>
                        {navn(til)}
                      </a>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: '75ch' }}>
        <h2 style={{ margin: 0, font: '700 1.25rem/1.2 var(--font-display)' }}>Slik er heftet tilpasset skjerm</h2>
        <ul style={{ margin: 0, paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 4, color: 'var(--color-dempet)' }}>
          <li>Ringe rundt / krysse av → knapper. Trekke streker → nedtrekkslister. Sortere → trykk på riktig kolonne. Streke under → trykk på ordene.</li>
          <li>Kryssord og ordjakter er de samme rutenettene som i papirheftet.</li>
          <li>«Read and colour» → les setningen og trykk riktig farge. Tegneoppgaver er merket «Gjør på papir» eller gjort om til skriveoppgaver.</li>
          <li>Kortspillet «Snowman Meltdown»: regler og kortliste er digitale; selve kortene skrives ut fra papirheftet. Kortbaksidene er utelatt.</li>
          <li>Signaturfeltet på bingoen er utelatt, så ingen navn lagres.</li>
        </ul>
      </section>
    </VerktoySide>
  )
}


/** Forrige/neste ligger fast nede i venstre og høyre hjørne, så eleven slipper å bla til bunnen. */
function HjorneNav({ forrige, neste }: { forrige?: Side; neste?: Side }) {
  const fast: CSSProperties = {
    position: 'fixed',
    bottom: 'max(16px, env(safe-area-inset-bottom))',
    zIndex: 15,
    minHeight: 52,
    padding: '0 20px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    fontWeight: 700,
    fontSize: '1rem',
    borderRadius: 999,
    textDecoration: 'none',
    boxShadow: '0 6px 20px rgba(0,0,0,.35)',
  }
  const venstre: CSSProperties = { ...fast, left: 'max(16px, env(safe-area-inset-left))', background: 'var(--color-ark)', color: 'var(--color-tekst)', border: '1px solid var(--color-glass-kant)' }
  const hoyre: CSSProperties = { ...fast, right: 'max(16px, env(safe-area-inset-right))', background: 'var(--color-tekst)', color: 'var(--color-bakgrunn)' }
  return (
    <>
      {forrige && (
        <a href={lenke(forrige.id)} aria-label={`Forrige side: ${forrige.tittel}`} title={forrige.tittel} style={venstre}>
          ← Forrige
        </a>
      )}
      {neste ? (
        <a href={lenke(neste.id)} aria-label={`Neste side: ${neste.tittel}`} title={neste.tittel} style={hoyre}>
          Neste →
        </a>
      ) : (
        <a href="#aktivitetshefte" style={hoyre}>
          Til innholdet
        </a>
      )}
      {/* Plass under innholdet så de faste knappene ikke dekker siste oppgave */}
      <div aria-hidden="true" style={{ height: 72 }} />
    </>
  )
}
