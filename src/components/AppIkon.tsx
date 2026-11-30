import type { CSSProperties } from 'react'
import type { TavlaApp } from '../features/apper'

export function ikonBakgrunn(app: TavlaApp): CSSProperties {
  return { background: `linear-gradient(145deg, ${app.farge[0]}, ${app.farge[1]})` }
}

/** Ferdige ikonbilder (png/webp) fyller hele flisen; SVG-symboler legges på fargeovergangen. */
export function erBildeikon(ikon: string): boolean {
  return /\.(png|webp|jpe?g)$/i.test(ikon)
}

export function Ikon({ app, storrelse = 76 }: { app: TavlaApp; storrelse?: number }) {
  if (erBildeikon(app.ikon)) {
    return (
      <img
        className="app-ikon"
        src={app.ikon}
        alt=""
        width={storrelse}
        height={storrelse}
        loading="lazy"
        style={{
          width: storrelse,
          height: storrelse,
          borderRadius: storrelse * 0.24,
          objectFit: 'cover',
          flex: 'none',
          display: 'block',
          boxShadow: '0 10px 24px -10px rgba(0,0,0,.6)',
        }}
      />
    )
  }
  return (
    <span
      className="app-ikon"
      style={{
        ...ikonBakgrunn(app),
        width: storrelse,
        height: storrelse,
        borderRadius: storrelse * 0.29,
        display: 'grid',
        placeItems: 'center',
        position: 'relative',
        flex: 'none',
        boxShadow: '0 10px 24px -10px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.25)',
      }}
    >
      <img src={app.ikon} alt="" width={storrelse / 2} height={storrelse / 2} />
    </span>
  )
}

export default function AppIkon({ app, onVelg }: { app: TavlaApp; onVelg: (a: TavlaApp) => void }) {
  return (
    <button
      className="app-knapp"
      onClick={() => onVelg(app)}
      aria-label={`${app.navn} (${app.status === 'idea' ? 'idé' : app.status === 'dev' ? 'under arbeid' : 'i bruk'})`}
      style={{
        all: 'unset',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 9,
        textAlign: 'center',
        borderRadius: 20,
        padding: '6px 2px',
        opacity: app.status === 'idea' ? 0.78 : 1,
      }}
    >
      <span style={{ position: 'relative' }}>
        <Ikon app={app} />
        <span
          style={{
            position: 'absolute',
            top: -3,
            right: -3,
            width: 14,
            height: 14,
            borderRadius: '50%',
            border: '2px solid var(--color-bakgrunn)',
            background: `var(--color-${app.status})`,
          }}
        />
      </span>
      <span style={{ fontSize: '.88rem', fontWeight: 600, lineHeight: 1.2 }}>{app.navn}</span>
    </button>
  )
}
