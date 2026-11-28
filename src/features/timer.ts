export function formaterTid(sekunder: number): string {
  const s = Math.max(0, Math.ceil(sekunder))
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

export type TimerFase = 'rolig' | 'snart' | 'ferdig'

/** Fargefasen: «snart» det siste minuttet (eller siste femtedel av korte nedtellinger). */
export function timerFase(igjen: number, total: number): TimerFase {
  if (igjen <= 0) return 'ferdig'
  return igjen <= Math.min(60, total / 5) ? 'snart' : 'rolig'
}
