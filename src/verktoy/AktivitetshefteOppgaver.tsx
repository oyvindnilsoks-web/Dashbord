// Én komponent per oppgavetype, pluss rammen rundt hver oppgave (tittel, nivå, Sjekk svar, Vis fasit, Gjort).
import { useState, type CSSProperties, type ReactNode } from 'react'
import { antallBingo } from '../features/ordbingo'
import { alleLuker, merkFelt, nesteKategori, parseLuker, parseMerk, rensFormat } from '../features/aktivitetshefte/tekst'
import {
  erApen,
  oppgaveNokkel,
  oppgaveStatus,
  rettFarger,
  rettIndekser,
  rettLuker,
  rettMerk,
  rettTabell,
  tabellCeller,
} from '../features/aktivitetshefte/sjekk'
import { somBoolliste, somListeliste, somTallliste, somTekst, somTekstliste, somValgliste } from '../features/aktivitetshefte/tilstand'
import { puslespill } from '../features/aktivitetshefte/puslespill'
import type {
  AvkrysningOppgave,
  BingoOppgave,
  Fargenavn,
  FargeleggOppgave,
  LukeOppgave,
  MerkOppgave,
  NummererOppgave,
  Oppgave,
  ParOppgave,
  SkrivOppgave,
  SorterOppgave,
  TabellOppgave,
  ValgOppgave,
} from '../features/aktivitetshefte/typer'
import { Blokker, FasitTekst, IGJEN, inndata, Merke, OK, rettStil, Stjerner, Tekst, trykk, useHefte } from './AktivitetshefteFelles'

import Kryssord from './AktivitetshefteKryssord'
import Ordjakt from './AktivitetshefteOrdjakt'
import Fargerute from './AktivitetshefteFargerute'

export interface OppgaveProps<T extends Oppgave = Oppgave> {
  sideId: string
  o: T
  nokkel: string
  /** Vis riktig/prøv igjen (etter «Sjekk svar»). */
  vis: boolean
  fasit: boolean
}

const radStil: CSSProperties = { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }

// ---------- Rammen

export function OppgaveKort({ sideId, o, farge }: { sideId: string; o: Oppgave; farge: string }) {
  const h = useHefte()
  const nokkel = oppgaveNokkel(sideId, o)
  const [visFasitLokalt, setVisFasit] = useState(false)
  const status = oppgaveStatus(sideId, o, h.t, puslespill)
  const apen = erApen(o)
  const sjekket = !!h.t.sjekket[nokkel]
  const fasit = visFasitLokalt || !!h.t.visFasit
  const harFasit = !apen || !!o.fasit
  const selvRettende = ['kryssord', 'ordjakt', 'fargerute', 'bingo', 'avkrysning'].includes(o.type)
  const egenvurdering = o.type === 'valg' && o.sporsmal.every((s) => s.svar === undefined)
  const gjortBoks = apen && !egenvurdering
  const props: OppgaveProps = { sideId, o, nokkel, vis: sjekket, fasit }
  const titId = `t-${nokkel.replace(/\W/g, '-')}`

  return (
    <section
      aria-labelledby={titId}
      style={{
        background: 'var(--color-glass)',
        border: '1px solid var(--color-glass-kant)',
        borderRadius: 20,
        padding: 'clamp(14px, 3vw, 22px)',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <header style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <span
          aria-hidden
          style={{ width: 34, height: 34, borderRadius: '50%', background: farge, color: '#11151c', display: 'grid', placeItems: 'center', font: '700 1rem/1 var(--font-display)', flex: 'none' }}
        >
          {o.id.replace(/\D/g, '') || '•'}
        </span>
        <h3 id={titId} lang="en" style={{ margin: 0, font: '700 1.2rem/1.25 var(--font-display)', flex: '1 1 auto' }}>
          {o.tittel}
        </h3>
        {o.nivaa && <Stjerner nivaa={o.nivaa} farge={farge} />}
        {status.ferdig && (
          <span style={{ color: OK, fontWeight: 700, fontSize: '.9rem' }} aria-label="Oppgaven er ferdig">
            ✓ Ferdig
          </span>
        )}
      </header>
      {o.instruks && (
        <p lang="en" style={{ margin: 0, fontSize: '1.05rem', maxWidth: '72ch' }}>
          <Tekst t={o.instruks} />
        </p>
      )}
      <Blokker blokker={o.blokker} inni />
      <div lang="en">
        <OppgaveInnhold {...props} />
      </div>

      {fasit && o.fasit && (
        <p style={{ margin: 0 }} lang="en">
          <FasitTekst>{o.fasit}</FasitTekst>
        </p>
      )}

      <footer style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', borderTop: '1px solid var(--color-glass-kant)', paddingTop: 12 }}>
        {!apen && !selvRettende && (
          <button style={trykk} onClick={() => h.flagg('sjekket', nokkel, !sjekket)} aria-pressed={sjekket}>
            {sjekket ? 'Skjul retting' : 'Sjekk svar'}
          </button>
        )}
        {harFasit && !egenvurdering && o.type !== 'bingo' && o.type !== 'avkrysning' && (
          <button style={trykk} onClick={() => setVisFasit(!visFasitLokalt)} aria-pressed={fasit} disabled={!!h.t.visFasit}>
            {fasit ? (h.t.visFasit ? 'Fasit vises (lærervalg)' : 'Skjul fasit') : 'Vis fasit'}
          </button>
        )}
        {gjortBoks && (
          <label style={{ ...trykk, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={!!h.t.gjort[nokkel]}
              onChange={(e) => h.flagg('gjort', nokkel, e.target.checked)}
              style={{ width: 22, height: 22, accentColor: 'var(--color-ok)' }}
            />
            Gjort
          </label>
        )}
        {o.type === 'papir' && (
          <span style={{ fontSize: '.9rem', color: 'var(--color-dempet)' }}>
            <strong>Gjør på papir.</strong> {o.merknad}
          </span>
        )}
        {sjekket && !apen && !selvRettende && status.totalt > 0 && (
          <span role="status" style={{ fontWeight: 600, color: status.riktige === status.totalt ? OK : IGJEN }}>
            {status.riktige === status.totalt
              ? 'Alt riktig – bra jobba!'
              : status.riktige === 0
                ? 'Prøv igjen – du klarer det!'
                : `${status.riktige} av ${status.totalt} riktige. Prøv igjen på de gule.`}
          </span>
        )}
      </footer>
    </section>
  )
}

function OppgaveInnhold(p: OppgaveProps) {
  const o = p.o
  switch (o.type) {
    case 'luker':
      return <Luker {...p} o={o} />
    case 'valg':
      return <Valg {...p} o={o} />
    case 'par':
      return <Par {...p} o={o} />
    case 'sorter':
      return <Sorter {...p} o={o} />
    case 'nummerer':
      return <Nummerer {...p} o={o} />
    case 'merk':
      return <Merk {...p} o={o} />
    case 'tabell':
      return <Tabell {...p} o={o} />
    case 'skriv':
      return <Skriv {...p} o={o} />
    case 'avkrysning':
      return <Avkrysning {...p} o={o} />
    case 'fargelegg':
      return <Fargelegg {...p} o={o} />
    case 'bingo':
      return <Bingo {...p} o={o} />
    case 'kryssord':
      return <Kryssord {...p} o={o} />
    case 'ordjakt':
      return <Ordjakt {...p} o={o} />
    case 'fargerute':
      return <Fargerute {...p} o={o} />
    case 'muntlig':
    case 'papir':
      return null
  }
}

// ---------- Luker

function Luker({ o, nokkel, vis, fasit }: OppgaveProps<LukeOppgave>) {
  const h = useHefte()
  const luker = alleLuker(o.linjer)
  const svar = somTekstliste(h.t.svar[nokkel], luker.length)
  const rett = rettLuker(o.linjer, svar, o.streng)
  const nummerert = o.nummerert ?? true
  let teller = 0
  let nr = 0
  const L = nummerert ? 'ol' : 'div'

  return (
    <L style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 12 }}>
      {o.linjer.map((linje, li) => {
        const deler = parseLuker(linje)
        const harLuke = deler.some((d) => typeof d !== 'string')
        if (harLuke) nr++
        const bilde = o.bilder?.[li]
        const innhold = (
          <>
            {nummerert && harLuke && <span style={{ fontWeight: 700, color: 'var(--color-dempet)', minWidth: 22 }}>{nr}.</span>}
            {bilde && (
              <img src={bilde.src} alt={bilde.alt} width={72} height={70} style={{ background: '#fff', borderRadius: 12, padding: 4, flex: 'none' }} />
            )}
            {deler.map((d, di) => {
              if (typeof d === 'string') return <Tekst key={di} t={d} />
              const i = teller++
              const bredde = Math.max(6, ...d.svar.map((s) => s.length + 2))
              const etikett = `${rensFormat(linje.replace(/\{[^}]*\}/g, '___'))}${luker.length > 1 ? ` (luke ${i + 1})` : ''}`
              return (
                <span key={di} style={{ display: 'inline-flex', flexDirection: 'column', gap: 2, flex: o.lange ? '1 1 260px' : 'none', minWidth: 0 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <input
                      value={svar[i]}
                      onChange={(e) => {
                        const ny = [...svar]
                        ny[i] = e.target.value
                        h.sett(nokkel, ny)
                      }}
                      aria-label={etikett}
                      aria-invalid={vis && rett[i] === false ? true : undefined}
                      autoComplete="off"
                      autoCapitalize={o.streng ? 'off' : 'none'}
                      spellCheck={false}
                      style={{
                        ...inndata,
                        width: o.lange ? '100%' : `min(100%, ${d.svar.length ? bredde : 14}ch)`,
                        ...rettStil(rett[i], vis),
                      }}
                    />
                    <Merke riktig={rett[i]} vis={vis} />
                  </span>
                  {fasit && d.svar.length > 0 && <FasitTekst>{d.svar[0]}</FasitTekst>}
                </span>
              )
            })}
          </>
        )
        return nummerert ? (
          <li key={li} style={{ ...radStil, lineHeight: 1.6 }}>
            {innhold}
          </li>
        ) : (
          <div key={li} style={{ ...radStil, lineHeight: 1.6 }}>
            {innhold}
          </div>
        )
      })}
    </L>
  )
}

// ---------- Valg (knapper i stedet for å ringe rundt)

function Valg({ o, nokkel, vis, fasit }: OppgaveProps<ValgOppgave>) {
  const h = useHefte()
  const svar = somTallliste(h.t.svar[nokkel], o.sporsmal.length)
  const rett = rettIndekser(
    o.sporsmal.map((s) => s.svar),
    svar,
  )
  return (
    <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 14 }}>
      {o.sporsmal.map((s, i) => (
        <li key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span id={`${nokkel}-q${i}`} style={{ fontSize: '1.03rem' }}>
            {o.sporsmal.length > 1 && <strong style={{ color: 'var(--color-dempet)' }}>{i + 1}. </strong>}
            <Tekst t={s.tekst} />
          </span>
          <div role="group" aria-labelledby={`${nokkel}-q${i}`} style={radStil}>
            {s.alternativer.map((a, j) => {
              const valgt = svar[i] === j
              return (
                <button
                  key={j}
                  aria-pressed={valgt}
                  onClick={() => {
                    const ny = [...svar]
                    ny[i] = valgt ? null : j
                    h.sett(nokkel, ny)
                  }}
                  style={{
                    ...trykk,
                    fontWeight: 500,
                    background: valgt ? 'rgba(255,255,255,.2)' : 'var(--color-glass)',
                    borderColor: valgt ? 'var(--color-tekst)' : 'var(--color-glass-kant)',
                    ...(valgt ? rettStil(rett[i], vis) : {}),
                  }}
                >
                  {valgt && <span aria-hidden>●</span>}
                  <Tekst t={a} />
                </button>
              )
            })}
            <Merke riktig={rett[i]} vis={vis} />
            {fasit && s.svar !== undefined && <FasitTekst>{s.alternativer[s.svar]}</FasitTekst>}
          </div>
        </li>
      ))}
    </ol>
  )
}

// ---------- Par (nedtrekksliste i stedet for å trekke streker)

function Par({ o, nokkel, vis, fasit }: OppgaveProps<ParOppgave>) {
  const h = useHefte()
  const svar = somTallliste(h.t.svar[nokkel], o.venstre.length)
  const rett = rettIndekser(o.svar, svar)
  return (
    <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
      {o.venstre.map((v, i) => (
        <li key={i} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: '1.03rem' }}>
            <strong style={{ color: 'var(--color-dempet)' }}>{i + 1}. </strong>
            <Tekst t={v} />
          </span>
          <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <select
                value={svar[i] ?? ''}
                onChange={(e) => {
                  const ny = [...svar]
                  ny[i] = e.target.value === '' ? null : Number(e.target.value)
                  h.sett(nokkel, ny)
                }}
                aria-label={`Match: ${rensFormat(v)}`}
                style={{ ...inndata, width: '100%', ...rettStil(rett[i], vis) }}
              >
                <option value="">Velg …</option>
                {o.hoyre.map((x, j) => (
                  <option key={j} value={j}>
                    {rensFormat(x)}
                  </option>
                ))}
              </select>
              <Merke riktig={rett[i]} vis={vis} />
            </span>
            {fasit && <FasitTekst>{rensFormat(o.hoyre[o.svar[i]])}</FasitTekst>}
          </span>
        </li>
      ))}
    </ol>
  )
}

// ---------- Sorter (trykk på kolonnen ordet hører til)

function Sorter({ o, nokkel, vis, fasit }: OppgaveProps<SorterOppgave>) {
  const h = useHefte()
  const svar = somTallliste(h.t.svar[nokkel], o.ord.length)
  const rett = rettIndekser(o.svar, svar)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 760 }}>
        {o.ord.map((w, i) => (
          <li key={i} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <span id={`${nokkel}-o${i}`} style={{ flex: '1 1 180px', fontSize: '1.03rem', fontWeight: 600 }}>
              <Tekst t={w} />
            </span>
            <span role="group" aria-labelledby={`${nokkel}-o${i}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              {o.kolonner.map((k, j) => {
                const valgt = svar[i] === j
                return (
                  <button
                    key={j}
                    aria-pressed={valgt}
                    onClick={() => {
                      const ny = [...svar]
                      ny[i] = valgt ? null : j
                      h.sett(nokkel, ny)
                    }}
                    style={{
                      ...trykk,
                      padding: '8px 12px',
                      fontWeight: 500,
                      fontSize: '.9rem',
                      background: valgt ? 'rgba(255,255,255,.2)' : 'transparent',
                      borderColor: valgt ? 'var(--color-tekst)' : 'var(--color-glass-kant)',
                      ...(valgt ? rettStil(rett[i], vis) : {}),
                    }}
                  >
                    {k}
                  </button>
                )
              })}
              <Merke riktig={rett[i]} vis={vis} />
              {fasit && <FasitTekst>{o.kolonner[o.svar[i]]}</FasitTekst>}
            </span>
          </li>
        ))}
      </ul>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, 160px), 1fr))`, gap: 10 }} aria-label="Columns">
        {o.kolonner.map((k, j) => (
          <div key={j} style={{ borderTop: '2px solid var(--color-glass-kant)', paddingTop: 6 }}>
            <strong>{k}</strong>
            <div style={{ fontSize: '.92rem', color: 'var(--color-dempet)' }}>
              {o.ord.filter((_, i) => svar[i] === j).map((w) => rensFormat(w)).join(' · ') || '—'}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------- Nummerer

function Nummerer({ o, nokkel, vis, fasit }: OppgaveProps<NummererOppgave>) {
  const h = useHefte()
  const svar = somTallliste(h.t.svar[nokkel], o.linjer.length)
  const rett = rettIndekser(o.svar, svar)
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
      {o.linjer.map((l, i) => (
        <li key={i} style={radStil}>
          <select
            value={svar[i] ?? ''}
            onChange={(e) => {
              const ny = [...svar]
              ny[i] = e.target.value === '' ? null : Number(e.target.value)
              h.sett(nokkel, ny)
            }}
            aria-label={`Number for: ${l}`}
            style={{ ...inndata, width: 72, ...rettStil(rett[i], vis) }}
          >
            <option value="">–</option>
            {o.linjer.map((_, j) => (
              <option key={j} value={j + 1}>
                {j + 1}
              </option>
            ))}
          </select>
          <span style={{ flex: '1 1 220px', fontSize: '1.03rem' }}>
            <Tekst t={l} />
          </span>
          <Merke riktig={rett[i]} vis={vis} />
          {fasit && <FasitTekst>{o.svar[i]}</FasitTekst>}
        </li>
      ))}
    </ul>
  )
}

// ---------- Merk (trykk på ord i stedet for å streke under / ringe rundt)

function Merk({ o, nokkel, vis, fasit }: OppgaveProps<MerkOppgave>) {
  const h = useHefte()
  const antall = merkFelt(o.tekster, o.bokstaver).flat().length
  const svar = somValgliste(h.t.svar[nokkel], antall)
  const rett = rettMerk(o.tekster, o.bokstaver, svar)
  const koder = o.kategorier.map((k) => k.kode)
  const kat = (kode: string | null) => o.kategorier.find((k) => k.kode === kode)
  let start = 0
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '.9rem' }} aria-label="Colours">
        {o.kategorier.map((k, i) => (
          <span key={k.kode} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <i style={{ width: 16, height: 16, borderRadius: 4, background: k.farge }} />
            {o.kategorier.length > 1 && <span style={{ color: 'var(--color-svak)' }}>{['once', 'twice', '3 times'][i]}:</span>} {k.navn}
          </span>
        ))}
      </div>
      {o.tekster.map((t, ti) => {
        const biter = parseMerk(t, o.bokstaver, start)
        start += biter.filter((b) => b.trykkbar).length
        return (
          <p key={ti} style={{ margin: 0, fontSize: '1.15rem', lineHeight: 2.4, letterSpacing: o.bokstaver ? '.02em' : undefined }}>
            {biter.map((b, bi) => {
              if (!b.trykkbar) return <span key={bi} style={{ whiteSpace: 'pre-wrap' }}>{b.tekst}</span>
              const valgt = svar[b.nr]
              const k = kat(valgt)
              const feil = vis && !rett[b.nr] && valgt !== null
              const mangler = fasit && b.fasit !== null
              return (
                <button
                  key={bi}
                  onClick={() => {
                    const ny = [...svar]
                    ny[b.nr] = nesteKategori(valgt, koder)
                    h.sett(nokkel, ny)
                  }}
                  aria-pressed={valgt !== null}
                  aria-label={`${b.tekst}${k ? `: ${k.navn}` : ''}`}
                  style={{
                    all: 'unset',
                    cursor: 'pointer',
                    padding: o.bokstaver ? '6px 4px' : '4px 5px',
                    margin: '0 1px',
                    borderRadius: 6,
                    minWidth: o.bokstaver ? 18 : undefined,
                    textAlign: 'center',
                    background: k ? k.farge : 'transparent',
                    color: k ? '#11151c' : 'inherit',
                    outline: feil ? `2px dashed ${IGJEN}` : mangler ? `2px solid var(--color-fasit)` : undefined,
                    borderBottom: k ? undefined : '1px dotted var(--color-svak)',
                  }}
                >
                  {b.tekst}
                </button>
              )
            })}
          </p>
        )
      })}
      {fasit && (
        <FasitTekst>
          {merkFelt(o.tekster, o.bokstaver)
            .flat()
            .filter((f) => f.fasit)
            .map((f) => (o.kategorier.length > 1 ? `${f.tekst} (${kat(f.fasit)?.navn})` : f.tekst))
            .join(' · ')}
        </FasitTekst>
      )}
      {vis && rett.some((r) => !r) && svar.some((s) => s !== null) && (
        <span style={{ color: IGJEN, fontSize: '.9rem' }}>Noen ord mangler eller er merket feil. Stiplet ramme = prøv igjen.</span>
      )}
    </div>
  )
}

// ---------- Tabell

function Tabell({ o, nokkel, vis, fasit }: OppgaveProps<TabellOppgave>) {
  const h = useHefte()
  const celler = tabellCeller(o.rader)
  const svar = somTekstliste(h.t.svar[nokkel], celler.length)
  const rett = rettTabell(o.rader, svar)
  let i = 0
  const celle: CSSProperties = { borderBottom: '1px solid var(--color-glass-kant)', padding: '6px 6px', textAlign: 'left', verticalAlign: 'top' }
  const sett = (idx: number, v: string) => {
    const ny = [...svar]
    ny[idx] = v
    h.sett(nokkel, ny)
  }
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', minWidth: o.kolonner.length * 150 }}>
        <thead>
          <tr>
            {o.kolonner.map((k) => (
              <th key={k} style={{ ...celle, color: 'var(--color-dempet)', fontWeight: 600 }}>
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {o.rader.map((rad, r) => (
            <tr key={r}>
              {rad.map((c, k) => {
                if (typeof c === 'string')
                  return (
                    <td key={k} style={{ ...celle, fontWeight: 600, paddingTop: 14 }}>
                      <Tekst t={c} />
                    </td>
                  )
                const idx = i++
                const etikett = `${o.kolonner[k]}${typeof rad[0] === 'string' ? `: ${rensFormat(rad[0])}` : `, row ${r + 1}`}`
                if ('stjerner' in c) {
                  const n = Number(svar[idx]) || 0
                  return (
                    <td key={k} style={celle}>
                      <span role="group" aria-label={etikett} style={{ display: 'inline-flex' }}>
                        {[1, 2, 3, 4, 5].map((s) => (
                          <button
                            key={s}
                            onClick={() => sett(idx, n === s ? '' : String(s))}
                            aria-label={`${s} stjerner`}
                            aria-pressed={n === s}
                            style={{ all: 'unset', cursor: 'pointer', width: 30, height: 44, display: 'grid', placeItems: 'center', fontSize: '1.3rem', color: s <= n ? 'var(--color-dev)' : 'var(--color-svak)' }}
                          >
                            {s <= n ? '★' : '☆'}
                          </button>
                        ))}
                      </span>
                    </td>
                  )
                }
                return (
                  <td key={k} style={celle}>
                    <span style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                      <input
                        value={svar[idx]}
                        onChange={(e) => sett(idx, e.target.value)}
                        aria-label={etikett}
                        autoComplete="off"
                        spellCheck={false}
                        style={{ ...inndata, width: '100%', minWidth: 100, ...rettStil(rett[idx], vis) }}
                      />
                      <Merke riktig={rett[idx]} vis={vis} />
                    </span>
                    {fasit && 'svar' in c && c.svar?.length ? <FasitTekst>{c.svar[0]}</FasitTekst> : null}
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

// ---------- Skriv

function Skriv({ o, nokkel }: OppgaveProps<SkrivOppgave>) {
  const h = useHefte()
  return (
    <textarea
      value={somTekst(h.t.svar[nokkel])}
      onChange={(e) => h.sett(nokkel, e.target.value)}
      rows={Math.max(3, (o.linjer ?? 3) + 1)}
      aria-label={o.tittel}
      placeholder={o.plassholder ?? 'Write here …'}
      spellCheck
      style={{ ...inndata, width: '100%', resize: 'vertical', lineHeight: 1.6, fontSize: '1.05rem' }}
    />
  )
}

// ---------- Avkrysning

function Avkrysning({ o, nokkel }: OppgaveProps<AvkrysningOppgave>) {
  const h = useHefte()
  const svar = somBoolliste(h.t.svar[nokkel], o.punkter.length)
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: 6 }}>
      {o.punkter.map((p, i) => (
        <li key={i}>
          <Avkryss
            pa={svar[i]}
            onBytt={(v) => {
              const ny = [...svar]
              ny[i] = v
              h.sett(nokkel, ny)
            }}
          >
            <Tekst t={p} />
          </Avkryss>
        </li>
      ))}
    </ul>
  )
}

export function Avkryss({ pa, onBytt, children }: { pa: boolean; onBytt: (v: boolean) => void; children: ReactNode }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, cursor: 'pointer', padding: '2px 4px' }}>
      <input type="checkbox" checked={pa} onChange={(e) => onBytt(e.target.checked)} style={{ width: 22, height: 22, flex: 'none', accentColor: 'var(--color-ok)' }} />
      <span>{children}</span>
    </label>
  )
}

// ---------- Les og fargelegg (trykk riktig farge i stedet for å fargelegge)

export const FARGER: Record<Fargenavn, string> = {
  red: '#e5484d',
  blue: '#3e7bfa',
  green: '#30a46c',
  yellow: '#f5d90a',
  brown: '#8d5b3c',
  orange: '#f76b15',
  pink: '#f28ab2',
  purple: '#8e4ec6',
  grey: '#9aa3b2',
  black: '#111111',
}

function Fargelegg({ o, nokkel, vis, fasit }: OppgaveProps<FargeleggOppgave>) {
  const h = useHefte()
  const svar = somListeliste(h.t.svar[nokkel], o.punkter.length)
  const rett = rettFarger(o, svar)
  const navn = Object.keys(FARGER) as Fargenavn[]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <img src={o.bilde} alt={o.bildeAlt} style={{ width: '100%', maxWidth: 720, background: '#fff', borderRadius: 16, alignSelf: 'center' }} />
      <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {o.punkter.map((p, i) => {
          const valgt = svar[i]
          const maks = p.farger?.length ?? 1
          return (
            <li key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <span
                  aria-hidden
                  style={{ width: 22, height: 22, borderRadius: 6, border: '2px solid var(--color-glass-kant)', display: 'grid', placeItems: 'center', color: OK, fontWeight: 700 }}
                >
                  {rett[i] ? '✓' : ''}
                </span>
                <span id={`${nokkel}-f${i}`} style={{ fontSize: '1.05rem' }}>
                  <Tekst t={p.tekst} />
                </span>
                {valgt.length > 0 && <span style={{ color: 'var(--color-dempet)', fontSize: '.9rem' }}>({valgt.join(' and ')})</span>}
                <Merke riktig={rett[i]} vis={vis} />
                {fasit && <FasitTekst>{p.farger ? p.farger.join(' and ') : 'you choose'}</FasitTekst>}
              </span>
              <span role="group" aria-labelledby={`${nokkel}-f${i}`} style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingLeft: 32 }}>
                {navn.map((f) => {
                  const pa = valgt.includes(f)
                  return (
                    <button
                      key={f}
                      title={f}
                      aria-label={f}
                      aria-pressed={pa}
                      onClick={() => {
                        let ny = pa ? valgt.filter((x) => x !== f) : [...valgt, f]
                        if (ny.length > maks) ny = ny.slice(ny.length - maks)
                        const alle = [...svar]
                        alle[i] = ny
                        h.sett(nokkel, alle)
                      }}
                      style={{
                        all: 'unset',
                        cursor: 'pointer',
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        background: FARGER[f],
                        boxShadow: pa ? '0 0 0 3px var(--color-bakgrunn), 0 0 0 6px var(--color-tekst)' : '0 0 0 1px rgba(255,255,255,.35)',
                        margin: 3,
                      }}
                    />
                  )
                })}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

// ---------- Bingo

function Bingo({ o, nokkel }: OppgaveProps<BingoOppgave>) {
  const h = useHefte()
  const svar = somBoolliste(h.t.svar[nokkel], 25)
  const kryss = svar.map((x, i) => x || o.ruter[i] === 'FREE')
  const bingo = antallBingo(kryss, 5)
  const alle = kryss.every(Boolean)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 'clamp(4px, 1vw, 8px)' }}>
        {o.ruter.map((r, i) => {
          const fri = r === 'FREE'
          const pa = kryss[i]
          return (
            <button
              key={i}
              disabled={fri}
              aria-pressed={pa}
              onClick={() => {
                const ny = [...svar]
                ny[i] = !ny[i]
                h.sett(nokkel, ny)
              }}
              style={{
                all: 'unset',
                cursor: fri ? 'default' : 'pointer',
                boxSizing: 'border-box',
                minHeight: 'clamp(76px, 14vw, 116px)',
                padding: 'clamp(4px, 1vw, 10px)',
                borderRadius: 12,
                border: `1.5px solid ${pa ? OK : 'var(--color-glass-kant)'}`,
                background: fri ? 'rgba(255,255,255,.14)' : pa ? 'color-mix(in srgb, var(--color-ok) 22%, transparent)' : 'rgba(255,255,255,.04)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 4,
                fontSize: 'clamp(.68rem, 1.9vw, .95rem)',
                lineHeight: 1.25,
                hyphens: 'auto',
                overflowWrap: 'anywhere',
                textAlign: fri ? 'center' : 'left',
              }}
            >
              <span style={fri ? { font: '700 1.2rem/1 var(--font-display)', margin: 'auto' } : undefined}>{fri ? '★ FREE' : r}</span>
              {!fri && (
                <span aria-hidden style={{ alignSelf: 'flex-end', width: 20, height: 20, borderRadius: '50%', border: `2px solid ${pa ? OK : 'var(--color-svak)'}`, background: pa ? OK : 'transparent', color: '#11151c', display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 800 }}>
                  {pa ? '✓' : ''}
                </span>
              )}
            </button>
          )
        })}
      </div>
      <p role="status" style={{ margin: 0, fontWeight: 600, color: bingo ? OK : 'var(--color-dempet)' }}>
        {alle ? 'SUPER BINGO! Alle 25 ruter!' : bingo ? `BINGO! ${bingo} ${bingo === 1 ? 'rekke' : 'rekker'}.` : `${kryss.filter(Boolean).length - 1} av 24 aktiviteter gjort.`}
      </p>
    </div>
  )
}
