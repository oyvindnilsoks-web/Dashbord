// Visning av gåtene som ikke er rene brett: fyrstikkgåter og kodeknekker, pluss ledetrådene og svar-tabellen i logikkgitter.
import type { CSSProperties } from 'react'
import { somTekstliste, type Svarverdi } from '../features/aktivitetshefte/tilstand'
import { logikkTabell, regnestykkeTekst, SEGMENTER, OPSEGMENTER } from '../features/mattehefte/gaater'
import type { Oppg } from '../features/mattehefte/typer'
import { FasitTekst, inndata, Merke, rettStil } from './HefteGrunn'
import { Papir } from './MatteFigurer'

type G<T extends Oppg['type']> = Extract<Oppg, { type: T }>

interface Props<T> {
  o: T
  sv: Svarverdi | undefined
  sett: (v: Svarverdi) => void
  r: boolean[]
  vis: boolean
  fasit: boolean
}

const BOKST = 'ABCDEFGHIJKL'
const kol: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 14 }
const celle: CSSProperties = { border: '1px solid var(--color-glass-kant)', padding: '8px 10px', textAlign: 'center' }

// ---------- Fyrstikker

// Hvert segment som en fyrstikk: [x, y, bredde, høyde] i et siffer på 34 × 60.
const STIKK: Record<string, [number, number, number, number]> = {
  a: [6, 0, 22, 7],
  b: [27, 5, 7, 25],
  c: [27, 31, 7, 25],
  d: [6, 53, 22, 7],
  e: [0, 31, 7, 25],
  f: [0, 5, 7, 25],
  g: [6, 26.5, 22, 7],
}
const HODE = '#C8431F'
const TRE = '#E8B04A'

function Stikk({ x, y, b, h }: { x: number; y: number; b: number; h: number }) {
  const lang = b > h
  return (
    <g>
      <rect x={x} y={y} width={b} height={h} rx={3} fill={TRE} stroke="#8A5A12" strokeWidth={1} />
      {/* tennhodet i den ene enden */}
      {lang ? <rect x={x} y={y} width={6} height={h} rx={3} fill={HODE} /> : <rect x={x} y={y} width={b} height={6} rx={3} fill={HODE} />}
    </g>
  )
}

function Siffer({ d, x }: { d: number; x: number }) {
  return (
    <g transform={`translate(${x} 4)`}>
      {[...SEGMENTER[d]].map((s) => (
        <Stikk key={s} x={STIKK[s][0]} y={STIKK[s][1]} b={STIKK[s][2]} h={STIKK[s][3]} />
      ))}
    </g>
  )
}

/** Regnestykket `d1 op d2 = d3` tegnet med fyrstikker (+ har to, − har én, = har to). */
export function Fyrstikkfigur({ tokens, tittel }: { tokens: readonly [number, string, number, number]; tittel: string }) {
  const [d1, op, d2, d3] = tokens
  return (
    <Papir style={{ padding: '10px 14px', alignSelf: 'flex-start' }} label={tittel}>
      <svg role="img" aria-label={tittel} viewBox="0 0 256 68" style={{ width: 'min(100%, 300px)', height: 'auto', display: 'block' }}>
        <Siffer d={d1} x={2} />
        <g transform="translate(52 4)">
          {[...OPSEGMENTER[op]].map((s) => (s === 'h' ? <Stikk key={s} x={0} y={26.5} b={26} h={7} /> : <Stikk key={s} x={9.5} y={17} b={7} h={26} />))}
        </g>
        <Siffer d={d2} x={92} />
        <g transform="translate(138 4)">
          <Stikk x={0} y={17} b={26} h={7} />
          <Stikk x={0} y={36} b={26} h={7} />
        </g>
        <Siffer d={d3} x={184} />
      </svg>
    </Papir>
  )
}

export function Fyrstikker({ o, sv, sett, r, vis, fasit }: Props<G<'matchsticks'>>) {
  const s = somTekstliste(sv, o.items.length)
  return (
    <div style={{ ...kol, gap: 22 }}>
      {o.items.map((it, i) => (
        <div key={i} style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontWeight: 700, color: 'var(--color-dempet)', minWidth: 22 }}>{BOKST[i]})</span>
          <Fyrstikkfigur tokens={it.tokens} tittel={`Gåte ${BOKST[i]}: ${regnestykkeTekst(it.tokens)}`} />
          <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor={`${o.id}-${i}`} style={{ fontSize: '.9rem', color: 'var(--color-dempet)' }}>
              Skriv det riktige regnestykket
            </label>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <input
                id={`${o.id}-${i}`}
                value={s[i]}
                onChange={(e) => sett(s.map((x, k) => (k === i ? e.target.value : x)))}
                placeholder="f.eks. 3 + 4 = 7"
                autoComplete="off"
                inputMode="text"
                spellCheck={false}
                aria-invalid={vis && r[i] === false ? true : undefined}
                style={{ ...inndata, width: 'min(100%, 190px)', ...rettStil(r[i], vis) }}
              />
              <Merke riktig={r[i]} vis={vis} />
            </span>
            {fasit && <FasitTekst>{regnestykkeTekst(it.a)}</FasitTekst>}
          </span>
        </div>
      ))}
    </div>
  )
}

// ---------- Kodeknekker

export function Kodeknekker({ o, sv, sett, r, vis, fasit }: Props<G<'code'>>) {
  const s = somTekstliste(sv, 1)[0]
  return (
    <div style={kol}>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', minWidth: 'min(100%, 420px)' }}>
          <thead>
            <tr>
              <th style={celle}>Gjetning</th>
              <th style={celle}>Riktig tall, riktig plass</th>
              <th style={celle}>Riktig tall, feil plass</th>
            </tr>
          </thead>
          <tbody>
            {o.clues.map(([g, [rp, fp]], i) => (
              <tr key={i}>
                <td style={{ ...celle, fontWeight: 700, letterSpacing: '.18em', fontVariantNumeric: 'tabular-nums' }}>{g}</td>
                <td style={celle}>{rp}</td>
                <td style={celle}>{fp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <strong>Koden er:</strong>
        <input
          value={s}
          onChange={(e) => sett([e.target.value.replace(/\D/g, '').slice(0, o.L)])}
          inputMode="numeric"
          maxLength={o.L}
          autoComplete="off"
          aria-label={`Koden (${o.L} sifre)`}
          aria-invalid={vis && r[0] === false ? true : undefined}
          style={{ ...inndata, width: 'min(100%, 140px)', letterSpacing: '.3em', fontWeight: 700, textAlign: 'center', ...rettStil(r[0], vis) }}
        />
        <Merke riktig={r[0]} vis={vis} />
        {fasit && <FasitTekst>{o.a}</FasitTekst>}
      </label>
    </div>
  )
}

// ---------- Logikkgitter

/** Ledetrådene og kategoriene over brettet. */
export function LogikkTekst({ o }: { o: G<'logic'> }) {
  return (
    <div style={kol}>
      <div style={{ background: 'rgba(255,255,255,.06)', border: '1px solid var(--color-glass-kant)', borderRadius: 12, padding: '10px 14px' }}>
        {o.cats.map((c) => (
          <div key={c.navn}>
            <strong style={{ textTransform: 'capitalize' }}>{c.navn}:</strong> {c.items.join(', ')}
          </div>
        ))}
        <small style={{ color: 'var(--color-dempet)' }}>Barna sitter på rad, nummerert fra venstre mot høyre. Navnene står fast.</small>
      </div>
      <ol style={{ margin: 0, paddingLeft: 24, display: 'flex', flexDirection: 'column', gap: 4, maxWidth: '72ch' }}>
        {o.clues.map((k, i) => (
          <li key={i}>{k.text}</li>
        ))}
      </ol>
      <p style={{ margin: 0, color: 'var(--color-dempet)', fontSize: '.95rem' }}>
        Velg penn under gitteret og trykk på rutene: ✗ der et element ikke passer med plassen, ✓ der det passer. Svar-tabellen fylles ut av ✓-merkene.
      </p>
    </div>
  )
}

/** Svar-tabellen: hvem som sitter på hvilken plass, fylt ut fra ✓-merkene. */
export function LogikkTabell({ o, verdier, fasit }: { o: G<'logic'>; verdier: readonly string[]; fasit: boolean }) {
  const fasitVerdier = fasit
    ? o.cats.slice(1).flatMap((c, k) => c.items.flatMap((_, i) => Array.from({ length: o.n }, (_, p) => (o.sol[k + 1][i] === p ? '1' : ''))))
    : verdier
  const t = logikkTabell(o, fasitVerdier)
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ borderCollapse: 'collapse', minWidth: 'min(100%, 360px)' }} aria-label="Svar-tabell">
        <thead>
          <tr>
            <th style={celle} />
            {Array.from({ length: o.n }, (_, p) => (
              <th key={p} style={celle}>
                Plass {p + 1}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {o.cats.map((c, k) => (
            <tr key={c.navn}>
              <th scope="row" style={{ ...celle, textAlign: 'left', textTransform: 'capitalize' }}>
                {c.navn}
              </th>
              {t[k].map((x, p) => (
                <td key={p} style={{ ...celle, fontWeight: k === 0 ? 700 : 600, color: x ? undefined : 'var(--color-dempet)' }}>
                  {x ?? '–'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
