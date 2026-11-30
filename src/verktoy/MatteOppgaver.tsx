// Én komponent per oppgavetype i matteheftet, pluss rammen rundt hver oppgave (tittel, nivå, Sjekk svar, Vis fasit, Gjort, Lytt).
import { useState, type CSSProperties, type ReactNode } from 'react'
import { somTallliste, somTekst, somTekstliste, somValgliste, type Svarverdi } from '../features/aktivitetshefte/tilstand'
import { TONER } from '../features/mattehefte/farger'
import { kodeLinjer } from '../features/mattehefte/kode'
import { brokerIHtml, vis as visE } from '../features/mattehefte/notasjon'
import { antallFelter, BOKSTAVER, erLukket, fasitHtml, lagLinjesvar, rett, type Oppgave } from '../features/mattehefte/retting'
import { erBrett, lagBrett, type BrettOppgave } from '../features/mattehefte/rutenett'
import { oppgaveStatus } from '../features/mattehefte/status'
import { harLangTekst, lytteTekst } from '../features/mattehefte/tale'
import { hintTekst, rettTall } from '../features/mattehefte/tall'
import type { Oppg, Tone } from '../features/mattehefte/typer'
import { FasitTekst, IGJEN, inndata, Merke, OK, rettStil, Stjerner, trykk, useHefte } from './HefteGrunn'
import { Figuren, FargeRutenett, Html, Skaalvekt, Soyler, Stegknapper, Tallinje, Uttrykk } from './MatteFigurer'
import TallBrett from './MatteBrett'
import LyttKnapp from './MatteLytt'
import { Fyrstikker, Kodeknekker, LogikkTabell, LogikkTekst, Vektgate } from './MatteGaater'

type Gruppe<T extends Oppg['type']> = Extract<Oppg, { type: T }>

interface P<T = Oppgave> {
  o: T
  sv: Svarverdi | undefined
  sett: (v: Svarverdi) => void
  /** Retting per delsvar (tom liste hvis oppgaven er åpen). */
  r: boolean[]
  vis: boolean
  fasit: boolean
}

const rad: CSSProperties = { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }
const kol: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 14 }
const bokstav: CSSProperties = { fontWeight: 700, color: 'var(--color-dempet)', minWidth: 22 }

/** Et svarfelt (tekst, tall, brøk, uttrykk) med riktig/prøv igjen-merke. */
function Felt({ verdi, onChange, etikett, riktig, vis, bredde = 120, plass, hint }: { verdi: string; onChange: (v: string) => void; etikett: string; riktig?: boolean; vis: boolean; bredde?: number | string; plass?: string; hint?: string }) {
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

const FasitSvar = ({ a }: { a: string }) => (
  <FasitTekst>
    <Html h={brokerIHtml(a)} />
  </FasitTekst>
)

function tallHint(svar: string, fasit: string, strengForm = false) {
  const r = rettTall(svar, fasit, { strengForm })
  return r.hint ? hintTekst[r.hint] : undefined
}

// ---------- Rammen

export function OppgaveKort({ o, tone }: { o: Oppg; tone: Tone }) {
  return o.type === 'info' ? <InfoBoks o={o} /> : <Kort o={o} tone={tone} />
}

function Kort({ o, tone: toneNavn }: { o: Oppgave; tone: Tone }) {
  const h = useHefte()
  const lukket = erLukket(o)
  const [visFasitLokalt, setVisFasit] = useState(false)
  const sjekket = !!h.t.sjekket[o.id]
  const fasit = visFasitLokalt || !!h.t.visFasit
  const status = oppgaveStatus(o, h.t)
  const sv = h.t.svar[o.id]
  const r = lukket ? rett(o, sv) : []
  const fasitTekst = fasitHtml(o)
  const harFasit = fasitTekst !== '' && fasitTekst !== 'Åpen oppgave.' || erBrett(o)
  const props: P = { o, sv, sett: (v) => h.sett(o.id, v), r, vis: sjekket, fasit }
  const titId = `t-${o.id}`
  const tone = TONER[toneNavn]
  const lytt = harLangTekst(o) ? lytteTekst(o) : ''
  const kjent = ['calc', 'word', 'tf', 'mc', 'match', 'table', 'equation', 'eqword', 'ineq', 'ineqword', 'stat', 'numline_read', 'numline_mark', 'compare', 'order', 'parens', 'target', 'open', 'program', 'riddle', 'matchsticks', 'code', 'weights'].includes(o.type) || erBrett(o)

  return (
    <section
      aria-labelledby={titId}
      style={{ background: 'var(--kort)', border: '1px solid var(--color-glass-kant)', borderRadius: 20, padding: 'clamp(14px, 3vw, 22px)', display: 'flex', flexDirection: 'column', gap: 14 }}
    >
      <header style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <span aria-hidden style={{ minWidth: 34, height: 34, padding: '0 8px', borderRadius: 17, background: tone.fyll, color: tone.paaFyll, display: 'grid', placeItems: 'center', font: '700 1rem/1 var(--font-display)', flex: 'none' }}>
          {o.nr}
        </span>
        <h3 id={titId} style={{ margin: 0, font: '700 1.2rem/1.25 var(--font-display)', flex: '1 1 auto' }}>
          <span className="sr-only">Oppgave {o.nr}: </span>
          {o.title}
        </h3>
        {o.level && <Stjerner nivaa={o.level} farge={tone.tekst} />}
        {status.ferdig && (
          <span style={{ color: OK, fontWeight: 700, fontSize: '.9rem' }} aria-label="Oppgaven er ferdig">
            ✓ Ferdig
          </span>
        )}
      </header>
      {o.instr && <Html as="p" h={o.instr} style={{ margin: 0, fontSize: '1.05rem', maxWidth: '72ch' }} />}
      {o.figure && <Figuren fig={o.figure} />}
      <div>
        <OppgaveInnhold {...props} />
        {!kjent && (
          <p style={{ margin: 0, color: 'var(--color-dempet)' }}>
            <strong>Gjør på papir.</strong> Denne oppgaven finnes i papirheftet.
          </p>
        )}
      </div>
      {o.hint && <Html as="p" h={`Tips: ${o.hint}`} style={{ margin: 0, color: 'var(--color-dempet)', fontSize: '.95rem' }} />}
      {fasit && fasitTekst && !erBrett(o) && (
        <div style={{ color: 'var(--color-fasit)', fontSize: '.95rem', lineHeight: 1.7 }}>
          <strong>Fasit: </strong>
          <Html h={fasitTekst} />
        </div>
      )}

      <footer style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', borderTop: '1px solid var(--color-glass-kant)', paddingTop: 12 }}>
        {lukket && (
          <button style={trykk} onClick={() => h.flagg('sjekket', o.id, !sjekket)} aria-pressed={sjekket}>
            {sjekket ? 'Skjul retting' : 'Sjekk svar'}
          </button>
        )}
        {harFasit && (
          <button style={trykk} onClick={() => setVisFasit(!visFasitLokalt)} aria-pressed={fasit} disabled={!!h.t.visFasit}>
            {fasit ? (h.t.visFasit ? 'Fasit vises (lærervalg)' : 'Skjul fasit') : o.type === 'open' ? 'Vis eksempel' : 'Vis fasit'}
          </button>
        )}
        {!lukket && (
          <label style={{ ...trykk, cursor: 'pointer' }}>
            <input type="checkbox" checked={!!h.t.gjort[o.id]} onChange={(e) => h.flagg('gjort', o.id, e.target.checked)} style={{ width: 22, height: 22, accentColor: 'var(--color-ok)' }} />
            Gjort
          </label>
        )}
        {lytt && <LyttKnapp tekst={lytt} />}
        {sjekket && lukket && status.totalt > 0 && (
          <span role="status" style={{ fontWeight: 600, color: status.riktige === status.totalt ? OK : IGJEN }}>
            {status.riktige === status.totalt ? 'Alt riktig – bra jobba!' : status.riktige === 0 ? 'Prøv igjen – du klarer det!' : `${status.riktige} av ${status.totalt} riktige. Prøv igjen på de gule.`}
          </span>
        )}
      </footer>
    </section>
  )
}

function InfoBoks({ o }: { o: Gruppe<'info'> }) {
  return (
    <div style={{ borderLeft: '4px solid var(--aksent)', background: 'var(--kort)', borderRadius: '0 14px 14px 0', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
      <strong style={{ font: '700 1.05rem/1.3 var(--font-display)', color: 'var(--aksent-tekst)' }}>{o.title}</strong>
      <Html as="p" h={o.html} style={{ margin: 0, maxWidth: '75ch' }} />
    </div>
  )
}

function OppgaveInnhold(p: P) {
  const o = p.o
  switch (o.type) {
    case 'calc':
    case 'word':
      return <Regn {...p} o={o} />
    case 'tf':
      return <SantUsant {...p} o={o} />
    case 'mc':
      return <Flervalg {...p} o={o} />
    case 'match':
      return <Koble {...p} o={o} />
    case 'table':
      return <Tabell {...p} o={o} />
    case 'equation':
      return <Ligning {...p} o={o} />
    case 'eqword':
      return <Ligningstekst {...p} o={o} />
    case 'ineq':
      return <Ulikhet {...p} o={o} />
    case 'ineqword':
      return <Ulikhetstekst {...p} o={o} />
    case 'stat':
      return <Sentralmaal {...p} o={o} />
    case 'numline_read':
      return <LesTallinje {...p} o={o} />
    case 'numline_mark':
      return <MerkTallinje {...p} o={o} />
    case 'compare':
      return <Sammenlign {...p} o={o} />
    case 'order':
      return <Sorter {...p} o={o} />
    case 'parens':
      return <Parenteser {...p} o={o} />
    case 'target':
      return <NaaMaalet {...p} o={o} />
    case 'program':
      return <Program {...p} o={o} />
    case 'riddle':
      return <Gaate {...p} o={o} />
    case 'matchsticks':
      return <Fyrstikker {...p} o={o} />
    case 'code':
      return <Kodeknekker {...p} o={o} />
    case 'weights':
      return <Vektgate {...p} o={o} />
    case 'open':
      return <Apen {...p} o={o} />
    default:
      return erBrett(o) ? <BrettOppgaveVisning {...p} o={o} /> : null
  }
}

// ---------- Regn ut / tekstoppgaver

function Regn({ o, sv, sett, r, vis, fasit }: P<Gruppe<'calc' | 'word'>>) {
  const h = useHefte()
  const s = somTekstliste(sv, o.items.length)
  const calc = o.type === 'calc'
  const utr = somTekstliste(h.t.svar[`${o.id}.u`], o.items.length)
  return (
    <div style={calc ? { display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${o.cols === 1 ? 420 : 250}px), 1fr))`, gap: '14px 28px' } : kol}>
      {o.items.map((it, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ ...rad, alignItems: calc ? 'center' : 'flex-start', flexWrap: calc ? 'wrap' : 'nowrap' }}>
            <span style={bokstav}>{BOKSTAVER[i]})</span>
            {calc ? (
              <>
                {it.q ? <Html h={it.q} /> : <Uttrykk e={it.e} />}
                <span>=</span>
              </>
            ) : (
              <Html h={it.q ?? ''} style={{ maxWidth: '68ch' }} />
            )}
            {calc && <Felt verdi={s[i]} onChange={(v) => sett(s.map((x, k) => (k === i ? v : x)))} etikett={`Svar ${BOKSTAVER[i]}`} riktig={r[i]} vis={vis} bredde={130} hint={tallHint(s[i], it.a)} />}
            {calc && it.unit && <span style={{ color: 'var(--color-dempet)' }}>{it.unit}</span>}
          </div>
          {!calc && (
            <div style={{ ...rad, marginLeft: 32 }}>
              <input
                value={utr[i]}
                onChange={(e) => h.sett(`${o.id}.u`, utr.map((x, k) => (k === i ? e.target.value : x)))}
                aria-label={`Utregning ${BOKSTAVER[i]} (valgfritt)`}
                placeholder="Utregning"
                autoComplete="off"
                style={{ ...inndata, flex: '1 1 220px', minWidth: 0 }}
              />
              <strong>Svar:</strong>
              <Felt verdi={s[i]} onChange={(v) => sett(s.map((x, k) => (k === i ? v : x)))} etikett={`Svar ${BOKSTAVER[i]}`} riktig={r[i]} vis={vis} bredde={150} hint={tallHint(s[i], it.a)} />
              {it.unit && <span style={{ color: 'var(--color-dempet)' }}>{it.unit}</span>}
            </div>
          )}
          {fasit && <span style={{ marginLeft: 32 }}><FasitSvar a={it.a} /></span>}
        </div>
      ))}
    </div>
  )
}

function Gaate({ o, sv, sett, r, vis }: P<Gruppe<'riddle'>>) {
  const s = somTekstliste(sv, o.items.length)
  return (
    <div style={kol}>
      {o.items.map((it, i) => (
        <div key={i} style={rad}>
          <span style={bokstav}>{BOKSTAVER[i]})</span>
          <Html h={it.q} style={{ flex: '1 1 280px' }} />
          <span>Jeg er:</span>
          <Felt verdi={s[i]} onChange={(v) => sett(s.map((x, k) => (k === i ? v : x)))} etikett={`Tallet i gåte ${BOKSTAVER[i]}`} riktig={r[i]} vis={vis} bredde={110} />
        </div>
      ))}
    </div>
  )
}

function Ligning({ o, sv, sett, r, vis }: P<Gruppe<'equation'>>) {
  const s = somTekstliste(sv, o.items.length)
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: 18 }}>
      {o.items.map((it, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {o.balance && <Skaalvekt lhs={it.lhs} rhs={it.rhs} />}
          <div style={rad}>
            <span style={bokstav}>{BOKSTAVER[i]})</span>
            <span style={{ fontSize: '1.15rem' }}>
              <Uttrykk e={it.lhs} ligning /> = <Uttrykk e={it.rhs} ligning />
            </span>
            <span style={{ marginLeft: 6 }}>x =</span>
            <Felt verdi={s[i]} onChange={(v) => sett(s.map((x, k) => (k === i ? v : x)))} etikett={`x i ligning ${BOKSTAVER[i]}`} riktig={r[i]} vis={vis} bredde={100} hint={tallHint(s[i], it.a)} />
          </div>
        </div>
      ))}
    </div>
  )
}

function Ligningstekst({ o, sv, sett, r, vis }: P<Gruppe<'eqword'>>) {
  const s = somTekstliste(sv, o.items.length * 2)
  const set = (i: number, v: string) => sett(s.map((x, k) => (k === i ? v : x)))
  return (
    <div style={kol}>
      {o.items.map((it, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ ...rad, alignItems: 'flex-start', flexWrap: 'nowrap' }}>
            <span style={bokstav}>{BOKSTAVER[i]})</span>
            <Html h={it.q} style={{ maxWidth: '68ch' }} />
          </div>
          <div style={{ ...rad, marginLeft: 32 }}>
            <strong>Ligning:</strong>
            <Felt verdi={s[2 * i]} onChange={(v) => set(2 * i, v)} etikett={`Ligning ${BOKSTAVER[i]}`} riktig={r[2 * i]} vis={vis} bredde={240} plass="f.eks. 3x + 2 = 14" hint="Skriv en ligning med x som passer til teksten." />
            <strong>Svar:</strong>
            <Felt verdi={s[2 * i + 1]} onChange={(v) => set(2 * i + 1, v)} etikett={`Svar ${BOKSTAVER[i]}`} riktig={r[2 * i + 1]} vis={vis} bredde={130} hint={tallHint(s[2 * i + 1], it.a)} />
            {it.unit && <span style={{ color: 'var(--color-dempet)' }}>{it.unit}</span>}
          </div>
        </div>
      ))}
    </div>
  )
}

function Sentralmaal({ o, sv, sett, r, vis }: P<Gruppe<'stat'>>) {
  const s = somTekstliste(sv, o.items.length * o.ask.length)
  return (
    <div style={kol}>
      {o.items.map((it, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={rad}>
            <span style={bokstav}>{BOKSTAVER[i]})</span>
            <span>
              {it.navn && <strong>{it.navn}: </strong>}
              {it.data.map((d) => String(d).replace('.', ',')).join(', ')}
            </span>
          </div>
          <div style={{ ...rad, marginLeft: 32, gap: 16 }}>
            {o.ask.map((k, j) => {
              const idx = i * o.ask.length + j
              return (
                <label key={k} style={{ ...rad, gap: 6 }}>
                  <span>{k.charAt(0).toUpperCase() + k.slice(1)}:</span>
                  <Felt verdi={s[idx]} onChange={(v) => sett(s.map((x, q) => (q === idx ? v : x)))} etikett={`${k} i ${it.navn ?? BOKSTAVER[i]}`} riktig={r[idx]} vis={vis} bredde={100} hint={tallHint(s[idx], it.a[k])} />
                </label>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

// ---------- Valg

function Chip({ valgt, onClick, children, status, label }: { valgt: boolean; onClick: () => void; children: ReactNode; status?: boolean; label?: string }) {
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

function SantUsant({ o, sv, sett, r, vis }: P<Gruppe<'tf'>>) {
  const s = somValgliste(sv, o.items.length)
  return (
    <div style={kol}>
      {o.items.map((it, i) => (
        <div key={i} style={rad}>
          <span style={bokstav}>{BOKSTAVER[i]})</span>
          <span style={{ flex: '1 1 260px' }}>{it.q ? <Html h={it.q} /> : <Uttrykk e={it.e} />}</span>
          {(['sant', 'usant'] as const).map((v) => (
            <Chip key={v} valgt={s[i] === v} onClick={() => sett(s.map((x, k) => (k === i ? v : x)))} status={vis && s[i] === v ? r[i] : undefined}>
              {v}
            </Chip>
          ))}
          <Merke riktig={r[i]} vis={vis} />
        </div>
      ))}
    </div>
  )
}

function Sammenlign({ o, sv, sett, r, vis }: P<Gruppe<'compare'>>) {
  const s = somValgliste(sv, o.items.length)
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 330px), 1fr))', gap: 14 }}>
      {o.items.map((it, i) => (
        <div key={i} style={rad}>
          <span style={bokstav}>{BOKSTAVER[i]})</span>
          <span style={{ fontSize: '1.1rem', minWidth: 44, textAlign: 'right' }}>
            <Uttrykk e={it.l} />
          </span>
          {(['<', '=', '>'] as const).map((v) => (
            <Chip key={v} valgt={s[i] === v} onClick={() => sett(s.map((x, k) => (k === i ? v : x)))} status={vis && s[i] === v ? r[i] : undefined} label={v === '<' ? 'mindre enn' : v === '>' ? 'større enn' : 'lik'}>
              {v}
            </Chip>
          ))}
          <span style={{ fontSize: '1.1rem', minWidth: 44 }}>
            <Uttrykk e={it.r} />
          </span>
          <Merke riktig={r[i]} vis={vis} />
        </div>
      ))}
    </div>
  )
}

function Flervalg({ o, sv, sett, r, vis }: P<Gruppe<'mc'>>) {
  const s = somTallliste(sv, o.items.length)
  return (
    <div style={kol}>
      {o.items.map((it, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ ...rad, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
            <span style={bokstav}>{i + 1}</span>
            <Html h={it.q} />
            <Merke riktig={r[i]} vis={vis} />
          </div>
          <div style={{ ...rad, marginLeft: 32 }}>
            {it.opts.map((op, k) => (
              <Chip key={k} valgt={s[i] === k} onClick={() => sett(s.map((x, q) => (q === i ? k : x)))} status={vis && s[i] === k ? r[i] : undefined}>
                <span style={bokstav}>{BOKSTAVER[k]}</span>
                {op.t ? <Html h={op.t} /> : <Uttrykk e={op.e!} />}
              </Chip>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function Koble({ o, sv, sett, r, vis }: P<Gruppe<'match'>>) {
  const s = somValgliste(sv, o.pairs.length)
  const del = (x: { t?: string; e?: string }) => (x.t ? <Html h={x.t} /> : <Uttrykk e={x.e!} />)
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 24 }}>
      <div style={kol}>
        {o.pairs.map((p, i) => (
          <div key={i} style={rad}>
            <span style={bokstav}>{i + 1}</span>
            <span style={{ fontSize: '1.1rem', minWidth: 56 }}>{del(p.l)}</span>
            <span aria-hidden>→</span>
            {o.pairs.map((_, k) => (
              <Chip key={k} valgt={s[i] === BOKSTAVER[k]} onClick={() => sett(s.map((x, q) => (q === i ? (x === BOKSTAVER[k] ? null : BOKSTAVER[k]) : x)))} status={vis && s[i] === BOKSTAVER[k] ? r[i] : undefined} label={`Koble ${i + 1} til ${BOKSTAVER[k]}`}>
                {BOKSTAVER[k]}
              </Chip>
            ))}
            <Merke riktig={r[i]} vis={vis} />
          </div>
        ))}
      </div>
      <div style={kol} aria-label="Alternativer å koble til">
        {o.order.map((pi, pos) => (
          <div key={pos} style={{ ...rad, minHeight: 44 }}>
            <span style={{ ...bokstav, color: 'var(--color-tekst)' }}>{BOKSTAVER[pos]}</span>
            <span style={{ fontSize: '1.1rem' }}>{del(o.pairs[pi].r)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Sorter: trykk på tallene i riktig rekkefølge. */
function Sorter({ o, sv, sett, r, vis }: P<Gruppe<'order'>>) {
  const s = somTekstliste(sv, o.items.length)
  return (
    <div style={kol}>
      {o.items.map((it, i) => {
        const valgte = s[i] ? s[i].split(',').map(Number) : []
        const sett2 = (n: number[]) => sett(s.map((x, k) => (k === i ? n.join(',') : x)))
        return (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={rad}>
              <span style={bokstav}>{BOKSTAVER[i]})</span>
              <span>Trykk i rekkefølge, {o.dirn === 'asc' ? 'minst først' : 'størst først'}:</span>
              {it.es.map((e, k) => (
                <Chip key={k} valgt={valgte.includes(k)} onClick={() => sett2(valgte.includes(k) ? valgte.filter((x) => x !== k) : [...valgte, k])} label={`Velg ${e}`}>
                  <Uttrykk e={e} />
                </Chip>
              ))}
            </div>
            <div style={{ ...rad, marginLeft: 32 }} aria-live="polite">
              {it.es.map((_, pos) => (
                <span key={pos} style={{ ...rad, gap: 6 }}>
                  <span style={{ minWidth: 70, minHeight: 44, padding: '0 10px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 10, border: '1.5px dashed var(--color-glass-kant)', ...rettStil(r[i], vis) }}>
                    {valgte[pos] !== undefined && <Uttrykk e={it.es[valgte[pos]]} />}
                  </span>
                  {pos < it.es.length - 1 && <span>{o.dirn === 'asc' ? '<' : '>'}</span>}
                </span>
              ))}
              <button type="button" style={trykk} onClick={() => sett2([])}>
                Nullstill
              </button>
              <Merke riktig={r[i]} vis={vis} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ---------- Tabell

function Tabell({ o, sv, sett, r, vis, fasit }: P<Gruppe<'table'>>) {
  const lukket = erLukket(o)
  const celler = o.rows.flat()
  const redigerbare = celler.filter((c) => ('b' in c ? true : !lukket && 't' in c && c.t === ''))
  const s = somTekstliste(sv, redigerbare.length)
  let k = 0
  const celle: CSSProperties = { borderBottom: '1px solid var(--color-glass-kant)', padding: '6px 8px', textAlign: 'left', verticalAlign: 'middle' }
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '1rem' }}>
        <thead>
          <tr>
            {o.head.map((hh) => (
              <th key={hh} style={{ ...celle, color: 'var(--color-dempet)', fontWeight: 600 }}>
                {hh}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {o.rows.map((rd, ri) => (
            <tr key={ri}>
              {rd.map((c, ci) => {
                if ('b' in c || (!lukket && 't' in c && c.t === '')) {
                  const i = k++
                  const a = 'b' in c ? c.a : ''
                  return (
                    <td key={ci} style={celle}>
                      <Felt verdi={s[i]} onChange={(v) => sett(s.map((x, q) => (q === i ? v : x)))} etikett={`${o.head[ci]}, rad ${ri + 1}`} riktig={'b' in c ? r[i] : undefined} vis={vis} bredde={110} hint={'b' in c ? tallHint(s[i], a, true) : undefined} />
                      {fasit && 'b' in c && (
                        <div>
                          <FasitSvar a={c.a} />
                        </div>
                      )}
                    </td>
                  )
                }
                return (
                  <td key={ci} style={{ ...celle, fontWeight: ci === 0 ? 600 : 400 }}>
                    {'g' in c ? <Html h={brokerIHtml(c.g)} /> : <Html h={c.t} />}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ---------- Tallinje og ulikheter

function LesTallinje({ o, sv, sett, r, vis }: P<Gruppe<'numline_read'>>) {
  const s = somTekstliste(sv, o.items.length)
  return (
    <div style={kol}>
      <Tallinje lo={o.lo} hi={o.hi} step={o.step} punkter={o.items.map((it) => ({ verdi: Number(it.v), etikett: it.bokstav }))} etikett={`Tallinje fra ${o.lo} til ${o.hi} med punktene ${o.items.map((i) => i.bokstav).join(', ')}`} />
      <div style={{ ...rad, gap: 18 }}>
        {o.items.map((it, i) => (
          <label key={i} style={{ ...rad, gap: 6 }}>
            <strong>{it.bokstav} =</strong>
            <Felt verdi={s[i]} onChange={(v) => sett(s.map((x, k) => (k === i ? v : x)))} etikett={`Tallet ved ${it.bokstav}`} riktig={r[i]} vis={vis} bredde={90} />
          </label>
        ))}
      </div>
    </div>
  )
}

function MerkTallinje({ o, sv, sett, r, vis }: P<Gruppe<'numline_mark'>>) {
  const s = somTekstliste(sv, o.items.length)
  return (
    <div style={kol}>
      {o.items.map((it, i) => {
        const verdi = s[i] === '' ? null : Number(s[i])
        const velg = (v: number) => sett(s.map((x, k) => (k === i ? String(v) : x)))
        return (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={rad}>
              <span>
                Merk av <strong style={{ fontSize: '1.15rem' }}><Uttrykk e={it.e} /></strong> på tallinja
              </span>
              <Stegknapper verdi={verdi} lo={o.lo} hi={o.hi} onEndre={velg} navn={`Tallet ${it.a}`} />
              <Merke riktig={r[i]} vis={vis} />
            </div>
            <Tallinje lo={o.lo} hi={o.hi} step={o.step} valgt={verdi} onVelg={velg} etikett={`Tallinje for ${it.a}. Trykk på tallet eller bruk piltastene.`} status={vis ? r[i] : null} />
          </div>
        )
      })}
    </div>
  )
}

function parseLinje(s: string): { b: number; fylt: boolean; hoyre: boolean } | null {
  const m = /^(-?\d+)\|(fylt|apen)\|(hoyre|venstre)$/.exec(s)
  return m ? { b: Number(m[1]), fylt: m[2] === 'fylt', hoyre: m[3] === 'hoyre' } : null
}

function Ulikhet({ o, sv, sett, r, vis }: P<Gruppe<'ineq'>>) {
  const s = somTekstliste(sv, o.items.length)
  const lo = o.lo ?? -2
  const hi = o.hi ?? 12
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 400px), 1fr))', gap: 18 }}>
      {o.items.map((it, i) => {
        const set = (v: string) => sett(s.map((x, k) => (k === i ? v : x)))
        const uttrykk = (
          <span style={{ fontSize: '1.15rem' }}>
            <Uttrykk e={it.lhs} ligning /> <Html h={visE(it.op)} /> <Uttrykk e={it.rhs} ligning />
          </span>
        )
        if (o.mode === 'list')
          return (
            <div key={i} style={rad}>
              <span style={bokstav}>{BOKSTAVER[i]})</span>
              {uttrykk}
              <span style={{ color: 'var(--color-dempet)', fontSize: '.9rem' }}>(x = {it.dom[0]}–{it.dom[1]})</span>
              <Felt verdi={s[i]} onChange={set} etikett={`Tall som passer i ${BOKSTAVER[i]}`} riktig={r[i]} vis={vis} bredde={190} plass="f.eks. 5, 6, 7" hint="Skriv alle hele tall som passer, med komma mellom." />
            </div>
          )
        const l = parseLinje(s[i])
        const endre = (d: Partial<{ b: number; fylt: boolean; hoyre: boolean }>) => {
          const n = { b: l?.b ?? Math.round((lo + hi) / 2), fylt: l?.fylt ?? false, hoyre: l?.hoyre ?? true, ...d }
          set(lagLinjesvar(n.b, n.fylt, n.hoyre))
        }
        return (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={rad}>
              <span style={bokstav}>{BOKSTAVER[i]})</span>
              {uttrykk}
              <Merke riktig={r[i]} vis={vis} />
            </div>
            <Tallinje lo={lo} hi={hi} straale={l ? { fra: l.b, hoyre: l.hoyre, fylt: l.fylt } : null} valgt={l?.b ?? null} onVelg={(b) => endre({ b })} etikett={`Tallinje for ulikhet ${BOKSTAVER[i]}. Velg grensen.`} status={vis ? r[i] : null} />
            <div style={rad}>
              <Stegknapper verdi={l?.b ?? null} lo={lo} hi={hi} onEndre={(b) => endre({ b })} navn="Grensen" />
              <Chip valgt={l?.fylt === true} onClick={() => endre({ fylt: true })}>● Fylt sirkel</Chip>
              <Chip valgt={l?.fylt === false} onClick={() => endre({ fylt: false })}>○ Åpen sirkel</Chip>
              <Chip valgt={l?.hoyre === false} onClick={() => endre({ hoyre: false })}>← Venstre</Chip>
              <Chip valgt={l?.hoyre === true} onClick={() => endre({ hoyre: true })}>Høyre →</Chip>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Ulikhetstekst({ o, sv, sett, r, vis }: P<Gruppe<'ineqword'>>) {
  const s = somTekstliste(sv, o.items.length * 2)
  const set = (i: number, v: string) => sett(s.map((x, k) => (k === i ? v : x)))
  return (
    <div style={kol}>
      {o.items.map((it, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ ...rad, alignItems: 'flex-start', flexWrap: 'nowrap' }}>
            <span style={bokstav}>{BOKSTAVER[i]})</span>
            <Html h={it.q} style={{ maxWidth: '68ch' }} />
          </div>
          <div style={{ ...rad, marginLeft: 32 }}>
            <strong>Ulikhet:</strong>
            <Felt verdi={s[2 * i]} onChange={(v) => set(2 * i, v)} etikett={`Ulikhet ${BOKSTAVER[i]}`} riktig={r[2 * i]} vis={vis} bredde={220} plass="f.eks. 5x ≤ 40" hint="Skriv ulikheten med x (≤, ≥, < eller >)." />
            <strong>Svar:</strong>
            <Felt verdi={s[2 * i + 1]} onChange={(v) => set(2 * i + 1, v)} etikett={`Svar ${BOKSTAVER[i]}`} riktig={r[2 * i + 1]} vis={vis} bredde={110} />
          </div>
        </div>
      ))}
    </div>
  )
}

// ---------- Uttrykk

function Parenteser({ o, sv, sett, r, vis }: P<Gruppe<'parens'>>) {
  const s = somTekstliste(sv, o.items.length)
  return (
    <div style={kol}>
      {o.items.map((it, i) => (
        <div key={i} style={rad}>
          <span style={bokstav}>{BOKSTAVER[i]})</span>
          <span style={{ fontSize: '1.1rem' }}>
            <Uttrykk e={it.plain} /> = {it.target}
          </span>
          <Felt verdi={s[i]} onChange={(v) => sett(s.map((x, k) => (k === i ? v : x)))} etikett={`Uttrykk med parentes ${BOKSTAVER[i]}`} riktig={r[i]} vis={vis} bredde={220} plass="Skriv med ett par ( )" hint="Bruk nøyaktig ett par parenteser, og de samme tallene og tegnene." />
        </div>
      ))}
    </div>
  )
}

function NaaMaalet({ o, sv, sett, r, vis }: P<Gruppe<'target'>>) {
  const s = somTekstliste(sv, o.items.length)
  return (
    <div style={kol}>
      {o.items.map((it, i) => (
        <div key={i} style={rad}>
          <span style={bokstav}>{BOKSTAVER[i]})</span>
          {it.nums.map((n, k) => (
            <span key={k} style={{ width: 38, height: 38, borderRadius: 10, display: 'grid', placeItems: 'center', background: 'var(--aksent-fyll)', color: 'var(--aksent-pa)', fontWeight: 700 }}>
              {n}
            </span>
          ))}
          <span>→ {it.target}:</span>
          <Felt verdi={s[i]} onChange={(v) => sett(s.map((x, k) => (k === i ? v : x)))} etikett={`Uttrykk som gir ${it.target}`} riktig={r[i]} vis={vis} bredde={260} plass="f.eks. (2 + 4) · 6 − 3" hint="Bruk alle fire tallene nøyaktig én gang." />
        </div>
      ))}
    </div>
  )
}

// ---------- Programmering

function Program({ o, sv, sett, r, vis }: P<Gruppe<'program'>>) {
  const total = o.items.reduce((a, it) => a + it.out.length, 0)
  const s = somTekstliste(sv, total)
  const celle: CSSProperties = { border: '1.5px solid var(--color-glass-kant)', padding: '4px 12px', textAlign: 'left' }
  let k = 0
  return (
    <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
      <div>
        <strong style={{ fontSize: '.9rem' }}>{o.table.navn ?? 'Tabell'}</strong>
        <table style={{ borderCollapse: 'collapse', marginTop: 4 }}>
          <thead>
            <tr>{o.table.cols.map((c) => <th key={c} style={{ ...celle, background: 'var(--aksent-bunn)' }}>{c}</th>)}</tr>
          </thead>
          <tbody>
            {o.table.rows.map((rd, i) => (
              <tr key={i}>{rd.map((v, j) => <td key={j} style={celle}>{typeof v === 'number' ? String(v).replace('-', '−') : v}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ ...kol, flex: '1 1 300px', minWidth: 0 }}>
        {o.items.map((it, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div><strong>{BOKSTAVER[i]})</strong> {it.q ?? 'Hva skriver programmet ut?'}</div>
            <pre style={{ margin: 0, padding: '10px 14px', borderRadius: 12, background: '#071318', border: '1px solid var(--color-glass-kant)', font: '500 .95rem/1.7 var(--font-mono)', overflowX: 'auto' }}>
              {kodeLinjer(it.prog).map((l, q) => (
                <div key={q} style={{ paddingLeft: l.innrykk * 18 }}>
                  <Html h={l.html} />
                </div>
              ))}
            </pre>
            {it.out.map((_, q) => {
              const idx = k++
              return (
                <label key={q} style={rad}>
                  <strong>{it.out.length > 1 ? `Utskrift ${q + 1}:` : 'Svar:'}</strong>
                  <Felt verdi={s[idx]} onChange={(v) => sett(s.map((x, z) => (z === idx ? v : x)))} etikett={`Utskrift ${q + 1} fra program ${BOKSTAVER[i]}`} riktig={r[idx]} vis={vis} bredde={160} />
                </label>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------- Åpne oppgaver

function Apen({ o, sv, sett, r, vis, fasit }: P<Gruppe<'open'>>) {
  const h = useHefte()
  if (o.figure?.kind === 'bar' && o.figure.empty) {
    const fig = o.figure
    const s = somTekstliste(sv, fig.cats.length)
    const verdier = s.map((x) => (x.trim() === '' || Number.isNaN(Number(x.replace(',', '.'))) ? null : Number(x.replace(',', '.'))))
    return (
      <div style={kol}>
        <Soyler fig={fig} verdier={verdier} tittel="Søylediagrammet ditt" />
        <div style={{ ...rad, gap: 14 }}>
          {fig.cats.map((c, i) => (
            <label key={c} style={{ ...rad, gap: 6 }}>
              <span>{c}</span>
              <Felt verdi={s[i]} onChange={(v) => sett(s.map((x, k) => (k === i ? v : x)))} etikett={`Høyden på søylen ${c}`} riktig={r[i]} vis={vis} bredde={80} />
            </label>
          ))}
        </div>
        {fasit && <span style={{ color: 'var(--color-fasit)' }}>Fasit: {fig.cats.map((c, i) => `${c} ${fig.vals[i]}`).join(', ')}</span>}
      </div>
    )
  }
  const rutenett = o.figure?.kind === 'grid_blank'
  const nokkelR = `${o.id}.rutenett`
  const tekst = somTekst(sv)
  return (
    <div style={kol}>
      {rutenett && <FargeRutenett verdi={somTekst(h.t.svar[nokkelR])} onEndre={(v) => h.sett(nokkelR, v)} />}
      <textarea
        value={tekst}
        onChange={(e) => sett(e.target.value)}
        rows={Math.max(2, o.lines ?? 3)}
        aria-label={`Svar på oppgave ${o.nr}`}
        placeholder="Skriv svaret her"
        style={{ ...inndata, width: '100%', resize: 'vertical', lineHeight: 1.5 }}
      />
    </div>
  )
}

// ---------- Rutenett-gåter

const BRETTNAVN: Record<string, string> = {
  sudoku: 'Sudoku',
  kenken: 'KenKen',
  magic: 'Magisk kvadrat',
  crossnumber: 'Kryss-tall',
  pyramid: 'Tallpyramide',
  futoshiki: 'Futoshiki',
  skyscraper: 'Skyskrapergåte',
  killer: 'Killer-sudoku',
  kakuro: 'Kakuro',
  logic: 'Logikkgitter',
  nonogram: 'Nonogram',
  numbrix: 'Numbrix',
}

function BrettOppgaveVisning({ o, sv, sett, vis, fasit }: P<BrettOppgave>) {
  const brett = lagBrett(o)
  const total = brett.rader.flat().length
  const navn = o.type === 'sudoku' && o.symbols ? 'Bokstav-sudoku' : o.type === 'sudoku' && o.diag ? 'Diagonal-sudoku' : BRETTNAVN[o.type]
  const verdier = somTekstliste(sv, total)
  return (
    <div style={kol}>
      {o.type === 'logic' && <LogikkTekst o={o} />}
      {o.type === 'crossnumber' && (
        <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap' }}>
          {(['A', 'D'] as const).map((d) => (
            <div key={d} style={{ minWidth: 180 }}>
              <h4 style={{ margin: '0 0 6px', font: '700 1rem/1.2 var(--font-display)', color: 'var(--aksent-tekst)' }}>{d === 'A' ? 'Vannrett →' : 'Loddrett ↓'}</h4>
              {o.entries.filter((e) => e.dir === d).map((e) => (
                <div key={e.nr} style={{ marginBottom: 4 }}>
                  <strong>{e.nr}</strong>&nbsp; <Uttrykk e={e.e} />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
      {o.type === 'magic' && (
        <p style={{ margin: 0, color: 'var(--color-dempet)' }}>
          Tallene: {o.vals.map((v) => String(v).replace('-', '−')).join(', ')}. Summen er <strong style={{ color: 'var(--color-tekst)' }}>{o.S}</strong>.
        </p>
      )}
      <TallBrett brett={brett} verdier={verdier} onEndre={sett} vis={vis} fasit={fasit} navn={`${navn}: ${o.title}`} luft={o.type === 'pyramid'} />
      {o.type === 'logic' && <LogikkTabell o={o} verdier={verdier} fasit={fasit} />}
    </div>
  )
}

export { antallFelter }
