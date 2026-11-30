import type { ReactNode } from 'react'
import { knapp } from './stil'

export default function VerktoySide({ tittel, verktoy, children }: { tittel: string; verktoy?: ReactNode; children: ReactNode }) {
  return (
    <main
      style={{
        maxWidth: 1100,
        margin: '0 auto',
        paddingBlock: 'calc(env(safe-area-inset-top, 0px) + 20px) 48px',
        paddingLeft: 'max(16px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(16px, env(safe-area-inset-right, 0px))',
        display: 'flex',
        flexDirection: 'column',
        gap: 24,
        minHeight: '100vh',
      }}
    >
      <header className="ikke-utskrift" style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <a href="#" style={{ ...knapp, padding: '8px 14px', minHeight: 44, display: 'inline-flex', alignItems: 'center' }} aria-label="Tilbake til Tavla">
          ← Tavla
        </a>
        <h1 style={{ margin: 0, font: '700 1.5rem/1.2 var(--font-display)', flex: 1 }}>{tittel}</h1>
        {verktoy}
      </header>
      {children}
    </main>
  )
}
