import type { CSSProperties } from 'react'

export const glass: CSSProperties = {
  background: 'var(--color-glass)',
  border: '1px solid var(--color-glass-kant)',
  backdropFilter: 'blur(18px)',
}

export const panel: CSSProperties = {
  ...glass,
  borderRadius: 20,
  padding: 20,
}

export const knapp: CSSProperties = {
  all: 'unset',
  boxSizing: 'border-box',
  cursor: 'pointer',
  padding: '10px 16px',
  borderRadius: 12,
  fontWeight: 600,
  fontSize: '.95rem',
  background: 'var(--color-glass)',
  border: '1px solid var(--color-glass-kant)',
  color: 'var(--color-tekst)',
  textDecoration: 'none',
  textAlign: 'center',
}

export const primar: CSSProperties = {
  ...knapp,
  background: 'var(--color-tekst)',
  color: 'var(--color-bakgrunn)',
  border: '1px solid var(--color-tekst)',
}

export const etikett: CSSProperties = {
  font: '500 .68rem/1 var(--font-mono)',
  letterSpacing: '.1em',
  textTransform: 'uppercase',
  color: 'var(--color-svak)',
}

export const felt: CSSProperties = {
  font: 'inherit',
  color: 'var(--color-tekst)',
  background: 'rgba(0,0,0,.25)',
  border: '1px solid var(--color-glass-kant)',
  borderRadius: 12,
  padding: '10px 12px',
  width: '100%',
}
