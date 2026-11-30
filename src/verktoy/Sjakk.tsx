// Sjakk mot datamaskinen, ti nivåer. Motoren (features/sjakk/motor.ts) regner i en Web Worker.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Chess, type Square } from 'chess.js'
import { Chessboard } from 'react-chessboard'
import VerktoySide from '../components/VerktoySide'
import { etikett, knapp, panel, primar } from '../components/stil'
import { NIVAAER, VERDI, hentNivaa, hjelpPaaNivaa, type MotorTrekk } from '../features/sjakk/motor'
import { les, skriv } from '../lib/lagring'

type Farge = 'w' | 'b'
interface Lagret {
  pgn: string
  nivaa: number
  farge: Farge
}

const NOKKEL = 'tavla.sjakk'
const GLYF: Record<string, string> = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛' }

function lastSpill(pgn: string): Chess {
  const c = new Chess()
  try {
    if (pgn) c.loadPgn(pgn)
  } catch {
    /* ødelagt lagring: nytt spill */
  }
  return c
}

/** Brikker som er slått, per farge, og hvem som leder på materiell. */
function slagne(spill: Chess) {
  const start: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 }
  const igjen = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } } as Record<Farge, Record<string, number>>
  for (const rad of spill.board()) for (const f of rad) if (f && f.type !== 'k') igjen[f.color][f.type]++
  const tatt = (c: Farge) => Object.keys(start).flatMap((t) => Array(Math.max(0, start[t] - igjen[c][t])).fill(t) as string[])
  const verdi = (c: Farge) => Object.keys(start).reduce((s, t) => s + igjen[c][t] * VERDI[t as 'p'], 0)
  return { avHvit: tatt('b'), avSvart: tatt('w'), fordel: Math.round((verdi('w') - verdi('b')) / 100) }
}

export default function Sjakk() {
  const lagret = useMemo(() => les<Lagret | null>(NOKKEL, null), [])
  const spillRef = useRef<Chess>(lastSpill(lagret?.pgn ?? ''))
  const [fen, setFen] = useState(() => spillRef.current.fen())
  const [nivaa, setNivaa] = useState(() => hentNivaa(lagret?.nivaa ?? 3).nr)
  const [farge, setFarge] = useState<Farge>(lagret?.farge ?? 'w')
  const [snudd, setSnudd] = useState(false)
  const [valgt, setValgt] = useState<Square | null>(null)
  const [tenker, setTenker] = useState(false)
  const [bredde, setBredde] = useState(520)
  const brettRamme = useRef<HTMLDivElement>(null)
  const worker = useRef<Worker | null>(null)
  const forespørsel = useRef(0)
  const tipsForespørsel = useRef(0)
  const [tips, setTips] = useState<{ fen: string; trekk: MotorTrekk } | null>(null)

  const spill = spillRef.current
  const motorFarge: Farge = farge === 'w' ? 'b' : 'w'
  const hjelp = hjelpPaaNivaa(nivaa)

  // Brettet fyller rammen.
  useEffect(() => {
    const el = brettRamme.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setBredde(Math.floor(Math.min(e.contentRect.width, 640))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const w = new Worker(new URL('./sjakkMotorWorker.ts', import.meta.url), { type: 'module' })
    worker.current = w
    return () => w.terminate()
  }, [])

  // Lagre spillet, så det kan fortsettes senere på samme enhet.
  useEffect(() => skriv(NOKKEL, { pgn: spill.pgn(), nivaa, farge } satisfies Lagret), [fen, nivaa, farge, spill])

  // Motorens tur.
  useEffect(() => {
    if (spill.isGameOver() || spill.turn() !== motorFarge || !worker.current) return
    const id = ++forespørsel.current
    const startet = Date.now()
    setTenker(true)
    const w = worker.current
    const svar = (e: MessageEvent<{ id: number; type: string; trekk: MotorTrekk | null }>) => {
      if (e.data.type !== 'trekk' || e.data.id !== id) return
      w.removeEventListener('message', svar)
      // Litt «tenketid» også på de raske nivåene, så trekket ikke kommer brått.
      const vent = Math.max(0, 450 - (Date.now() - startet))
      window.setTimeout(() => {
        if (id !== forespørsel.current) return
        const t = e.data.trekk
        if (t) {
          try {
            spill.move({ from: t.from, to: t.to, promotion: t.promotion })
          } catch {
            /* stillingen endret seg (angre/nytt spill) */
          }
        }
        setTenker(false)
        setFen(spill.fen())
      }, vent)
    }
    w.addEventListener('message', svar)
    w.postMessage({ id, type: 'trekk', fen: spill.fen(), nivaa })
    return () => w.removeEventListener('message', svar)
  }, [fen, motorFarge, nivaa, spill])

  // Nivå 1: regn ut beste trekk for spilleren og vis det som en grønn pil.
  useEffect(() => {
    if (!hjelp.visBesteTrekk || spill.isGameOver() || spill.turn() !== farge || !worker.current) return
    const id = ++tipsForespørsel.current
    const w = worker.current
    const posisjon = spill.fen()
    const svar = (e: MessageEvent<{ id: number; type: string; trekk: MotorTrekk | null }>) => {
      if (e.data.type !== 'tips' || e.data.id !== id) return
      w.removeEventListener('message', svar)
      if (e.data.trekk) setTips({ fen: posisjon, trekk: e.data.trekk })
    }
    w.addEventListener('message', svar)
    w.postMessage({ id, type: 'tips', fen: posisjon, nivaa })
    return () => w.removeEventListener('message', svar)
  }, [fen, farge, hjelp.visBesteTrekk, nivaa, spill])

  function avbrytMotor() {
    forespørsel.current++
    setTenker(false)
  }

  function prøvTrekk(fra: Square, til: Square): boolean {
    if (tenker || spill.isGameOver() || spill.turn() !== farge) return false
    try {
      spill.move({ from: fra, to: til, promotion: 'q' })
    } catch {
      return false
    }
    setValgt(null)
    setFen(spill.fen())
    return true
  }

  function klikk(felt: Square) {
    if (valgt && prøvTrekk(valgt, felt)) return
    const brikke = spill.get(felt)
    setValgt(brikke && brikke.color === farge && spill.turn() === farge ? felt : null)
  }

  function nyttSpill(nyFarge: Farge = farge) {
    avbrytMotor()
    spillRef.current = new Chess()
    setFarge(nyFarge)
    setSnudd(false)
    setValgt(null)
    setFen(spillRef.current.fen())
  }

  function angre() {
    avbrytMotor()
    // Angre til det er spillerens tur igjen (motorens svar og spillerens trekk).
    spill.undo()
    if (spill.turn() !== farge) spill.undo()
    setValgt(null)
    setFen(spill.fen())
  }

  // ---- Utseende på feltene
  const historikk = spill.history({ verbose: true })
  const siste = historikk[historikk.length - 1]
  const feltStil: Record<string, CSSProperties> = {}
  if (siste) {
    feltStil[siste.from] = { background: 'rgba(242, 193, 78, .42)' }
    feltStil[siste.to] = { background: 'rgba(242, 193, 78, .55)' }
  }
  // Beste trekk (nivå 1): grønne felt og pil, bare så lenge stillingen er den tipset gjelder.
  const visTips = hjelp.visBesteTrekk && !tenker && tips && tips.fen === fen && spill.turn() === farge ? tips.trekk : null
  if (visTips) {
    feltStil[visTips.from] = { background: 'rgba(76, 175, 80, .5)' }
    feltStil[visTips.to] = { background: 'rgba(76, 175, 80, .6)' }
  }
  if (valgt) {
    feltStil[valgt] = { background: 'rgba(124, 196, 255, .55)' }
    // Mulige trekk vises som prikker bare på nivå 1–4.
    if (hjelp.visMuligeTrekk) for (const t of spill.moves({ square: valgt, verbose: true })) {
      feltStil[t.to] = {
        ...feltStil[t.to],
        background: t.captured
          ? 'radial-gradient(circle, transparent 58%, rgba(17,21,28,.38) 60%)'
          : 'radial-gradient(circle, rgba(17,21,28,.32) 22%, transparent 24%)',
        cursor: 'pointer',
      }
    }
  }
  if (spill.inCheck()) {
    const turn = spill.turn()
    for (const rad of spill.board()) {
      for (const f of rad) {
        if (f?.type === 'k' && f.color === turn) feltStil[f.square] = { background: 'radial-gradient(circle, rgba(255,80,80,.95) 0%, rgba(255,80,80,.5) 45%, transparent 75%)' }
      }
    }
  }

  // ---- Status
  let status = spill.turn() === farge ? 'Din tur' : 'Motstanderen tenker …'
  let statusFarge = 'var(--color-tekst)'
  if (spill.isCheckmate()) {
    const vant = spill.turn() !== farge
    status = vant ? 'Sjakk matt! Du vant 🎉' : 'Sjakk matt. Motstanderen vant'
    statusFarge = vant ? 'var(--color-live)' : '#ff8a80'
  } else if (spill.isStalemate()) status = 'Patt: uavgjort'
  else if (spill.isDraw()) status = 'Remis: uavgjort'
  else if (spill.inCheck()) {
    status = spill.turn() === farge ? 'Sjakk! Kongen din er truet' : 'Sjakk!'
    statusFarge = 'var(--color-dev)'
  }
  const { avHvit, avSvart, fordel } = slagne(spill)
  const mine = farge === 'w' ? avHvit : avSvart
  const deres = farge === 'w' ? avSvart : avHvit
  const minFordel = farge === 'w' ? fordel : -fordel
  const orientering = (snudd ? motorFarge : farge) === 'w' ? 'white' : 'black'
  const motstander = hentNivaa(nivaa)

  const trekkPar: string[][] = []
  const san = spill.history()
  for (let i = 0; i < san.length; i += 2) trekkPar.push([san[i], san[i + 1] ?? ''])

  const brikkerad = (liste: string[], pluss: number) => (
    <div style={{ minHeight: 26, display: 'flex', alignItems: 'center', gap: 2, fontSize: '1.25rem', color: 'var(--color-dempet)' }} aria-label="Brikker som er slått">
      {liste.map((t, i) => <span key={i}>{GLYF[t]}</span>)}
      {pluss > 0 && <span style={{ fontSize: '.85rem', marginLeft: 6, fontWeight: 700 }}>+{pluss}</span>}
    </div>
  )

  return (
    <VerktoySide tittel="Sjakk">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 24, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontWeight: 700 }}>
              {motstander.navn} <span style={{ color: 'var(--color-dempet)', fontWeight: 500 }}>· nivå {motstander.nr}</span>
            </span>
            {brikkerad(deres, -minFordel)}
          </div>
          <div ref={brettRamme} style={{ width: '100%', maxWidth: 640 }}>
            <Chessboard
              id="tavla-sjakk"
              position={fen}
              boardWidth={bredde}
              boardOrientation={orientering}
              onPieceDrop={(fra, til) => prøvTrekk(fra, til)}
              onSquareClick={(f) => klikk(f)}
              onPieceDragBegin={(_, f) => { if (spill.turn() === farge && !tenker) setValgt(f) }}
              onPieceDragEnd={() => setValgt(null)}
              customArrows={visTips ? [[visTips.from as Square, visTips.to as Square, 'rgba(56, 142, 60, .85)']] : []}
              areArrowsAllowed={false}
              isDraggablePiece={({ piece }) => !tenker && piece[0] === farge && spill.turn() === farge}
              autoPromoteToQueen
              animationDuration={220}
              customBoardStyle={{ borderRadius: '14px', boxShadow: '0 24px 60px -20px rgba(0,0,0,.75), 0 0 0 1px rgba(255,255,255,.08)' }}
              customLightSquareStyle={{ backgroundColor: '#e8dcc4' }}
              customDarkSquareStyle={{ backgroundColor: '#5f8a7a' }}
              customSquareStyles={feltStil}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontWeight: 700 }}>Du ({farge === 'w' ? 'hvit' : 'svart'})</span>
            {brikkerad(mine, minFordel)}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          <div role="status" aria-live="polite" style={{ ...panel, padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <span aria-hidden style={{ width: 14, height: 14, borderRadius: '50%', flex: 'none', background: spill.turn() === 'w' ? '#f3f0e6' : '#1b1f27', border: '2px solid var(--color-glass-kant)' }} />
            <span style={{ font: '700 1.15rem/1.3 var(--font-display)', color: statusFarge }}>{tenker ? 'Motstanderen tenker …' : status}</span>
          </div>

          <div style={{ ...panel, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span style={etikett}>Motstander</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
              {NIVAAER.map((n) => (
                <button
                  key={n.nr}
                  onClick={() => setNivaa(n.nr)}
                  aria-pressed={nivaa === n.nr}
                  title={`${n.navn}: ${n.beskrivelse}`}
                  style={{
                    ...knapp,
                    padding: '8px 0',
                    fontVariantNumeric: 'tabular-nums',
                    background: nivaa === n.nr ? `hsl(${150 - n.nr * 14} 60% 45%)` : 'var(--color-glass)',
                    color: nivaa === n.nr ? '#fff' : 'var(--color-tekst)',
                    borderColor: nivaa === n.nr ? 'transparent' : 'var(--color-glass-kant)',
                  }}
                >
                  {n.nr}
                </button>
              ))}
            </div>
            <div>
              <div style={{ fontWeight: 700 }}>{motstander.navn}</div>
              <div style={{ fontSize: '.9rem', color: 'var(--color-dempet)' }}>{motstander.beskrivelse}</div>
              {hjelp.visMuligeTrekk && (
                <div style={{ fontSize: '.85rem', color: 'var(--color-live)', marginTop: 6 }}>
                  Hjelp: trykk på en brikke for å se hvor den kan gå.
                  {hjelp.visBesteTrekk && ' Den grønne pilen viser beste trekk.'}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button style={primar} onClick={() => nyttSpill('w')}>Nytt spill som hvit</button>
            <button style={knapp} onClick={() => nyttSpill('b')}>… som svart</button>
            <button style={knapp} onClick={angre} disabled={historikk.length === 0}>Angre trekk</button>
            <button style={knapp} onClick={() => setSnudd((s) => !s)}>Snu brettet</button>
          </div>

          <div style={{ ...panel, padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={etikett}>Trekk</span>
            {trekkPar.length === 0 ? (
              <span style={{ color: 'var(--color-dempet)', fontSize: '.9rem' }}>
                Dra en brikke, eller trykk på brikken og så på feltet. Spillet lagres på denne enheten.
              </span>
            ) : (
              <ol style={{ margin: 0, padding: 0, listStyle: 'none', maxHeight: 220, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'auto 1fr 1fr', gap: '2px 12px', fontFamily: 'var(--font-mono)', fontSize: '.88rem' }}>
                {trekkPar.map(([h, s], i) => (
                  <li key={i} style={{ display: 'contents' }}>
                    <span style={{ color: 'var(--color-svak)' }}>{i + 1}.</span>
                    <span>{h}</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </VerktoySide>
  )
}
