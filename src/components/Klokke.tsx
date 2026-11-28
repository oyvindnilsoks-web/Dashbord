import { useEffect, useState } from 'react'
import { hilsen } from '../features/apper'

export default function Klokke() {
  const [na, setNa] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNa(new Date()), 15_000)
    return () => clearInterval(t)
  }, [])
  const dato = na.toLocaleDateString('nb-NO', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <div>
      <div style={{ font: '700 clamp(2.6rem, 7vw, 4rem)/1 var(--font-display)', letterSpacing: '-0.03em' }}>
        {na.toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit' })}
      </div>
      <div style={{ color: 'var(--color-dempet)', marginTop: 8 }}>
        {hilsen(na.getHours())} · {dato}
      </div>
    </div>
  )
}
