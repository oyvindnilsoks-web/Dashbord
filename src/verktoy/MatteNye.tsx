// Regning med oppstilling (arith), gangetabell (multable) og hjernetrim (finddiff, shapecount, oddone) i matteheftet.
import { useRef, useState } from 'react'
import { somTekstliste } from '../features/aktivitetshefte/tilstand'
import { PAL } from '../features/mattehefte/farger'
import { arithFasit, finnForskjell, forskjellSentre, GRUNNSCENE, medForskjeller, multableFelt, opTegn, SCENE_FARGER, type Element } from '../features/mattehefte/hjernetrim'
import type { Forskjell } from '../features/mattehefte/typer'
import { IGJEN, OK, inndata, Merke, rettStil, trykk } from './HefteGrunn'
import { BOKSTAVER } from '../features/mattehefte/retting'
import { bokstav, Chip, FasitSvar, Felt, kol, rad, tallHint, type Gruppe, type P } from './MatteFelles'
import { Html } from './MatteFigurer'

const sett1 = (s: string[], i: number, v: string) => s.map((x, k) => (k === i ? v : x))
const tall = (v: number) => String(v).replace('-', '−')

// ---------- Regning med oppstilling

export function Oppstilling({ o, sv, sett, r, vis, fasit }: P<Gruppe<'arith'>>) {
  const f = arithFasit(o)
  const s = somTekstliste(sv, f.length)
  if (o.mode === 'stack')
    return (
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${(o.w ?? 128) + 24}px, 1fr))`, gap: '18px 22px', justifyItems: 'start' }}>
        {o.items.map((it, i) => (
          <div key={i} style={{ width: o.w ?? 128, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={bokstav}>{BOKSTAVER[i]})</span>
            <div style={{ fontSize: '1.4rem', lineHeight: 1.3, fontVariantNumeric: 'tabular-nums' }}>
              <div style={{ textAlign: 'right', paddingRight: 4 }}>{tall(it.a)}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid var(--color-tekst)', paddingRight: 4 }}>
                <span>{opTegn(it.op)}</span>
                <span>{tall(it.b)}</span>
              </div>
            </div>
            <Felt verdi={s[i]} onChange={(v) => sett(sett1(s, i, v))} etikett={`Svar ${BOKSTAVER[i]}`} riktig={r[i]} vis={vis} bredde={(o.w ?? 128) + 20} hint={tallHint(s[i], f[i])} />
            {fasit && <FasitSvar a={f[i]} />}
          </div>
        ))}
      </div>
    )
  if (o.mode === 'gap')
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 270px), 1fr))', gap: '14px 28px' }}>
        {o.items.map((it, i) => {
          const felt = (
            <Felt key="felt" verdi={s[i]} onChange={(v) => sett(sett1(s, i, v))} etikett={`Tallet som mangler i ${BOKSTAVER[i]}`} riktig={r[i]} vis={vis} bredde={92} hint={tallHint(s[i], f[i])} />
          )
          const [a, b, c] = it.terms.map((x) => (x === null ? felt : <span key={String(x)}>{tall(x)}</span>))
          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ ...rad, fontSize: '1.15rem', gap: 8 }}>
                <span style={bokstav}>{BOKSTAVER[i]})</span>
                {a} <span>{opTegn(it.op)}</span> {b} <span>=</span> {c}
              </div>
              {fasit && <span style={{ marginLeft: 32 }}><FasitSvar a={f[i]} /></span>}
            </div>
          )
        })}
      </div>
    )
  let k = 0
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${o.rest ? 380 : 300}px), 1fr))`, gap: '16px 34px' }}>
      {o.items.map((it, i) => {
        const q = k++
        const rest = o.rest ? k++ : -1
        return (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ ...rad, fontSize: '1.15rem', gap: 8 }}>
              <span style={bokstav}>{BOKSTAVER[i]})</span>
              <span>
                {tall(it.a)} : {tall(it.b)} =
              </span>
              <Felt verdi={s[q]} onChange={(v) => sett(sett1(s, q, v))} etikett={`Svar ${BOKSTAVER[i]}`} riktig={r[q]} vis={vis} bredde={100} hint={tallHint(s[q], f[q])} />
              {o.rest && (
                <>
                  <span>rest</span>
                  <Felt verdi={s[rest]} onChange={(v) => sett(sett1(s, rest, v))} etikett={`Rest i ${BOKSTAVER[i]}`} riktig={r[rest]} vis={vis} bredde={70} hint={tallHint(s[rest], f[rest])} />
                </>
              )}
            </div>
            {fasit && <span style={{ marginLeft: 32 }}><FasitSvar a={o.rest ? `${f[q]} rest ${f[rest]}` : f[q]} /></span>}
          </div>
        )
      })}
    </div>
  )
}

// ---------- Gangetabell

export function Gangetabellen({ o, sv, sett, r, vis, fasit }: P<Gruppe<'multable'>>) {
  const felt = multableFelt(o)
  const s = somTekstliste(sv, felt.length)
  const idx = new Map(felt.map((x, n) => [`${x.i},${x.j}`, n]))
  const celle = { border: '1px solid var(--color-glass-kant)', padding: '4px 2px', textAlign: 'center' as const }
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ borderCollapse: 'collapse', margin: '0 auto', tableLayout: 'fixed', width: '100%', maxWidth: (o.cols.length + 1) * 72 }}>
        <thead>
          <tr>
            <th scope="col" style={{ ...celle, color: 'var(--color-dempet)' }}>·</th>
            {o.cols.map((c) => (
              <th key={c} scope="col" style={{ ...celle, background: 'var(--aksent-bunn)' }}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {o.rows.map((rv, i) => (
            <tr key={i}>
              <th scope="row" style={{ ...celle, background: 'var(--aksent-bunn)' }}>{rv}</th>
              {o.cols.map((c, j) => {
                const n = idx.get(`${i},${j}`)
                if (n === undefined) return <td key={j} style={{ ...celle, fontWeight: 600 }}>{rv * c}</td>
                return (
                  <td key={j} style={celle}>
                    <input
                      value={s[n]}
                      onChange={(e) => sett(sett1(s, n, e.target.value))}
                      inputMode="numeric"
                      autoComplete="off"
                      aria-label={`${rv} ganger ${c}`}
                      aria-invalid={vis && r[n] === false ? true : undefined}
                      style={{ ...inndata, width: '100%', minWidth: 0, boxSizing: 'border-box', padding: '6px 0', textAlign: 'center', ...rettStil(r[n], vis) }}
                    />
                    {fasit && <div style={{ color: 'var(--color-fasit)', fontSize: '.85rem', fontWeight: 700 }}>{rv * c}</div>}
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

// ---------- Finn de fem feilene

function SceneSvg({ E, marker, onTrykk, etikett }: { E: readonly Element[]; marker?: readonly (readonly [number, number])[]; onTrykk?: (x: number, y: number) => void; etikett: string }) {
  const svg = useRef<SVGSVGElement>(null)
  return (
    <svg
      ref={svg}
      viewBox="0 0 300 200"
      role={onTrykk ? 'application' : 'img'}
      aria-label={etikett}
      onClick={(e) => {
        if (!onTrykk) return
        const b = svg.current!.getBoundingClientRect()
        onTrykk(((e.clientX - b.left) / b.width) * 300, ((e.clientY - b.top) / b.height) * 200)
      }}
      style={{ width: '100%', height: 'auto', display: 'block', border: `2px solid ${PAL.blekk}`, borderRadius: 10, background: '#fff', cursor: onTrykk ? 'pointer' : undefined }}
    >
      {E.map((e) => {
        const f = SCENE_FARGER[e.f]
        return e.k === 'rect' ? (
          <rect key={e.id} x={e.x} y={e.y} width={e.w} height={e.h} fill={f} />
        ) : e.k === 'circle' ? (
          <circle key={e.id} cx={e.x} cy={e.y} r={e.r} fill={f} />
        ) : (
          <polygon key={e.id} points={e.pts!.map((p) => p.join(',')).join(' ')} fill={f} />
        )
      })}
      {marker?.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={15} fill="none" stroke={PAL.korall} strokeWidth={2.6} />
      ))}
    </svg>
  )
}

export function FinnFeil({ o, sv, sett, vis, fasit }: P<Gruppe<'finddiff'>>) {
  const s = somTekstliste(sv, o.diffs.length)
  const [melding, setMelding] = useState('')
  const B = medForskjeller(o.diffs)
  const sentre = forskjellSentre(o.diffs)
  const funnet = s.map((x) => x === '1')
  const antall = funnet.filter(Boolean).length
  const trykkB = (x: number, y: number) => {
    const i = finnForskjell(o.diffs, [x, y])
    if (i < 0) return setMelding('Her er det ingen forskjell. Se godt etter, og prøv et annet sted.')
    if (funnet[i]) return setMelding('Den forskjellen har du allerede funnet.')
    sett(sett1(s, i, '1'))
    setMelding(antall + 1 === o.diffs.length ? '' : 'Bra! Der var det en forskjell. Finn de andre.')
  }
  const merker = (fasit ? sentre : sentre.filter((_, i) => funnet[i])) as [number, number][]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <figure style={{ margin: 0, flex: '1 1 260px', maxWidth: 520 }}>
          <SceneSvg E={GRUNNSCENE} etikett="Bilde A" />
          <figcaption style={{ fontWeight: 700, textAlign: 'center' }}>Bilde A</figcaption>
        </figure>
        <figure style={{ margin: 0, flex: '1 1 260px', maxWidth: 520 }}>
          <SceneSvg E={B} marker={merker} onTrykk={trykkB} etikett="Bilde B. Trykk på forskjellene." />
          <figcaption style={{ fontWeight: 700, textAlign: 'center' }}>Bilde B: trykk på forskjellene</figcaption>
        </figure>
      </div>
      <div style={{ ...rad }}>
        <strong>{antall} av {o.diffs.length} forskjeller funnet</strong>
        <span role="status" style={{ color: antall === o.diffs.length ? OK : melding.startsWith('Her') || melding.startsWith('Den') ? IGJEN : 'var(--color-dempet)' }}>
          {antall === o.diffs.length ? 'Du fant alle fem! Veldig bra.' : melding || 'Trykk på det som er forskjellig i bilde B.'}
        </span>
        {vis && antall < o.diffs.length && <span style={{ color: IGJEN, fontWeight: 600 }}>Du mangler {o.diffs.length - antall}.</span>}
        <button type="button" style={trykk} disabled={antall === 0} onClick={() => (sett(o.diffs.map(() => '')), setMelding(''))}>
          Start på nytt
        </button>
      </div>
    </div>
  )
}

/** Fasit i lærervisningen: bilde B med forskjellene ringet rundt. */
export function FinnFeilFasit({ diffs }: { diffs: readonly Forskjell[] }) {
  return (
    <div style={{ maxWidth: 320 }}>
      <SceneSvg E={medForskjeller(diffs)} marker={forskjellSentre(diffs)} etikett="Bilde B med forskjellene ringet rundt" />
    </div>
  )
}

// ---------- Tell former

function FormSvg({ it }: { it: Gruppe<'shapecount'>['items'][number] }) {
  const cs = it.cs ?? 34
  const st = { stroke: PAL.blekk, strokeWidth: 2.2, strokeLinecap: 'round' as const, fill: 'none' }
  if (it.kind === 'fan') {
    const K = it.k!
    const W = K * cs * 1.2
    const H = cs * 3.2
    return (
      <svg viewBox={`0 0 ${W + 8} ${H + 8}`} width={W + 8} height={H + 8} role="img" aria-label={`Trekant delt med ${K - 1} streker fra toppen`} style={{ flex: 'none', background: '#fff', borderRadius: 8, maxWidth: '100%' }}>
        <polygon points={`${4 + W / 2},4 4,${H + 4} ${4 + W},${H + 4}`} {...st} fill={PAL.petrol_l} />
        {Array.from({ length: K - 1 }, (_, n) => (
          <line key={n} x1={4 + W / 2} y1={4} x2={4 + (W * (n + 1)) / K} y2={H + 4} {...st} />
        ))}
      </svg>
    )
  }
  const a = it.kind === 'grid' ? it.cols! : it.n!
  const b = it.kind === 'grid' ? it.rows! : it.n!
  return (
    <svg viewBox={`0 0 ${a * cs + 8} ${b * cs + 8}`} width={a * cs + 8} height={b * cs + 8} role="img" aria-label={`Rutenett med ${a} kolonner og ${b} rader`} style={{ flex: 'none', background: '#fff', borderRadius: 8, maxWidth: '100%' }}>
      {Array.from({ length: a + 1 }, (_, i) => (
        <line key={`v${i}`} x1={4 + i * cs} y1={4} x2={4 + i * cs} y2={4 + b * cs} {...st} />
      ))}
      {Array.from({ length: b + 1 }, (_, j) => (
        <line key={`h${j}`} x1={4} y1={4 + j * cs} x2={4 + a * cs} y2={4 + j * cs} {...st} />
      ))}
    </svg>
  )
}

export function TellFormer({ o, sv, sett, r, vis, fasit }: P<Gruppe<'shapecount'>>) {
  const s = somTekstliste(sv, o.items.length)
  return (
    <div style={kol}>
      {o.items.map((it, i) => (
        <div key={i} style={{ ...rad, alignItems: 'center', gap: 14 }}>
          <span style={bokstav}>{BOKSTAVER[i]})</span>
          <FormSvg it={it} />
          <div style={{ flex: '1 1 240px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Html h={it.q} />
            <div style={rad}>
              <strong>Svar:</strong>
              <Felt verdi={s[i]} onChange={(v) => sett(sett1(s, i, v))} etikett={`Antall i ${BOKSTAVER[i]}`} riktig={r[i]} vis={vis} bredde={100} hint={tallHint(s[i], String(it.ans))} />
              {fasit && <FasitSvar a={String(it.ans)} />}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ---------- Hvilket tall passer ikke?

export function HvilketPasserIkke({ o, sv, sett, r, vis, fasit }: P<Gruppe<'oddone'>>) {
  const s = somTekstliste(sv, o.items.length)
  return (
    <div style={kol}>
      {o.items.map((it, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={rad}>
            <span style={bokstav}>{BOKSTAVER[i]})</span>
            {it.nums.map((n) => (
              <Chip key={n} valgt={s[i] === String(n)} onClick={() => sett(sett1(s, i, s[i] === String(n) ? '' : String(n)))} status={vis && s[i] === String(n) ? r[i] : undefined} label={`Tallet ${n} passer ikke`}>
                <span style={{ fontSize: '1.1rem' }}>{tall(n)}</span>
              </Chip>
            ))}
            <Merke riktig={r[i]} vis={vis} />
          </div>
          <div style={{ ...rad, marginLeft: 32, color: 'var(--color-dempet)', fontSize: '.95rem' }}>
            <span>Trykk på tallet som ikke passer. Tenk på regelen de fire andre følger.</span>
            {fasit && <FasitSvar a={`${it.a} (${it.regel})`} />}
          </div>
        </div>
      ))}
    </div>
  )
}
