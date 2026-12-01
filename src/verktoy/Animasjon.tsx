// Animasjonsstudio: tegn ramme for ramme, se forrige ramme svakt bak (løk), spill av,
// og last ned som animert GIF. Alt lagres bare på denne enheten.
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import VerktoySide from '../components/VerktoySide'
import { etikett, glass, knapp, primar } from '../components/stil'
import { TEGNEFARGER, hexTilRgb, lagGif, lagPalett, tilIndekser } from '../features/animasjon/gif'
import { flomfyll } from '../features/animasjon/fyll'
import {
  MAKS_FPS,
  MAKS_RAMMER,
  MIN_FPS,
  flytt,
  forsinkelseCs,
  leggTil,
  nyttProsjekt,
  rensProsjekt,
  slett,
  type Prosjekt,
} from '../features/animasjon/rammer'

const B = 640
const H = 480
const NOKKEL = 'tavla.animasjon'
const TYKKELSER = [3, 8, 18]
type Verktoy = 'blyant' | 'viskelaer' | 'fyll'

function lesProsjekt(): Prosjekt {
  try {
    return rensProsjekt(JSON.parse(localStorage.getItem(NOKKEL) ?? 'null'))
  } catch {
    return nyttProsjekt()
  }
}

function lastBilde(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    if (!src) return ok(null)
    const img = new Image()
    img.onload = () => ok(img)
    img.onerror = () => ok(null)
    img.src = src
  })
}

export default function Animasjon() {
  const [prosjekt, setProsjekt] = useState<Prosjekt>(lesProsjekt)
  const [aktiv, setAktiv] = useState(0)
  const [verktoy, setVerktoy] = useState<Verktoy>('blyant')
  const [farge, setFarge] = useState(TEGNEFARGER[0])
  const [tykkelse, setTykkelse] = useState(TYKKELSER[1])
  const [lok, setLok] = useState(true)
  const [spiller, setSpiller] = useState(false)
  const [spillIndeks, setSpillIndeks] = useState(0)
  const [lagerGif, setLagerGif] = useState(false)
  const [melding, setMelding] = useState('')
  const [angreStabel, setAngreStabel] = useState<{ rammer: string[]; aktiv: number }[]>([])
  const [gjorOmStabel, setGjorOmStabel] = useState<{ rammer: string[]; aktiv: number }[]>([])
  const lerret = useRef<HTMLCanvasElement>(null)
  const tegner = useRef(false)
  const sistTegnet = useRef<string | null>(null)
  const { rammer, fps } = prosjekt

  // Lagre på enheten. Blir nettleseren full, sier vi fra i stedet for å miste arbeid i det stille.
  useEffect(() => {
    try {
      localStorage.setItem(NOKKEL, JSON.stringify(prosjekt))
      setMelding((m) => (m.startsWith('Nettleseren') ? '' : m))
    } catch {
      setMelding('Nettleseren har ikke mer plass. Last ned GIF-en nå, og slett noen rammer.')
    }
  }, [prosjekt])

  // Tegn aktiv ramme på lerretet når den byttes (eller endres av angre).
  useEffect(() => {
    const src = rammer[aktiv] ?? ''
    if (src === sistTegnet.current) return
    sistTegnet.current = src
    const ctx = lerret.current?.getContext('2d')
    if (!ctx) return
    let avbrutt = false
    lastBilde(src).then((img) => {
      if (avbrutt) return
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, B, H)
      if (img) ctx.drawImage(img, 0, 0)
    })
    return () => {
      avbrutt = true
    }
  }, [rammer, aktiv])

  // Avspilling
  useEffect(() => {
    if (!spiller) return
    setSpillIndeks(0)
    const t = setInterval(() => setSpillIndeks((i) => (i + 1) % rammer.length), 1000 / fps)
    return () => clearInterval(t)
  }, [spiller, fps, rammer.length])

  const endre = useCallback(
    (nye: string[], nyAktiv: number) => {
      setAngreStabel((s) => [...s.slice(-39), { rammer, aktiv }])
      setGjorOmStabel([])
      setProsjekt((p) => ({ ...p, rammer: nye }))
      setAktiv(nyAktiv)
    },
    [rammer, aktiv],
  )

  const angre = useCallback(() => {
    const forrige = angreStabel[angreStabel.length - 1]
    if (!forrige) return
    setGjorOmStabel((s) => [...s, { rammer, aktiv }])
    setAngreStabel((s) => s.slice(0, -1))
    setProsjekt((p) => ({ ...p, rammer: forrige.rammer }))
    setAktiv(forrige.aktiv)
  }, [angreStabel, rammer, aktiv])

  const gjorOm = useCallback(() => {
    const neste = gjorOmStabel[gjorOmStabel.length - 1]
    if (!neste) return
    setAngreStabel((s) => [...s, { rammer, aktiv }])
    setGjorOmStabel((s) => s.slice(0, -1))
    setProsjekt((p) => ({ ...p, rammer: neste.rammer }))
    setAktiv(neste.aktiv)
  }, [gjorOmStabel, rammer, aktiv])

  /** Lagrer det som står på lerretet i aktiv ramme. */
  function lagreLerret() {
    const c = lerret.current
    if (!c) return
    const data = c.toDataURL('image/png')
    sistTegnet.current = data
    const nye = [...rammer]
    nye[aktiv] = data
    endre(nye, aktiv)
  }

  function punkt(e: React.PointerEvent | PointerEvent) {
    const r = lerret.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * B, y: ((e.clientY - r.top) / r.height) * H }
  }

  function ned(e: React.PointerEvent<HTMLCanvasElement>) {
    if (spiller || e.button > 0) return
    const ctx = lerret.current!.getContext('2d')!
    const { x, y } = punkt(e)
    if (verktoy === 'fyll') {
      const bilde = ctx.getImageData(0, 0, B, H)
      const [r, g, b] = hexTilRgb(farge)
      if (flomfyll(bilde.data, B, H, x, y, [r, g, b, 255])) {
        ctx.putImageData(bilde, 0, 0)
        lagreLerret()
      }
      return
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    tegner.current = true
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = verktoy === 'viskelaer' ? tykkelse * 2 : tykkelse
    ctx.strokeStyle = farge
    ctx.fillStyle = farge
    ctx.globalCompositeOperation = verktoy === 'viskelaer' ? 'destination-out' : 'source-over'
    ctx.beginPath()
    ctx.arc(x, y, ctx.lineWidth / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  function flyttPen(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!tegner.current) return
    const ctx = lerret.current!.getContext('2d')!
    const hendelser = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent]
    for (const h of hendelser.length ? hendelser : [e.nativeEvent]) {
      const { x, y } = punkt(h)
      ctx.lineTo(x, y)
    }
    ctx.stroke()
    const { x, y } = punkt(e)
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  function opp() {
    if (!tegner.current) return
    tegner.current = false
    lagreLerret()
  }

  const rammeHandling = (r: { rammer: string[]; ny: number }) => {
    if (r.rammer !== rammer) endre(r.rammer, r.ny)
    else setAktiv(r.ny)
  }
  const nyRamme = (kopi: boolean) => {
    if (rammer.length >= MAKS_RAMMER) return setMelding(`Du kan ha opptil ${MAKS_RAMMER} rammer.`)
    rammeHandling(leggTil(rammer, aktiv, kopi ? rammer[aktiv] : ''))
  }

  function nyAnimasjon() {
    if (!confirm('Starte en ny animasjon? Den du har nå blir borte (last ned GIF-en først hvis du vil ta vare på den).')) return
    setSpiller(false)
    setAngreStabel([])
    setGjorOmStabel([])
    sistTegnet.current = null
    setProsjekt(nyttProsjekt())
    setAktiv(0)
  }

  async function lastNedGif() {
    setLagerGif(true)
    setMelding('')
    try {
      const bb = 480
      const hh = 360
      const c = document.createElement('canvas')
      c.width = bb
      c.height = hh
      const ctx = c.getContext('2d', { willReadFrequently: true })!
      const palett = lagPalett()
      const ut: Uint8Array[] = []
      for (const src of rammer) {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, bb, hh)
        const img = await lastBilde(src)
        if (img) ctx.drawImage(img, 0, 0, bb, hh)
        ut.push(tilIndekser(ctx.getImageData(0, 0, bb, hh).data, palett))
        await new Promise((r) => setTimeout(r)) // la siden puste mellom rammene
      }
      const gif = lagGif(ut, bb, hh, palett, forsinkelseCs(fps))
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([gif as BlobPart], { type: 'image/gif' }))
      a.download = 'min-animasjon.gif'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 5000)
      setMelding('GIF-en er lastet ned. Den ligger i Nedlastinger.')
    } catch {
      setMelding('Kunne ikke lage GIF-en. Prøv igjen.')
    } finally {
      setLagerGif(false)
    }
  }

  // Tastatur: Ctrl+Z / Ctrl+Y, piltaster bytter ramme, mellomrom spiller.
  useEffect(() => {
    const tast = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) gjorOm()
        else angre()
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        gjorOm()
      } else if (!mod && e.key === 'ArrowLeft') setAktiv((a) => Math.max(0, a - 1))
      else if (!mod && e.key === 'ArrowRight') setAktiv((a) => Math.min(rammer.length - 1, a + 1))
      else if (e.key === ' ' && e.target === document.body) {
        e.preventDefault()
        setSpiller((s) => !s)
      }
    }
    document.addEventListener('keydown', tast)
    return () => document.removeEventListener('keydown', tast)
  }, [angre, gjorOm, rammer.length])

  const visLok = lok && !spiller && aktiv > 0 && rammer[aktiv - 1]

  return (
    <VerktoySide
      tittel="Animasjonsstudio"
      verktoy={
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button style={knapp} onClick={nyAnimasjon}>
            Ny animasjon
          </button>
          <button style={primar} onClick={lastNedGif} disabled={lagerGif}>
            {lagerGif ? 'Lager GIF …' : 'Last ned GIF'}
          </button>
        </div>
      }
    >
      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        {/* Verktøy */}
        <aside aria-label="Tegneverktøy" style={{ ...glass, borderRadius: 20, padding: 16, display: 'flex', flexDirection: 'column', gap: 16, width: 'min(100%, 220px)', flex: '1 1 200px', maxWidth: 260 }}>
          <Gruppe tittel="Verktøy">
            <div style={{ display: 'flex', gap: 6 }}>
              <Valg aktiv={verktoy === 'blyant'} onKlikk={() => setVerktoy('blyant')} navn="Blyant">
                <path d="M4 20h4L19 9l-4-4L4 16z" />
              </Valg>
              <Valg aktiv={verktoy === 'viskelaer'} onKlikk={() => setVerktoy('viskelaer')} navn="Viskelær">
                <path d="m7 21-4-4 10-10 7 7-7 7zM10 21h11" />
              </Valg>
              <Valg aktiv={verktoy === 'fyll'} onKlikk={() => setVerktoy('fyll')} navn="Fyll">
                <path d="m19 11-8-8-8 8 8 8zM5 11h14M20 15s2 2.5 2 4a2 2 0 0 1-4 0c0-1.5 2-4 2-4z" />
              </Valg>
            </div>
          </Gruppe>
          <Gruppe tittel="Farge">
            <div role="radiogroup" aria-label="Farge" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
              {TEGNEFARGER.map((f) => (
                <button
                  key={f}
                  role="radio"
                  aria-checked={farge === f}
                  aria-label={`Farge ${f}`}
                  onClick={() => {
                    setFarge(f)
                    if (verktoy === 'viskelaer') setVerktoy('blyant')
                  }}
                  style={{ all: 'unset', cursor: 'pointer', aspectRatio: '1', borderRadius: '50%', background: f, outline: farge === f ? '3px solid var(--color-fokus)' : '1px solid rgba(255,255,255,.25)', outlineOffset: farge === f ? 2 : 0 }}
                />
              ))}
            </div>
          </Gruppe>
          <Gruppe tittel="Tykkelse">
            <div role="radiogroup" aria-label="Tykkelse" style={{ display: 'flex', gap: 6 }}>
              {TYKKELSER.map((t, i) => (
                <button
                  key={t}
                  role="radio"
                  aria-checked={tykkelse === t}
                  aria-label={['Tynn', 'Middels', 'Tykk'][i]}
                  onClick={() => setTykkelse(t)}
                  style={{ ...valgStil(tykkelse === t), flex: 1 }}
                >
                  <span style={{ width: t + 2, height: t + 2, borderRadius: '50%', background: 'currentColor' }} />
                </button>
              ))}
            </div>
          </Gruppe>
          <div style={{ display: 'flex', gap: 6 }}>
            <button style={{ ...knapp, flex: 1, padding: '8px 6px', opacity: angreStabel.length ? 1 : 0.5 }} onClick={angre} disabled={!angreStabel.length} title="Ctrl+Z">
              ↶ Angre
            </button>
            <button style={{ ...knapp, flex: 1, padding: '8px 6px', opacity: gjorOmStabel.length ? 1 : 0.5 }} onClick={gjorOm} disabled={!gjorOmStabel.length} title="Ctrl+Y">
              ↷ Gjør om
            </button>
          </div>
          <label style={{ display: 'flex', gap: 10, alignItems: 'center', cursor: 'pointer', fontSize: '.92rem' }}>
            <input type="checkbox" checked={lok} onChange={(e) => setLok(e.target.checked)} style={{ width: 20, height: 20 }} />
            Vis forrige ramme svakt (løk)
          </label>
        </aside>

        {/* Lerret og avspilling */}
        <div style={{ flex: '999 1 420px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ position: 'relative', width: '100%', maxWidth: 860, aspectRatio: `${B} / ${H}`, background: '#fff', borderRadius: 14, overflow: 'hidden', boxShadow: '0 24px 60px -20px rgba(0,0,0,.7)' }}>
            {visLok && <img src={rammer[aktiv - 1]} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.28, pointerEvents: 'none' }} />}
            <canvas
              ref={lerret}
              width={B}
              height={H}
              aria-label={`Tegneflate, ramme ${aktiv + 1} av ${rammer.length}`}
              onPointerDown={ned}
              onPointerMove={flyttPen}
              onPointerUp={opp}
              onPointerCancel={opp}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none', cursor: verktoy === 'fyll' ? 'cell' : 'crosshair', visibility: spiller ? 'hidden' : 'visible' }}
            />
            {spiller && rammer[spillIndeks] && <img src={rammer[spillIndeks]} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />}
            {spiller && (
              <span style={{ position: 'absolute', top: 10, left: 12, ...etikett, color: '#555' }}>
                Ramme {spillIndeks + 1} / {rammer.length}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <button style={{ ...primar, minWidth: 110 }} onClick={() => setSpiller((s) => !s)}>
              {spiller ? '■ Stopp' : '▶ Spill av'}
            </button>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 220px', fontSize: '.92rem' }}>
              Fart
              <input type="range" min={MIN_FPS} max={MAKS_FPS} value={fps} onChange={(e) => setProsjekt((p) => ({ ...p, fps: Number(e.target.value) }))} style={{ flex: 1 }} />
              <span style={{ fontVariantNumeric: 'tabular-nums', minWidth: 92 }}>{fps} bilder/sek</span>
            </label>
          </div>

          {melding && (
            <p role="status" style={{ margin: 0, padding: '10px 14px', borderRadius: 12, background: 'rgba(124,196,255,.14)', fontSize: '.92rem' }}>
              {melding}
            </p>
          )}
        </div>
      </div>

      {/* Tidslinje */}
      <section aria-label="Rammer" style={{ ...glass, borderRadius: 20, padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ ...etikett, marginRight: 'auto' }}>
            Ramme {aktiv + 1} av {rammer.length}
          </span>
          <button style={knapp} onClick={() => nyRamme(false)}>
            + Ny ramme
          </button>
          <button style={knapp} onClick={() => nyRamme(true)} title="Lag en kopi og endre litt: det er slik man animerer">
            ⧉ Kopier ramme
          </button>
          <button style={knapp} onClick={() => rammeHandling(flytt(rammer, aktiv, -1))} disabled={aktiv === 0} aria-label="Flytt rammen til venstre">
            ◀
          </button>
          <button style={knapp} onClick={() => rammeHandling(flytt(rammer, aktiv, 1))} disabled={aktiv === rammer.length - 1} aria-label="Flytt rammen til høyre">
            ▶
          </button>
          <button style={{ ...knapp, color: '#ffb4a8' }} onClick={() => rammeHandling(slett(rammer, aktiv))}>
            Slett ramme
          </button>
        </div>
        <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 6 }}>
          {rammer.map((r, i) => (
            <button
              key={i}
              onClick={() => {
                setSpiller(false)
                setAktiv(i)
              }}
              aria-label={`Ramme ${i + 1}`}
              aria-current={i === aktiv}
              style={{ all: 'unset', cursor: 'pointer', flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}
            >
              <span style={{ width: 96, height: 72, borderRadius: 8, background: '#fff', overflow: 'hidden', outline: i === aktiv ? '3px solid var(--color-fokus)' : spiller && i === spillIndeks ? '3px solid var(--color-dev)' : '1px solid var(--color-glass-kant)', outlineOffset: i === aktiv ? 2 : 0 }}>
                {r && <img src={r} alt="" style={{ width: '100%', height: '100%', display: 'block' }} />}
              </span>
              <span style={{ fontSize: '.75rem', color: 'var(--color-dempet)', fontVariantNumeric: 'tabular-nums' }}>{i + 1}</span>
            </button>
          ))}
          <button onClick={() => nyRamme(false)} aria-label="Legg til ramme" style={{ all: 'unset', cursor: 'pointer', flex: 'none', width: 96, height: 72, borderRadius: 8, border: '2px dashed var(--color-glass-kant)', display: 'grid', placeItems: 'center', fontSize: '1.6rem', color: 'var(--color-dempet)' }}>
            +
          </button>
        </div>
        <p style={{ margin: 0, fontSize: '.82rem', color: 'var(--color-svak)' }}>
          Tips: tegn første bilde, trykk «Kopier ramme» og flytt figuren litt. Gjenta, og trykk «Spill av». Piltastene bytter ramme, mellomrom spiller av.
          Animasjonen lagres bare på denne enheten.
        </p>
      </section>
    </VerktoySide>
  )
}

function valgStil(aktiv: boolean): CSSProperties {
  return {
    all: 'unset',
    cursor: 'pointer',
    height: 44,
    minWidth: 44,
    borderRadius: 12,
    display: 'grid',
    placeItems: 'center',
    background: aktiv ? 'var(--color-tekst)' : 'var(--color-glass)',
    color: aktiv ? 'var(--color-bakgrunn)' : 'var(--color-tekst)',
    border: '1px solid var(--color-glass-kant)',
  }
}

function Valg({ aktiv, onKlikk, navn, children }: { aktiv: boolean; onKlikk: () => void; navn: string; children: ReactNode }) {
  return (
    <button aria-pressed={aktiv} aria-label={navn} title={navn} onClick={onKlikk} style={{ ...valgStil(aktiv), flex: 1 }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {children}
      </svg>
    </button>
  )
}

function Gruppe({ tittel, children }: { tittel: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <span style={etikett}>{tittel}</span>
      {children}
    </div>
  )
}
