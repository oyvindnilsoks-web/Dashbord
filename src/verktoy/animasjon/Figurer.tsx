// Tegner strekfigurer som SVG oppå lerretet. Med `ledd` vises håndtak eleven kan dra i:
// rødt i hoften flytter hele figuren, de andre roterer et bein.
import type { CSSProperties } from 'react'
import { HODE_RADIUS, SKJELETT, leddPosisjoner, type Strekfigur } from '../../features/animasjon/strekfigur'
import { B, H } from './tegning'

export function FigurSvg({ f, ledd, valgt }: { f: Strekfigur; ledd?: boolean; valgt?: boolean }) {
  const p = leddPosisjoner(f)
  const w = f.tykkelse * Math.max(0.6, f.storrelse)
  const r = HODE_RADIUS * f.storrelse
  return (
    <g>
      {SKJELETT.filter((b) => b.id !== 'hode').map((b) => (
        <line key={b.id} x1={p.start[b.id].x} y1={p.start[b.id].y} x2={p.slutt[b.id].x} y2={p.slutt[b.id].y} stroke={f.farge} strokeWidth={w} strokeLinecap="round" />
      ))}
      <line x1={p.start.hode.x} y1={p.start.hode.y} x2={p.slutt.hode.x} y2={p.slutt.hode.y} stroke={f.farge} strokeWidth={w} strokeLinecap="round" />
      <circle cx={p.slutt.hode.x} cy={p.slutt.hode.y} r={r} fill={f.farge} />
      {ledd && (
        <>
          {SKJELETT.map((b) => (
            <circle key={b.id} cx={p.slutt[b.id].x} cy={p.slutt[b.id].y} r={7} fill={valgt ? '#ffb300' : '#ffd54f'} stroke="#7a5a00" strokeWidth={1.5} />
          ))}
          <circle cx={p.hofte.x} cy={p.hofte.y} r={9} fill="#e53935" stroke="#fff" strokeWidth={2} />
        </>
      )}
    </g>
  )
}

export default function Figurer({ figurer, ledd, valgt, stil }: { figurer: Strekfigur[]; ledd?: boolean; valgt?: string | null; stil?: CSSProperties }) {
  if (!figurer.length) return null
  return (
    <svg viewBox={`0 0 ${B} ${H}`} preserveAspectRatio="none" aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', ...stil }}>
      {figurer.map((f) => (
        <FigurSvg key={f.id} f={f} ledd={ledd} valgt={valgt === f.id} />
      ))}
    </svg>
  )
}
