// Tegnehjelpere for animasjonsstudioet som trenger et lerret (canvas): bakgrunnsmaler,
// spray, former, stempler og innlesing av bilder. Ren logikk ligger i features/animasjon.

import { HODE_RADIUS, SKJELETT, leddPosisjoner, type Strekfigur } from '../../features/animasjon/strekfigur'

export const B = 640
export const H = 480

export type Form = 'linje' | 'rektangel' | 'ellipse'

export const STEMPLER = ['⭐', '❤️', '🌸', '🌳', '🏠', '☀️', '☁️', '🌙', '🐶', '🐱', '🐟', '🦋', '🚗', '🚀', '⚽', '🎈', '👀', '👄', '💥', '💧']

export function lastBilde(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    if (!src) return ok(null)
    const img = new Image()
    img.onload = () => ok(img)
    img.onerror = () => ok(null)
    img.src = src
  })
}

/** Spraymaling: tilfeldige prikker innenfor en sirkel. */
export function spray(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, farge: string) {
  ctx.fillStyle = farge
  const antall = Math.max(6, Math.round(radius * 1.2))
  for (let i = 0; i < antall; i++) {
    const v = Math.random() * Math.PI * 2
    const r = Math.sqrt(Math.random()) * radius
    ctx.fillRect(x + Math.cos(v) * r, y + Math.sin(v) * r, 1.4, 1.4)
  }
}

export function tegnForm(ctx: CanvasRenderingContext2D, form: Form, x0: number, y0: number, x1: number, y1: number, fyllt: boolean) {
  ctx.beginPath()
  if (form === 'linje') {
    ctx.moveTo(x0, y0)
    ctx.lineTo(x1, y1)
    ctx.stroke()
    return
  }
  if (form === 'rektangel') ctx.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0))
  else ctx.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, 0, 0, Math.PI * 2)
  if (fyllt) ctx.fill()
  else ctx.stroke()
}

export function stempel(ctx: CanvasRenderingContext2D, tegn: string, x: number, y: number, storrelse: number) {
  ctx.font = `${storrelse}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(tegn, x, y)
}

export interface Bakgrunnsmal {
  id: string
  navn: string
  tegn: (ctx: CanvasRenderingContext2D) => void
}

const gradient = (ctx: CanvasRenderingContext2D, y0: number, y1: number, fra: string, til: string) => {
  const g = ctx.createLinearGradient(0, y0, 0, y1)
  g.addColorStop(0, fra)
  g.addColorStop(1, til)
  return g
}

/** Ferdige bakgrunner elevene kan starte med (og tegne videre på). */
export const BAKGRUNNSMALER: Bakgrunnsmal[] = [
  {
    id: 'eng',
    navn: 'Eng',
    tegn: (ctx) => {
      ctx.fillStyle = gradient(ctx, 0, 340, '#8fd3ff', '#e6f6ff')
      ctx.fillRect(0, 0, B, H)
      ctx.fillStyle = '#ffd54f'
      ctx.beginPath()
      ctx.arc(540, 80, 42, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      for (const [x, y] of [[120, 90], [300, 60]]) {
        ctx.beginPath()
        ctx.ellipse(x, y, 50, 20, 0, 0, Math.PI * 2)
        ctx.ellipse(x + 35, y - 12, 30, 18, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = gradient(ctx, 330, H, '#7cc75a', '#3f8f34')
      ctx.beginPath()
      ctx.moveTo(0, 350)
      ctx.quadraticCurveTo(200, 300, 400, 345)
      ctx.quadraticCurveTo(540, 370, B, 330)
      ctx.lineTo(B, H)
      ctx.lineTo(0, H)
      ctx.fill()
    },
  },
  {
    id: 'natt',
    navn: 'Natt',
    tegn: (ctx) => {
      ctx.fillStyle = gradient(ctx, 0, H, '#0b1a3a', '#24305e')
      ctx.fillRect(0, 0, B, H)
      ctx.fillStyle = '#ffffff'
      let s = 11
      const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
      for (let i = 0; i < 70; i++) ctx.fillRect(r() * B, r() * 330, 2, 2)
      ctx.fillStyle = '#fff4c2'
      ctx.beginPath()
      ctx.arc(520, 90, 40, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#24305e'
      ctx.beginPath()
      ctx.arc(538, 78, 36, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#16213f'
      ctx.fillRect(0, 380, B, 100)
    },
  },
  {
    id: 'hav',
    navn: 'Hav',
    tegn: (ctx) => {
      ctx.fillStyle = gradient(ctx, 0, 220, '#9ad9ff', '#d9f2ff')
      ctx.fillRect(0, 0, B, 220)
      ctx.fillStyle = gradient(ctx, 220, H, '#2a8fd6', '#0d4f8b')
      ctx.fillRect(0, 220, B, H - 220)
      ctx.strokeStyle = 'rgba(255,255,255,.6)'
      ctx.lineWidth = 3
      for (let y = 250; y < H; y += 45) {
        ctx.beginPath()
        for (let x = 0; x <= B; x += 40) ctx.quadraticCurveTo(x + 10, y - 8, x + 20, y), ctx.quadraticCurveTo(x + 30, y + 8, x + 40, y)
        ctx.stroke()
      }
    },
  },
  {
    id: 'rom',
    navn: 'Rom',
    tegn: (ctx) => {
      ctx.fillStyle = '#f3e3c3'
      ctx.fillRect(0, 0, B, 340)
      ctx.fillStyle = '#b07a4a'
      ctx.fillRect(0, 340, B, 140)
      ctx.strokeStyle = '#94643b'
      ctx.lineWidth = 2
      for (let x = 0; x < B; x += 80) {
        ctx.beginPath()
        ctx.moveTo(x, 340)
        ctx.lineTo(x - 40, H)
        ctx.stroke()
      }
      ctx.fillStyle = '#9ad9ff'
      ctx.fillRect(420, 70, 150, 120)
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 8
      ctx.strokeRect(420, 70, 150, 120)
      ctx.beginPath()
      ctx.moveTo(495, 70)
      ctx.lineTo(495, 190)
      ctx.moveTo(420, 130)
      ctx.lineTo(570, 130)
      ctx.stroke()
    },
  },
  {
    id: 'verdensrom',
    navn: 'Verdensrom',
    tegn: (ctx) => {
      ctx.fillStyle = '#05060f'
      ctx.fillRect(0, 0, B, H)
      let s = 5
      const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
      for (let i = 0; i < 120; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.6})`
        ctx.fillRect(r() * B, r() * H, 2, 2)
      }
      ctx.fillStyle = '#e0714a'
      ctx.beginPath()
      ctx.arc(110, 380, 70, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#f6c08a'
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.ellipse(110, 380, 110, 22, -0.3, 0, Math.PI * 2)
      ctx.stroke()
    },
  },
  {
    id: 'rutearkk',
    navn: 'Ruteark',
    tegn: (ctx) => {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, B, H)
      ctx.strokeStyle = '#d6e4f0'
      ctx.lineWidth = 1
      for (let x = 0; x <= B; x += 20) {
        ctx.beginPath()
        ctx.moveTo(x + 0.5, 0)
        ctx.lineTo(x + 0.5, H)
        ctx.stroke()
      }
      for (let y = 0; y <= H; y += 20) {
        ctx.beginPath()
        ctx.moveTo(0, y + 0.5)
        ctx.lineTo(B, y + 0.5)
        ctx.stroke()
      }
    },
  },
]

export function malTilBilde(mal: Bakgrunnsmal): string {
  const c = document.createElement('canvas')
  c.width = B
  c.height = H
  mal.tegn(c.getContext('2d')!)
  return c.toDataURL('image/jpeg', 0.9)
}

/** Leser et bilde fra elevens maskin og beskjærer det til lerretet (dekker hele flaten). */
export async function bildeTilBakgrunn(fil: File): Promise<string> {
  const url = URL.createObjectURL(fil)
  try {
    const img = await lastBilde(url)
    if (!img) throw new Error('Kunne ikke lese bildet')
    const c = document.createElement('canvas')
    c.width = B
    c.height = H
    const ctx = c.getContext('2d')!
    const skala = Math.max(B / img.width, H / img.height)
    const w = img.width * skala
    const h = img.height * skala
    ctx.drawImage(img, (B - w) / 2, (H - h) / 2, w, h)
    return c.toDataURL('image/jpeg', 0.85)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Tegner strekfigurer på et lerret (til GIF). `skala` er lerretets bredde / 640. */
export function tegnFigurer(ctx: CanvasRenderingContext2D, figurer: Strekfigur[], skala = 1) {
  ctx.save()
  ctx.scale(skala, skala)
  ctx.lineCap = 'round'
  for (const f of figurer) {
    const p = leddPosisjoner(f)
    ctx.strokeStyle = f.farge
    ctx.fillStyle = f.farge
    ctx.lineWidth = f.tykkelse * Math.max(0.6, f.storrelse)
    for (const b of SKJELETT) {
      ctx.beginPath()
      ctx.moveTo(p.start[b.id].x, p.start[b.id].y)
      ctx.lineTo(p.slutt[b.id].x, p.slutt[b.id].y)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.arc(p.slutt.hode.x, p.slutt.hode.y, HODE_RADIUS * f.storrelse, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}
