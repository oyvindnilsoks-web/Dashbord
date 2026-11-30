// Figurer i matteheftet: tallinje, diagrammer, rutenett, strekmerking og skålvekt. Tegnet som SVG med heftets egne farger
// på lyse «papir»-flater, så de er lesbare mot Tavlas mørke bakgrunn.
import { useId, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { PAL, PAPIR } from '../features/mattehefte/farger'
import { vis as visE } from '../features/mattehefte/notasjon'
import { visTall, brok } from '../features/mattehefte/tall'
import type { Figur } from '../features/mattehefte/typer'
import { trykk } from './HefteGrunn'

export const FONT = 'var(--font-tekst), Lexend, sans-serif'

/** HTML fra heftet (brøker, fet tekst). Innholdet er vårt eget og ligger i repoet. */
export function Html({ h, as: Tag = 'span', style }: { h: string; as?: 'span' | 'div' | 'p'; style?: CSSProperties }) {
  return <Tag style={style} dangerouslySetInnerHTML={{ __html: h }} />
}

export const Uttrykk = ({ e, ligning = false }: { e: string; ligning?: boolean }) => <Html h={visE(e, ligning)} />

export function Papir({ children, style, label }: { children: ReactNode; style?: CSSProperties; label?: string }) {
  return (
    <div
      role={label ? 'group' : undefined}
      aria-label={label}
      style={{ background: PAPIR, color: PAL.blekk, borderRadius: 14, padding: 10, maxWidth: '100%', overflowX: 'auto', display: 'flex', justifyContent: 'center', ...style }}
    >
      {children}
    </div>
  )
}

const num = (v: number) => visTall(brok(Math.round(v * 1000), 1000))

// ---------- Tallinje

export interface Straale {
  fra: number
  hoyre: boolean
  fylt: boolean
}

interface TallinjeProps {
  lo: number
  hi: number
  step?: number
  /** Faste prikker med bokstav (lese av). */
  punkter?: { verdi: number; etikett: string }[]
  /** Prikk eleven har satt. */
  valgt?: number | null
  /** Gjør tallinja trykkbar. Piltaster flytter prikken. */
  onVelg?: (v: number) => void
  straale?: Straale | null
  etikett: string
  /** Visning av riktig/feil rundt prikken. */
  status?: boolean | null
}

export function Tallinje({ lo, hi, step = 1, punkter, valgt, onVelg, straale, etikett, status }: TallinjeProps) {
  const W = 640
  const pad = 24
  const sx = (W - 2 * pad) / (hi - lo)
  const y = 34
  const X = (v: number) => pad + (v - lo) * sx
  const ticks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
  const taste = (e: KeyboardEvent) => {
    if (!onVelg) return
    const n = valgt ?? Math.round((lo + hi) / 2)
    const nyttTall = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? Math.min(hi, n + 1) : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? Math.max(lo, n - 1) : e.key === 'Home' ? lo : e.key === 'End' ? hi : null
    if (nyttTall !== null) {
      e.preventDefault()
      onVelg(valgt == null && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') ? n : nyttTall)
    }
  }
  const farge = status === true ? '#1B7F4B' : PAL.korall
  return (
    <Papir>
      <svg
        viewBox={`0 0 ${W} 68`}
        width={W}
        style={{ maxWidth: '100%', height: 'auto', display: 'block', touchAction: 'manipulation' }}
        role={onVelg ? 'slider' : 'img'}
        aria-label={etikett}
        aria-valuemin={onVelg ? lo : undefined}
        aria-valuemax={onVelg ? hi : undefined}
        aria-valuenow={onVelg && valgt != null ? valgt : undefined}
        aria-valuetext={onVelg ? (valgt != null ? visTall(brok(valgt)) : 'ikke valgt') : undefined}
        tabIndex={onVelg ? 0 : undefined}
        onKeyDown={taste}
      >
        <line x1="6" y1={y} x2={W - 6} y2={y} stroke={PAL.blekk} strokeWidth="2" />
        <path d={`M${W - 6} ${y} l-8 -5 v10z M6 ${y} l8 -5 v10z`} fill={PAL.blekk} />
        {straale && (
          <g>
            <line x1={X(straale.fra)} y1={y} x2={straale.hoyre ? W - 8 : 8} y2={y} stroke={PAL.korall} strokeWidth="6" strokeLinecap="round" opacity=".55" />
          </g>
        )}
        {ticks.map((v) => (
          <g key={v}>
            <line x1={X(v)} y1={y - 6} x2={X(v)} y2={y + 6} stroke={PAL.blekk} strokeWidth="1.6" />
            {v % step === 0 && (
              <text x={X(v)} y={y + 24} fontSize="13" textAnchor="middle" fontFamily={FONT} fill={PAL.blekk}>
                {num(v)}
              </text>
            )}
          </g>
        ))}
        {punkter?.map((p) => (
          <g key={p.etikett}>
            <circle cx={X(p.verdi)} cy={y} r="6" fill={PAL.korall} stroke="#fff" strokeWidth="1.5" />
            <text x={X(p.verdi)} y={y - 12} fontSize="15" fontWeight="700" textAnchor="middle" fontFamily={FONT} fill={PAL.korall_t}>
              {p.etikett}
            </text>
          </g>
        ))}
        {straale && <circle cx={X(straale.fra)} cy={y} r="8" fill={straale.fylt ? PAL.korall : '#fff'} stroke={PAL.korall_t} strokeWidth="3" />}
        {valgt != null && !straale && <circle cx={X(valgt)} cy={y} r="8" fill={farge} stroke="#fff" strokeWidth="2" />}
        {onVelg &&
          ticks.map((v) => (
            <rect key={`h${v}`} x={X(v) - sx / 2} y="0" width={sx} height="68" fill="transparent" style={{ cursor: 'pointer' }} onClick={() => onVelg(v)} />
          ))}
      </svg>
    </Papir>
  )
}

/** Knapper som flytter prikken ett steg (store trykkmål, som tillegg til å trykke på selve linja). */
export function Stegknapper({ verdi, lo, hi, onEndre, navn }: { verdi: number | null; lo: number; hi: number; onEndre: (v: number) => void; navn: string }) {
  return (
    <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
      <button type="button" style={{ ...trykk, minWidth: 44 }} aria-label={`${navn}: ett steg til venstre`} onClick={() => onEndre(Math.max(lo, (verdi ?? Math.round((lo + hi) / 2) + 1) - 1))}>
        ◀
      </button>
      <button type="button" style={{ ...trykk, minWidth: 44 }} aria-label={`${navn}: ett steg til høyre`} onClick={() => onEndre(Math.min(hi, (verdi ?? Math.round((lo + hi) / 2) - 1) + 1))}>
        ▶
      </button>
    </span>
  )
}

// ---------- Diagrammer

const kolonner = [PAL.petrol, PAL.korall, PAL.sennep, '#8CC3CC', '#F2A58F']

export function Soyler({ fig, verdier, tittel }: { fig: Extract<Figur, { kind: 'bar' }>; verdier?: (number | null)[]; tittel?: string }) {
  const W = 600
  const H = 235
  const [L, B, T, R] = [46, 40, 26, 10]
  const pw = W - L - R
  const ph = H - B - T
  const vals = verdier ?? fig.vals
  const ticks: number[] = []
  for (let v = 0; v <= fig.ymax; v += fig.step) ticks.push(v)
  const bw = pw / fig.cats.length
  return (
    <Papir label={tittel ?? fig.title}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} style={{ maxWidth: '100%', height: 'auto' }} role="img" aria-label={`${tittel ?? fig.title ?? 'Søylediagram'}: ${fig.cats.map((c, i) => `${c} ${vals[i] ?? 0}`).join(', ')}`}>
        {ticks.map((v) => {
          const yy = T + ph - (v / fig.ymax) * ph
          return (
            <g key={v}>
              <line x1={L} y1={yy} x2={W - R} y2={yy} stroke={v ? PAL.linje : PAL.blekk} strokeWidth={v ? 1 : 2} />
              <text x={L - 7} y={yy + 4} fontSize="12" textAnchor="end" fontFamily={FONT} fill={PAL.blekk}>
                {v}
              </text>
            </g>
          )
        })}
        <line x1={L} y1={T} x2={L} y2={T + ph} stroke={PAL.blekk} strokeWidth="2" />
        {fig.cats.map((c, i) => {
          const cx = L + bw * (i + 0.5)
          const v = vals[i]
          const h = v == null ? 0 : Math.max(0, Math.min(fig.ymax, v)) / fig.ymax * ph
          return (
            <g key={c}>
              <text x={cx} y={T + ph + 19} fontSize="12.5" textAnchor="middle" fontFamily={FONT} fill={PAL.blekk}>
                {c}
              </text>
              {v != null && v > 0 && (
                <>
                  <rect x={cx - bw * 0.3} y={T + ph - h} width={bw * 0.6} height={h} fill={PAL.petrol} rx="3" />
                  <text x={cx} y={T + ph - h - 5} fontSize="12" fontWeight="600" textAnchor="middle" fontFamily={FONT} fill={PAL.blekk}>
                    {v}
                  </text>
                </>
              )}
            </g>
          )
        })}
        {fig.unit && (
          <text x="4" y="12" fontSize="12" fontFamily={FONT} fill={PAL.dempet}>
            {fig.unit}
          </text>
        )}
      </svg>
    </Papir>
  )
}

export function Linje({ fig }: { fig: Extract<Figur, { kind: 'line' }> }) {
  const W = 600
  const H = 205
  const [L, B, T, R] = [46, 36, 24, 14]
  const pw = W - L - R
  const ph = H - B - T
  const Y = (v: number) => T + ph - ((v - fig.ymin) / (fig.ymax - fig.ymin)) * ph
  const xs = fig.cats.map((_, i) => L + (pw * (i + 0.5)) / fig.cats.length)
  const ticks: number[] = []
  for (let v = fig.ymin; v <= fig.ymax; v += fig.step) ticks.push(v)
  return (
    <Papir label={fig.title}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} style={{ maxWidth: '100%', height: 'auto' }} role="img" aria-label={`${fig.title ?? 'Linjediagram'}: ${fig.cats.map((c, i) => `${c} ${fig.vals[i]}`).join(', ')}`}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} y1={Y(v)} x2={W - R} y2={Y(v)} stroke={PAL.linje} strokeWidth="1" />
            <text x={L - 7} y={Y(v) + 4} fontSize="12" textAnchor="end" fontFamily={FONT} fill={PAL.blekk}>
              {num(v)}
            </text>
          </g>
        ))}
        {fig.ymin < 0 && fig.ymax > 0 && <line x1={L} y1={Y(0)} x2={W - R} y2={Y(0)} stroke={PAL.blekk} strokeWidth="2" />}
        {fig.cats.map((c, i) => (
          <text key={c} x={xs[i]} y={T + ph + 20} fontSize="12.5" textAnchor="middle" fontFamily={FONT} fill={PAL.blekk}>
            {c}
          </text>
        ))}
        <polyline points={fig.vals.map((v, i) => `${xs[i]},${Y(v)}`).join(' ')} fill="none" stroke={PAL.korall} strokeWidth="3" strokeLinejoin="round" />
        {fig.vals.map((v, i) => (
          <circle key={i} cx={xs[i]} cy={Y(v)} r="4.5" fill={PAL.korall} stroke="#fff" strokeWidth="1.5" />
        ))}
        {fig.unit && (
          <text x="4" y="12" fontSize="12" fontFamily={FONT} fill={PAL.dempet}>
            {fig.unit}
          </text>
        )}
      </svg>
    </Papir>
  )
}

export function Sektor({ fig }: { fig: Extract<Figur, { kind: 'pie' }> }) {
  const size = 190
  const tot = fig.vals.reduce((a, b) => a + b, 0)
  const r = size / 2 - 6
  const c = size / 2
  let a0 = -Math.PI / 2
  return (
    <Papir label={fig.title}>
      <svg viewBox={`0 0 ${size + 260} ${size}`} width={size + 260} style={{ maxWidth: '100%', height: 'auto' }} role="img" aria-label={`${fig.title ?? 'Sektordiagram'}: ${fig.cats.join(', ')}`}>
        {fig.vals.map((v, i) => {
          const a1 = a0 + (2 * Math.PI * v) / tot
          const d = `M${c} ${c} L${c + r * Math.cos(a0)} ${c + r * Math.sin(a0)} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${c + r * Math.cos(a1)} ${c + r * Math.sin(a1)}z`
          a0 = a1
          return <path key={i} d={d} fill={kolonner[i % kolonner.length]} stroke="#fff" strokeWidth="2.5" />
        })}
        {fig.cats.map((cat, i) => (
          <g key={cat}>
            <rect x={size + 16} y={26 + i * 34} width="22" height="22" rx="4" fill={kolonner[i % kolonner.length]} />
            <text x={size + 46} y={43 + i * 34} fontSize="14" fontFamily={FONT} fill={PAL.blekk}>
              {cat}
            </text>
          </g>
        ))}
      </svg>
    </Papir>
  )
}

// ---------- Rutenett med 100 ruter

export function Hundrerutenett({ fylt, celle = 15, etikett }: { fylt: number; celle?: number; etikett: string }) {
  const s = celle * 10
  return (
    <svg viewBox={`0 0 ${s + 2} ${s + 2}`} width={s + 2} style={{ maxWidth: '100%', height: 'auto' }} role="img" aria-label={`${etikett}: ${fylt} av 100 ruter er farget`}>
      {Array.from({ length: 100 }, (_, i) => (
        <rect key={i} x={1 + (i % 10) * celle} y={1 + Math.floor(i / 10) * celle} width={celle} height={celle} fill={i < fylt ? PAL.petrol : '#fff'} stroke={PAL.blekk} strokeWidth=".9" />
      ))}
      <rect x="1" y="1" width={s} height={s} fill="none" stroke={PAL.blekk} strokeWidth="2" />
    </svg>
  )
}

export const FARGER_RUTENETT = [
  { navn: 'hvit', fyll: '#ffffff' },
  { navn: 'blå', fyll: PAL.petrol },
  { navn: 'korall', fyll: PAL.korall },
  { navn: 'gul', fyll: PAL.sennep },
]

/** Fargelegg rutenettet: trykk på en rute for å bytte farge (hvit → blå → korall → gul). Lagres som en tekst med 100 tall. */
export function FargeRutenett({ verdi, onEndre, celle = 26 }: { verdi: string; onEndre: (v: string) => void; celle?: number }) {
  const v = verdi.padEnd(100, '0').slice(0, 100)
  const [maks, setMaks] = useState(false)
  const s = celle * 10
  const tell = FARGER_RUTENETT.map((_, k) => [...v].filter((c) => c === String(k)).length)
  const nyFarge = (i: number) => onEndre(v.slice(0, i) + String((Number(v[i]) + 1) % FARGER_RUTENETT.length) + v.slice(i + 1))
  return (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
      <Papir>
        <svg viewBox={`0 0 ${s + 2} ${s + 2}`} width={s + 2} style={{ maxWidth: '100%', height: 'auto' }} role="group" aria-label="Rutenett med 100 ruter. Trykk på en rute for å bytte farge.">
          {Array.from({ length: 100 }, (_, i) => (
            <rect
              key={i}
              x={1 + (i % 10) * celle}
              y={1 + Math.floor(i / 10) * celle}
              width={celle}
              height={celle}
              fill={FARGER_RUTENETT[Number(v[i])].fyll}
              stroke={PAL.blekk}
              strokeWidth=".9"
              style={{ cursor: 'pointer' }}
              onClick={() => nyFarge(i)}
            />
          ))}
          <rect x="1" y="1" width={s} height={s} fill="none" stroke={PAL.blekk} strokeWidth="2" pointerEvents="none" />
        </svg>
      </Papir>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '.95rem' }}>
        {FARGER_RUTENETT.map((f, k) => (
          <span key={f.navn} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <i style={{ width: 18, height: 18, borderRadius: 4, background: f.fyll, border: '1.5px solid #fff', display: 'inline-block' }} />
            {f.navn}: <strong>{tell[k]}</strong> ruter
          </span>
        ))}
        <button type="button" style={trykk} onClick={() => onEndre('')} aria-pressed={maks} onFocus={() => setMaks(false)}>
          Fjern all farge
        </button>
      </div>
    </div>
  )
}

// ---------- Strekmerking, tabell og skålvekt

export function Strekmerking({ cats, vals }: { cats: string[]; vals: number[] }) {
  return (
    <Papir style={{ justifyContent: 'flex-start' }} label="Strekmerking">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 220 }}>
        {cats.map((c, i) => {
          const full = Math.floor(vals[i] / 5)
          const rest = vals[i] % 5
          const w = full * 36 + rest * 7 + 8
          return (
            <div key={c} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 34 }}>
              <span style={{ width: 70, fontSize: '.95rem' }}>{c}</span>
              <svg width={w} height="28" viewBox={`0 0 ${w} 28`} role="img" aria-label={`${vals[i]} streker`}>
                {Array.from({ length: full }, (_, g) => (
                  <g key={g}>
                    {[0, 1, 2, 3].map((k) => (
                      <line key={k} x1={g * 36 + 4 + k * 7} y1="3" x2={g * 36 + 4 + k * 7} y2="25" stroke={PAL.blekk} strokeWidth="2.2" />
                    ))}
                    <line x1={g * 36} y1="21" x2={g * 36 + 33} y2="6" stroke={PAL.korall} strokeWidth="2.2" />
                  </g>
                ))}
                {Array.from({ length: rest }, (_, k) => (
                  <line key={k} x1={full * 36 + 4 + k * 7} y1="3" x2={full * 36 + 4 + k * 7} y2="25" stroke={PAL.blekk} strokeWidth="2.2" />
                ))}
              </svg>
            </div>
          )
        })}
      </div>
    </Papir>
  )
}

export function Datatabell({ head, rows }: { head: string[]; rows: string[][] }) {
  const celle: CSSProperties = { border: `1.5px solid ${PAL.linje}`, padding: '6px 14px', textAlign: 'left' }
  return (
    <Papir style={{ justifyContent: 'flex-start' }}>
      <table style={{ borderCollapse: 'collapse', fontSize: '.95rem' }}>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} style={{ ...celle, background: PAL.petrol_l }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} style={celle}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Papir>
  )
}

export function Skaalvekt({ lhs, rhs }: { lhs: string; rhs: string }) {
  const id = useId()
  const t = (e: string) => visE(e, true).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  const [L, R] = [t(lhs), t(rhs)]
  const W = 250
  return (
    <Papir style={{ width: 'fit-content' }}>
      <svg viewBox={`0 0 ${W} 112`} width={W} role="img" aria-labelledby={id}>
        <title id={id}>{`Skålvekt: ${L} er lik ${R}`}</title>
        <rect x={W / 2 - 5} y="22" width="10" height="72" fill={PAL.blekk} />
        <rect x={W / 2 - 40} y="92" width="80" height="9" rx="4" fill={PAL.blekk} />
        <rect x="12" y="20" width={W - 24} height="7" rx="3" fill={PAL.blekk} />
        <path d={`M30 27 L14 68 M30 27 L78 68 M${W - 30} 27 L${W - 14} 68 M${W - 30} 27 L${W - 78} 68`} stroke={PAL.blekk} strokeWidth="2" fill="none" />
        <rect x="8" y="66" width="76" height="8" rx="4" fill={PAL.petrol} />
        <rect x={W - 84} y="66" width="76" height="8" rx="4" fill={PAL.korall} />
        <rect x="14" y="40" width="64" height="24" rx="6" fill="#fff" stroke={PAL.blekk} strokeWidth="2" />
        <rect x={W - 78} y="40" width="64" height="24" rx="6" fill="#fff" stroke={PAL.blekk} strokeWidth="2" />
        <text x="46" y="57" textAnchor="middle" fontFamily={FONT} fontWeight="600" fontSize="15" fill={PAL.blekk}>
          {L}
        </text>
        <text x={W - 46} y="57" textAnchor="middle" fontFamily={FONT} fontWeight="600" fontSize="15" fill={PAL.blekk}>
          {R}
        </text>
      </svg>
    </Papir>
  )
}

/** Figuren som hører til en oppgave (der den ikke er et svarfelt). */
export function Figuren({ fig }: { fig: Figur }) {
  switch (fig.kind) {
    case 'bar':
      return fig.empty ? null : <Soyler fig={fig} />
    case 'line':
      return <Linje fig={fig} />
    case 'pie':
      return <Sektor fig={fig} />
    case 'grids':
      return (
        <Papir>
          <div style={{ display: 'flex', gap: 22, flexWrap: 'wrap', justifyContent: 'space-around', width: '100%' }}>
            {fig.shaded.map((k, i) => (
              <figure key={i} style={{ margin: 0, textAlign: 'center' }}>
                <Hundrerutenett fylt={k} etikett={`Rutenett ${'ABCDEFGH'[i]}`} />
                <figcaption style={{ fontWeight: 700 }}>{'ABCDEFGH'[i]}</figcaption>
              </figure>
            ))}
          </div>
        </Papir>
      )
    case 'tally':
      return <Strekmerking cats={fig.cats} vals={fig.vals} />
    case 'datatable':
      return <Datatabell head={fig.head} rows={fig.rows} />
    case 'grid_blank':
      return null
  }
}
