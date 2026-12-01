// Aktivitetshefte matematikk 7 – «Tallknusere», digital utgave av papirheftet (samme sider og oppgavenummer).
// `#mattehefte` = innhold, `#mattehefte/<side>` = en side (sidetall som i papirheftet), `#mattehefte/laerer` = lærervisning.
import { useMemo, type CSSProperties } from 'react'
import VerktoySide from '../components/VerktoySide'
import { knapp, primar } from '../components/stil'
import { useLagret } from '../lib/lagring'
import { lesTilstand, medFlagg, medSvar, tomTilstand } from '../features/aktivitetshefte/tilstand'
import { KORT_BAKGRUNN, TONER } from '../features/mattehefte/farger'
import { bingoRuter, erFasitside, finnSide, lenke, maalSider, meta, oppgaverPaaSiden, seksjonMap, seksjoner, sider } from '../features/mattehefte/innhold'
import { fasitHtml } from '../features/mattehefte/retting'
import { bingoStatusMatte, fremdrift, harSvar, NOKKEL, sideStatus } from '../features/mattehefte/status'
import type { Side } from '../features/mattehefte/typer'
import { Fremdrift, HefteKontekst, HjorneNav, Nullstill, OK, Statusprikk, useHefte, type HefteApi } from './HefteGrunn'
import { Html } from './MatteFigurer'
import { FasitFigur, OppgaveKort } from './MatteOppgaver'

const TITTEL = 'Mattehefte 7'
const knappLenke: CSSProperties = { ...knapp, minHeight: 44, display: 'inline-flex', alignItems: 'center' }

export default function Mattehefte({ deler }: { deler: string[] }) {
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
  const nr = /^\d+$/.test(del ?? '') ? Number(del) : 0
  const side = del === 'laerer' || erFasitside(nr) ? undefined : finnSide(del)
  const skjema = { '--kort': KORT_BAKGRUNN } as CSSProperties
  return (
    <HefteKontekst.Provider value={api}>
      <div style={skjema}>
        {del === 'laerer' || erFasitside(nr) ? (
          <Laerer onNullstill={() => setT(tomTilstand())} onVisFasit={(v) => setT((x) => ({ ...x, visFasit: v || undefined }))} />
        ) : side ? (
          <SideVisning key={side.id} side={side} />
        ) : (
          <Innhold onNullstill={() => setT(tomTilstand())} />
        )}
      </div>
    </HefteKontekst.Provider>
  )
}

const toneVars = (tone: keyof typeof TONER) =>
  ({ '--aksent': TONER[tone].tekst, '--aksent-tekst': TONER[tone].tekst, '--aksent-fyll': TONER[tone].fyll, '--aksent-pa': TONER[tone].paaFyll, '--aksent-bunn': 'rgba(255,255,255,.08)' }) as CSSProperties

// ---------- Innhold

function Innhold({ onNullstill }: { onNullstill: () => void }) {
  const { t } = useHefte()
  const forste = sider.find((s) => s.kind === 'innhold' && oppgaverPaaSiden(s).length && !sideStatus(s, t).ferdig)
  const begynt = sider.some((s) => oppgaverPaaSiden(s).some((o) => harSvar(o, t)))
  const f = fremdrift(sider, t)
  return (
    <VerktoySide tittel={TITTEL} verktoy={<a href="#mattehefte/laerer" style={knappLenke}>For læreren</a>}>
      <BingoKort />
      <section style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
        <div aria-hidden style={{ width: 'min(100%, 300px)', aspectRatio: '7 / 4', borderRadius: 20, background: TONER.petrol.fyll, display: 'grid', placeItems: 'center', color: '#fff', font: '700 2.6rem/1 var(--font-display)', letterSpacing: '.02em', border: `4px solid ${TONER.sennep.fyll}` }}>
          + − · : =
        </div>
        <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, font: '700 clamp(1.6rem, 4vw, 2.3rem)/1.1 var(--font-display)' }}>{meta.undertittel}</h2>
          <p style={{ margin: 0, color: 'var(--color-dempet)', maxWidth: '56ch' }}>
            Matematikk for 7. trinn, laget etter LK20. Det er det samme heftet som på papir, med samme sidetall og oppgavenummer. Gjør oppgavene rett på skjermen. Svarene lagres bare på denne enheten.
          </p>
          <Fremdrift {...f} />
          {forste && (
            <div>
              <a href={lenke(forste)} style={{ ...primar, minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>
                {begynt ? `Fortsett: side ${forste.nr}, ${forste.title}` : 'Start heftet'}
              </a>
            </div>
          )}
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 330px), 1fr))', gap: 16, alignItems: 'start' }}>
        {seksjoner
          .filter((sek) => sek.id !== 'fasit')
          .map((sek) => {
            const liste = sider.filter((s) => s.sec === sek.id && s.kind !== 'bingo')
            if (!liste.length) return null
            const tone = TONER[sek.tone]
            const telles = liste.filter((s) => oppgaverPaaSiden(s).length)
            const ferdige = telles.filter((s) => sideStatus(s, t).ferdig).length
            return (
              <section key={sek.id} aria-labelledby={`sek-${sek.id}`} style={{ background: KORT_BAKGRUNN, border: '1px solid var(--color-glass-kant)', borderTop: `5px solid ${tone.fyll}`, borderRadius: 20, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <header style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <span aria-hidden style={{ minWidth: 40, height: 40, borderRadius: 20, background: tone.fyll, color: tone.paaFyll, display: 'grid', placeItems: 'center', font: '700 1.1rem/1 var(--font-display)', padding: '0 6px' }}>
                    {sek.nr}
                  </span>
                  <h2 id={`sek-${sek.id}`} style={{ margin: 0, font: '700 1.2rem/1.2 var(--font-display)', color: tone.tekst, flex: 1 }}>
                    {sek.navn}
                  </h2>
                  {telles.length > 0 && <span style={{ fontSize: '.85rem', color: ferdige === telles.length ? OK : 'var(--color-svak)' }}>{ferdige}/{telles.length}</span>}
                </header>
                <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column' }}>
                  {liste.map((s) => {
                    const st = sideStatus(s, t)
                    const oppg = oppgaverPaaSiden(s)
                    const paabegynt = !st.ferdig && oppg.some((o) => harSvar(o, t))
                    return (
                      <li key={s.id}>
                        <a href={lenke(s)} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, padding: '4px 6px', borderRadius: 10, color: 'inherit', textDecoration: 'none' }}>
                          <Statusprikk ferdig={st.ferdig} paabegynt={paabegynt} info={!oppg.length} />
                          <span style={{ minWidth: 26, color: 'var(--color-dempet)', fontVariantNumeric: 'tabular-nums' }}>{s.nr}</span>
                          <span style={{ flex: 1 }}>{s.title}</span>
                          {oppg.length > 0 && !st.ferdig && st.ferdige > 0 && <span style={{ fontSize: '.8rem', color: 'var(--color-svak)' }}>{st.ferdige}/{st.antall}</span>}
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
  const side = sider.find((s) => s.kind === 'bingo')!
  const ruter = bingoRuter(side)
  const b = bingoStatusMatte(ruter, t.svar['bingo'])
  const tone = TONER.sennep
  return (
    <section aria-labelledby="sek-bingo" style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center', padding: 20, borderRadius: 24, border: `2px solid ${tone.fyll}`, background: KORT_BAKGRUNN }}>
      <div aria-hidden style={{ fontSize: '3rem', lineHeight: 1 }}>🎯</div>
      <div style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <h2 id="sek-bingo" style={{ margin: 0, font: '700 clamp(1.4rem, 3.5vw, 1.9rem)/1.1 var(--font-display)', color: tone.tekst }}>
          Aktivitetsbingo
        </h2>
        <span style={{ color: 'var(--color-dempet)' }}>Hverdagsmatte du kan gjøre hjemme, på butikken og ute. Få en hel rad, kolonne eller diagonal.</span>
        <span style={{ fontSize: '.95rem' }}>
          <strong>{b.kryss}</strong> av {b.totalt} ruter krysset av
          {b.bingoer > 0 && <strong style={{ color: OK }}> · {b.kryss === b.totalt ? 'SUPER BINGO! 🎉' : `${b.bingoer} BINGO${b.bingoer > 1 ? 'er' : ''}! 🎉`}</strong>}
        </span>
      </div>
      <a href={lenke(side)} style={{ ...primar, minHeight: 48, display: 'inline-flex', alignItems: 'center', fontSize: '1.05rem' }}>
        {b.kryss > 1 ? 'Fortsett bingoen' : 'Åpne bingoen'}
      </a>
    </section>
  )
}

// ---------- Spesialsider

const kort: CSSProperties = { background: KORT_BAKGRUNN, border: '1px solid var(--color-glass-kant)', borderRadius: 20, padding: 'clamp(14px, 3vw, 22px)', display: 'flex', flexDirection: 'column', gap: 12 }

function Bingobrett({ side }: { side: Side }) {
  const h = useHefte()
  const ruter = bingoRuter(side)
  const b = bingoStatusMatte(ruter, h.t.svar['bingo'])
  const kryss = ruter.map((r, i) => r === 'FREE' || (Array.isArray(h.t.svar['bingo']) && (h.t.svar['bingo'] as unknown[])[i] === true))
  const maal = [...(side.bingo ?? []).slice(0, 12), { t: 'FREE', mal: '' }, ...(side.bingo ?? []).slice(12)]
  const tone = TONER.sennep
  return (
    <section style={kort}>
      <p style={{ margin: 0 }}>
        <Html h={side.intro ?? ''} />
      </p>
      <div role="group" aria-label="Aktivitetsbingo" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 'clamp(4px, 1vw, 8px)' }}>
        {ruter.map((r, i) => {
          const fri = r === 'FREE'
          return (
            <button
              key={i}
              type="button"
              aria-pressed={kryss[i]}
              disabled={fri}
              onClick={() => h.sett('bingo', kryss.map((x, k) => (k === i ? !x : x && ruter[k] !== 'FREE')))}
              style={{
                all: 'unset',
                boxSizing: 'border-box',
                cursor: fri ? 'default' : 'pointer',
                minHeight: 'clamp(64px, 14vw, 112px)',
                padding: 'clamp(3px, 1vw, 8px)',
                borderRadius: 12,
                border: `2px solid ${kryss[i] ? tone.fyll : 'var(--color-glass-kant)'}`,
                background: kryss[i] ? tone.fyll : 'rgba(255,255,255,.04)',
                color: kryss[i] ? tone.paaFyll : 'var(--color-tekst)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                fontSize: 'clamp(.62rem, 1.9vw, .95rem)',
                lineHeight: 1.25,
                position: 'relative',
              }}
            >
              <span>{fri ? '★ GRATIS' : r}</span>
              {!fri && <span style={{ alignSelf: 'flex-end', fontSize: '.8em', fontWeight: 700 }} aria-label={`Kompetansemål ${maal[i].mal}`}>{String(maal[i].mal)}</span>}
              {kryss[i] && !fri && <span aria-hidden style={{ position: 'absolute', top: 2, right: 6, fontWeight: 800 }}>✓</span>}
            </button>
          )
        })}
      </div>
      <p role="status" style={{ margin: 0 }}>
        <strong>{b.kryss}</strong> av {b.totalt} krysset av{b.bingoer > 0 && <strong style={{ color: OK }}> · {b.bingoer} BINGO{b.bingoer > 1 ? 'er' : ''}! 🎉</strong>}
      </p>
    </section>
  )
}

function SpesialInnhold({ side }: { side: Side }) {
  const tone = TONER[seksjonMap[side.sec].tone]
  switch (side.kind) {
    case 'forside':
      return (
        <section style={{ ...kort, alignItems: 'flex-start', borderTop: `6px solid ${TONER.sennep.fyll}` }}>
          <h3 style={{ margin: 0, font: '700 clamp(2rem, 6vw, 3.2rem)/1.05 var(--font-display)', color: TONER.sennep.tekst }}>{meta.undertittel}</h3>
          <p style={{ margin: 0, fontSize: '1.3rem' }}>{meta.tittel}</p>
          <p style={{ margin: 0, color: 'var(--color-dempet)' }}>{meta.trinn}. {meta.laereplan}.</p>
        </section>
      )
    case 'bingo':
      return <Bingobrett side={side} />
    case 'laerer':
      return (
        <section style={kort}>
          <Html as="p" h={side.intro ?? ''} style={{ margin: 0, maxWidth: '72ch' }} />
          <ul style={{ margin: 0, paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 6, maxWidth: '72ch' }}>
            {side.tips?.map((t, i) => (
              <li key={i}><Html h={t} /></li>
            ))}
          </ul>
          <div><a href="#mattehefte/laerer" style={{ ...primar, minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>Åpne lærervisningen (mål, fasit, nullstill)</a></div>
        </section>
      )
    case 'bruk': {
      const celle: CSSProperties = { borderBottom: '1px solid var(--color-glass-kant)', padding: '8px 10px', textAlign: 'left', verticalAlign: 'top' }
      return (
        <section style={kort}>
          <p style={{ margin: 0, maxWidth: '72ch' }}>{side.nivaatekst}</p>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {side.nivaa?.map(([navn, om], i) => (
              <li key={navn}>
                <span aria-label={`Nivå ${i + 1}`} style={{ color: tone.tekst, letterSpacing: 2 }}>{'★'.repeat(i + 1)}{'☆'.repeat(2 - i)}</span> <strong>{navn}</strong>: {om}
              </li>
            ))}
          </ul>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 480 }}>
              <thead><tr><th style={celle}>Oppgaveord</th><th style={celle}>Det betyr</th><th style={celle}>Eksempel</th></tr></thead>
              <tbody>
                {side.oppgaveord?.map(([a, b, c]) => (
                  <tr key={a}><td style={{ ...celle, fontWeight: 700 }}>{a}</td><td style={celle}>{b}</td><td style={celle}>{c}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 style={{ margin: 0, font: '700 1.1rem/1.2 var(--font-display)' }}>Tegn du møter</h3>
          <ul style={{ margin: 0, paddingLeft: 22, columns: 2, columnGap: 28 }}>
            {side.tegn?.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </section>
      )
    }
    default:
      return null
  }
}

// ---------- En side

function SideVisning({ side }: { side: Side }) {
  const { t } = useHefte()
  const i = side.nr - 1
  const forrige = sider[i - 1]
  const neste = sider[i + 1]
  const sek = seksjonMap[side.sec]
  const tone = TONER[sek.tone]
  const st = sideStatus(side, t)
  const nav = (s: Side) => ({ href: lenke(s), tittel: `side ${s.nr}, ${s.title}` })
  const mal = side.goals.map((g) => meta.maal.find((m) => m.id === g)!)
  return (
    <VerktoySide tittel={TITTEL} verktoy={<a href="#mattehefte" style={knappLenke}>Innhold</a>}>
      <div style={{ ...toneVars(sek.tone), display: 'flex', flexDirection: 'column', gap: 20 }}>
        <header style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', fontSize: '.92rem' }}>
            <span style={{ background: tone.fyll, color: tone.paaFyll, borderRadius: 99, padding: '2px 12px', fontWeight: 700 }}>Side {side.nr}</span>
            <span style={{ color: 'var(--color-tekst)', fontWeight: 600 }}>{sek.nr} {sek.navn}</span>
            {st.antall > 0 && <span style={{ color: st.ferdig ? OK : 'var(--color-dempet)' }}>· {st.ferdig ? 'Ferdig ✓' : `${st.ferdige} av ${st.antall} oppgaver ferdige`}</span>}
          </div>
          <h2 style={{ margin: 0, font: '700 clamp(1.7rem, 4.5vw, 2.4rem)/1.1 var(--font-display)' }}>{side.title}</h2>
          {mal.length > 0 && (
            <p style={{ margin: 0, color: 'var(--color-dempet)', maxWidth: '75ch', fontSize: '.95rem' }}>
              <strong>Kompetansemål:</strong> {mal.map((m) => `${m.id}. ${m.kort}`).join(' · ')}
            </p>
          )}
          {side.kjerne && <p style={{ margin: 0, color: 'var(--color-dempet)', fontSize: '.9rem' }}>Kjerneelement: {side.kjerne}</p>}
          {t.visFasit && <p role="note" style={{ margin: 0, color: 'var(--color-fasit)', fontSize: '.9rem' }}>Fasit vises på alle oppgaver (lærervalg). Slå av under «For læreren».</p>}
        </header>

        <SpesialInnhold side={side} />
        {side.tasks.map((o) => (
          <OppgaveKort key={o.id} o={o} tone={sek.tone} />
        ))}

        <nav aria-label="Bla i heftet" style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap', borderTop: '1px solid var(--color-glass-kant)', paddingTop: 16 }}>
          {forrige ? <a href={lenke(forrige)} style={knappLenke} rel="prev">← Forrige<span style={{ fontWeight: 400, color: 'var(--color-dempet)' }}>: {forrige.title}</span></a> : <span />}
          {neste ? <a href={lenke(neste)} style={{ ...knappLenke, ...primar }} rel="next">Neste: {neste.title} →</a> : <a href="#mattehefte" style={{ ...knappLenke, ...primar }}>Tilbake til innholdet</a>}
        </nav>
      </div>
      <HjorneNav forrige={forrige && nav(forrige)} neste={neste && nav(neste)} tilInnhold="#mattehefte" />
    </VerktoySide>
  )
}

// ---------- Lærervisning

function Laerer({ onNullstill, onVisFasit }: { onNullstill: () => void; onVisFasit: (v: boolean) => void }) {
  const { t } = useHefte()
  const celle: CSSProperties = { borderBottom: '1px solid var(--color-glass-kant)', padding: '8px 10px', textAlign: 'left', verticalAlign: 'top' }
  const liste = maalSider()
  return (
    <VerktoySide tittel="For læreren" verktoy={<a href="#mattehefte" style={knappLenke}>Innhold</a>}>
      <section style={{ ...kort, maxWidth: 820 }}>
        <p style={{ margin: 0 }}>
          Dette er den digitale utgaven av <em>{meta.tittel}</em> («{meta.undertittel}»). Sidetall og oppgavenummer er de samme som i papirheftet, så elever med papir og skjerm kan følge med på samme side. Lukkede oppgaver (tall, avkrysning, sant/usant, labyrinter, tegning, fargelegging, brett) rettes med «Sjekk svar». Fasiten vises bare når eleven ber om den. Åpne oppgaver krysses av som «Gjort».
        </p>
        <p style={{ margin: 0, color: 'var(--color-dempet)' }}>Svarene lagres bare i nettleseren på enheten eleven bruker, uten navn og uten nettverk. Delte maskiner bør nullstilles mellom elever.</p>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, cursor: 'pointer', fontWeight: 600 }}>
          <input type="checkbox" checked={!!t.visFasit} onChange={(e) => onVisFasit(e.target.checked)} style={{ width: 22, height: 22, accentColor: 'var(--color-ok)' }} />
          Vis fasit på alle oppgaver (f.eks. ved gjennomgang på tavla)
        </label>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Nullstill onNullstill={onNullstill} />
        </div>
      </section>

      <section style={{ ...kort }}>
        <h2 style={{ margin: 0, font: '700 1.25rem/1.2 var(--font-display)' }}>Kompetansemål (LK20 matematikk, etter 7. trinn)</h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 560 }}>
            <thead>
              <tr><th style={celle}>Mål</th><th style={celle}>Kompetansemål</th><th style={celle}>Sider</th></tr>
            </thead>
            <tbody>
              {liste.map(({ maal: m, sider: ss }) => (
                <tr key={m.id}>
                  <td style={{ ...celle, fontWeight: 700 }}>{m.id}</td>
                  <td style={celle}>{m.tekst}</td>
                  <td style={celle}>
                    {m.dekning === 'ingen' && <em style={{ color: 'var(--color-dempet)' }}>Ikke dekket i denne utgaven</em>}
                    {m.dekning === 'delvis' && <div style={{ color: 'var(--color-dempet)', fontSize: '.88rem' }}>Delvis dekket: bare hele tall.</div>}
                    {ss.map((s, k) => (
                      <span key={s.id}>
                        {k > 0 && ', '}
                        <a href={lenke(s)} title={s.title} style={{ color: 'var(--color-fokus)', display: 'inline-block', minWidth: 24, padding: '8px 2px' }}>{s.nr}</a>
                      </span>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="fasit" style={{ ...kort }}>
        <h2 style={{ margin: 0, font: '700 1.25rem/1.2 var(--font-display)' }}>Fasit (side for side)</h2>
        <p style={{ margin: 0, color: 'var(--color-dempet)' }}>Samme svar som fasitsidene (side 50–60) bakerst i papirheftet. Fasiten er regnet ut av kode. Åpne oppgaver har eksempelsvar. Labyrinter, tall-til-tall, speiling, rutenett-tegning, fargelegg og finn-feil vises som tegning. Sudoku og de andre brettene står som tekst her, og vises ferdig utfylt med «Vis fasit» på selve oppgaven.</p>
        {sider.filter((s) => oppgaverPaaSiden(s).length).map((s) => (
          <details key={s.id}>
            <summary style={{ minHeight: 44, display: 'flex', alignItems: 'center', cursor: 'pointer', fontWeight: 600 }}>Side {s.nr} · {s.title}</summary>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '4px 0 10px 12px', color: 'var(--color-fasit)' }}>
              {oppgaverPaaSiden(s).map((o) => (
                <div key={o.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div>
                    <strong>Oppg. {o.nr}</strong> <Html h={fasitHtml(o) || '<i>Se oppgaven (Vis fasit).</i>'} />
                  </div>
                  <FasitFigur o={o} />
                </div>
              ))}
            </div>
          </details>
        ))}
      </section>

      <section style={{ ...kort, maxWidth: 820 }}>
        <h2 style={{ margin: 0, font: '700 1.25rem/1.2 var(--font-display)' }}>Slik er heftet tilpasset skjerm</h2>
        <ul style={{ margin: 0, paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 4, color: 'var(--color-dempet)' }}>
          <li>Skrive svar → svarfelt som godtar komma eller punktum, mellomrom i store tall og brøk som 3/4. Regning med oppstilling, gangetabell og tekstoppgaver rettes som tall.</li>
          <li>Trekke streker mellom ting → trykk på bokstaven. Sortere → trykk på tallene i rekkefølge. Tallinje → trykk på linja, bruk piltastene eller ◀ ▶.</li>
          <li>Labyrinter (rute og matte) → dra med musa, eller trykk på ruta du vil til (også langt unna på rett linje). Piltastene flytter. «Sjekk svar» sier om veien er riktig. Sirkellabyrinten gjøres på papir, med «Vis fasit».</li>
          <li>Tall til tall → trykk prikkene i rekkefølge, så tegnes streken og den ferdige figuren vises. Feil prikk gir en mild beskjed. «Forstørr» gjør prikkene lettere å treffe.</li>
          <li>Speiling og tegning etter rutenett → trykk på ett punkt og så på neste for å trekke en strek. Trykk på samme to punkter igjen for å fjerne streken. «Sjekk svar» farger riktige streker grønne og feil røde.</li>
          <li>Fargelegg etter svar → velg farge i fargekoden og trykk på ruta. «Sjekk svar» merker feil ruter, og det ferdige bildet vises når alt er riktig.</li>
          <li>Finn de fem feilene → trykk på forskjellene i bilde B. Tell former → skriv antallet. Hvilket tall passer ikke → trykk på tallet.</li>
          <li>Sudoku (også bokstav og diagonal), KenKen, Killer, Futoshiki og skyskraper → trykk på en rute og skriv tallet eller bokstaven (tastatur eller paletten). Nonogram → velg «Fyll» eller «Kryss» og trykk på rutene. Logikkgitter → velg ✗ eller ✓ og trykk i gitteret.</li>
          <li>Fyrstikkgåter → skriv det riktige regnestykket (én fyrstikk flyttet; du trenger ikke flytte noe på skjermen). Kodeknekker → skriv koden som tall.</li>
          <li>«Lytt til oppgaven» leser tekstoppgaver høyt med talesyntesen i nettleseren (norsk stemme hvis den finnes).</li>
          <li>Oppgaver som bare kan gjøres på papir er merket «Gjør på papir».</li>
        </ul>
      </section>
    </VerktoySide>
  )
}
