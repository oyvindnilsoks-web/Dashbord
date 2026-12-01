// Én komponent per oppgavetype i matteheftet, pluss rammen rundt hver oppgave (tittel, nivå, Sjekk svar, Vis fasit, Gjort, Lytt).
import { useState } from 'react'
import { somTallliste, somTekst, somTekstliste, somValgliste } from '../features/aktivitetshefte/tilstand'
import { TONER } from '../features/mattehefte/farger'
import { vis as visE } from '../features/mattehefte/notasjon'
import { antallFelter, BOKSTAVER, erLukket, fasitHtml, harTegnetFasit, lagLinjesvar, rett, type Oppgave } from '../features/mattehefte/retting'
import { erBrett, lagBrett, type BrettOppgave } from '../features/mattehefte/rutenett'
import { oppgaveStatus } from '../features/mattehefte/status'
import { harLangTekst, lytteTekst } from '../features/mattehefte/tale'
import type { Oppg, Tone } from '../features/mattehefte/typer'
import { IGJEN, inndata, Merke, OK, rettStil, Stjerner, trykk, useHefte } from './HefteGrunn'
import { Chip, FasitSvar, Felt, kol, P, rad, bokstav, tallHint, type Gruppe } from './MatteFelles'
import { Figuren, Html, Skaalvekt, Stegknapper, Tallinje, Uttrykk } from './MatteFigurer'
import TallBrett from './MatteBrett'
import LyttKnapp from './MatteLytt'
import { Labyrint, LabyrintFasit, SirkelFigur } from './MatteLabyrint'
import { FinnFeil, FinnFeilFasit, Gangetabellen, HvilketPasserIkke, Oppstilling, TellFormer } from './MatteNye'
import { FargeBilde, Fargelegg, Linjetegning, LinjeFasit, Prikker, PrikkerSvg } from './MatteTegning'
import { Fyrstikker, Kodeknekker, LogikkTabell, LogikkTekst } from './MatteGaater'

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
  const harFasit = (fasitTekst !== '' && fasitTekst !== 'Åpen oppgave.') || erBrett(o) || harTegnetFasit(o)
  const props: P = { o, sv, sett: (v) => h.sett(o.id, v), r, vis: sjekket, fasit }
  const titId = `t-${o.id}`
  const tone = TONER[toneNavn]
  const lytt = harLangTekst(o) ? lytteTekst(o) : ''
  const kjent = erLukket(o) || erBrett(o) || o.type === 'open'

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
            <strong>Gjør på papir.</strong> {o.type === 'maze_circle' ? 'Tegn veien med blyant i papirheftet. Trykk «Vis fasit» for å se veien.' : 'Denne oppgaven finnes i papirheftet.'}
          </p>
        )}
      </div>
      {o.hint && <Html as="p" h={`Tips: ${o.hint}`} style={{ margin: 0, color: 'var(--color-dempet)', fontSize: '.95rem' }} />}
      {fasit && fasitTekst && !erBrett(o) && !harTegnetFasit(o) && (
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
    case 'equation':
      return <Ligning {...p} o={o} />
    case 'eqword':
      return <Ligningstekst {...p} o={o} />
    case 'ineq':
      return <Ulikhet {...p} o={o} />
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
    case 'matchsticks':
      return <Fyrstikker {...p} o={o} />
    case 'code':
      return <Kodeknekker {...p} o={o} />
    case 'arith':
      return <Oppstilling {...p} o={o} />
    case 'multable':
      return <Gangetabellen {...p} o={o} />
    case 'maze_sq':
    case 'maze_math':
      return <Labyrint o={o} sv={p.sv} sett={p.sett} vis={p.vis} fasit={p.fasit} />
    case 'maze_circle':
      return <SirkelFigur o={o} fasit={p.fasit} />
    case 'dots':
      return <Prikker o={o} sv={p.sv} sett={p.sett} vis={p.vis} fasit={p.fasit} />
    case 'mirror':
    case 'gridcopy':
      return <Linjetegning o={o} sv={p.sv} sett={p.sett} vis={p.vis} fasit={p.fasit} />
    case 'colorcode':
      return <Fargelegg o={o} sv={p.sv} sett={p.sett} vis={p.vis} fasit={p.fasit} />
    case 'finddiff':
      return <FinnFeil {...p} o={o} />
    case 'shapecount':
      return <TellFormer {...p} o={o} />
    case 'oddone':
      return <HvilketPasserIkke {...p} o={o} />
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

// ---------- Valg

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

// ---------- Programmering

// ---------- Åpne oppgaver

function Apen({ o, sv, sett }: P<Gruppe<'open'>>) {
  return (
    <div style={kol}>
      <textarea
        value={somTekst(sv)}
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
  futoshiki: 'Futoshiki',
  skyscraper: 'Skyskrapergåte',
  killer: 'Killer-sudoku',
  logic: 'Logikkgitter',
  nonogram: 'Nonogram',
}

function BrettOppgaveVisning({ o, sv, sett, vis, fasit }: P<BrettOppgave>) {
  const brett = lagBrett(o)
  const total = brett.rader.flat().length
  const navn = o.type === 'sudoku' && o.symbols ? 'Bokstav-sudoku' : o.type === 'sudoku' && o.diag ? 'Diagonal-sudoku' : BRETTNAVN[o.type]
  const verdier = somTekstliste(sv, total)
  return (
    <div style={kol}>
      {o.type === 'logic' && <LogikkTekst o={o} />}
      <TallBrett brett={brett} verdier={verdier} onEndre={sett} vis={vis} fasit={fasit} navn={`${navn}: ${o.title}`} />
      {o.type === 'logic' && <LogikkTabell o={o} verdier={verdier} fasit={fasit} />}
    </div>
  )
}

export { antallFelter }

/** Fasiten som tegning i lærervisningen (labyrinter, tall til tall, speiling, fargelegg, finn feil). Tom for resten. */
export function FasitFigur({ o }: { o: Oppgave }) {
  switch (o.type) {
    case 'maze_sq':
    case 'maze_math':
    case 'maze_circle':
      return <LabyrintFasit o={o} />
    case 'dots':
      return (
        <div style={{ background: '#fff', borderRadius: 10, padding: 6, maxWidth: 320 }}>
          <PrikkerSvg o={o} n={o.vals.length} />
        </div>
      )
    case 'mirror':
    case 'gridcopy':
      return <LinjeFasit o={o} />
    case 'colorcode':
      return (
        <div style={{ maxWidth: 220 }}>
          <FargeBilde o={o} />
        </div>
      )
    case 'finddiff':
      return <FinnFeilFasit diffs={o.diffs} />
    default:
      return null
  }
}
