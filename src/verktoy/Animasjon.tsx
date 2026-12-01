// Animasjonsstudio: tegn ramme for ramme med pensel, spray, former, stempler og speil,
// på en felles bakgrunn. Løk viser rammene rundt. Spill av i løkke eller frem og tilbake,
// vis på kino, og last ned som GIF eller prosjektfil. Alt lagres bare på denne enheten.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import VerktoySide from '../components/VerktoySide'
import { etikett, glass, knapp, primar } from '../components/stil'
import { TEGNEFARGER, hexTilRgb, lagAdaptivPalett, lagGif, tilIndekser } from '../features/animasjon/gif'
import { flomfyll } from '../features/animasjon/fyll'
import {
  MAKS_FIGURER,
  MAKS_FPS,
  MAKS_RAMMER,
  MIN_FPS,
  flytt,
  gifRekke,
  klamHold,
  kopierRamme,
  leggTil,
  nyttProsjekt,
  rensProsjekt,
  slett,
  snu,
  speil,
  tikkRekke,
  tomRamme,
  type Modus,
  type Prosjekt,
  type Ramme,
} from '../features/animasjon/rammer'
import { B, BAKGRUNNSMALER, H, bildeTilBakgrunn, lastBilde, malTilBilde, spray, stempel, tegnFigurer, tegnForm, type Form } from './animasjon/tegning'
import Figurer, { FigurSvg } from './animasjon/Figurer'
import { draLedd, nyStrekfigur, nærmesteLedd, skalerFigur, snuFigur, type Ledd, type Strekfigur } from '../features/animasjon/strekfigur'
import Verktoylinje, { Gruppe, VERKTOY, valgStil, type VerktoyValg } from './animasjon/Verktoylinje'
import Tidslinje from './animasjon/Tidslinje'

const NOKKEL = 'tavla.animasjon'

interface Tilstand {
  rammer: Ramme[]
  bakgrunn: string
  aktiv: number
}

interface Strok {
  x0: number
  y0: number
  x: number
  y: number
  bilde?: ImageData
}

function lesProsjekt(): Prosjekt {
  try {
    return rensProsjekt(JSON.parse(localStorage.getItem(NOKKEL) ?? 'null'))
  } catch {
    return nyttProsjekt()
  }
}

const KLADD_VERKTOY = new Set(['blyant', 'spray', 'linje', 'rektangel', 'ellipse', 'stempel'])
const lagFull: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%' }

export default function Animasjon() {
  const [prosjekt, setProsjekt] = useState<Prosjekt>(lesProsjekt)
  const [aktiv, setAktiv] = useState(0)
  const [v, setV] = useState<VerktoyValg>({
    lag: 'ramme',
    verktoy: 'blyant',
    farge: TEGNEFARGER[0],
    tykkelse: 6,
    dekkevne: 1,
    fyllt: false,
    symmetri: false,
    stempel: '⭐',
    lokFor: 1,
    lokEtter: false,
  })
  const [spiller, setSpiller] = useState(false)
  const [kino, setKino] = useState(false)
  const [tikk, setTikk] = useState(0)
  const [lagerGif, setLagerGif] = useState(false)
  const [melding, setMelding] = useState('')
  const [angreStabel, setAngreStabel] = useState<Tilstand[]>([])
  const [gjorOmStabel, setGjorOmStabel] = useState<Tilstand[]>([])
  const hoved = useRef<HTMLCanvasElement>(null)
  const kladd = useRef<HTMLCanvasElement>(null)
  const strok = useRef<Strok | null>(null)
  const sistTegnet = useRef<string | null>(null)
  const forrigeVerktoy = useRef(v.verktoy)
  const prosjektFil = useRef<HTMLInputElement>(null)
  const bakgrunnFil = useRef<HTMLInputElement>(null)
  const [valgtFigur, setValgtFigur] = useState<string | null>(null)
  const draFigur = useRef<{ figur: string; ledd: Ledd } | null>(null)
  const { rammer, fps, bakgrunn, modus } = prosjekt
  const sett = useCallback((e: Partial<VerktoyValg>) => {
    setV((g) => {
      if (e.verktoy && e.verktoy !== 'pipette' && g.verktoy !== 'pipette') forrigeVerktoy.current = e.verktoy
      return { ...g, ...e }
    })
  }, [])

  // Lagre på enheten. Blir nettleseren full, sier vi fra i stedet for å miste arbeid i det stille.
  useEffect(() => {
    try {
      localStorage.setItem(NOKKEL, JSON.stringify(prosjekt))
      setMelding((m) => (m.startsWith('Nettleseren') ? '' : m))
    } catch {
      setMelding('Nettleseren har ikke mer plass. Last ned prosjektfilen eller GIF-en, og slett noen rammer.')
    }
  }, [prosjekt])

  // Tegn laget vi jobber på (aktiv ramme eller bakgrunnen) på hovedlerretet.
  const lagBilde = v.lag === 'bakgrunn' ? bakgrunn : rammer[aktiv]?.bilde ?? ''
  useEffect(() => {
    const nokkel = v.lag + ':' + lagBilde
    if (nokkel === sistTegnet.current) return
    sistTegnet.current = nokkel
    const ctx = hoved.current?.getContext('2d')
    if (!ctx) return
    let avbrutt = false
    lastBilde(lagBilde).then((img) => {
      if (avbrutt) return
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
      ctx.clearRect(0, 0, B, H)
      if (img) ctx.drawImage(img, 0, 0, B, H)
    })
    return () => {
      avbrutt = true
    }
  }, [lagBilde, v.lag])

  // Avspilling: ett tikk per 1/fps sekund; rammer med hold vises flere tikk.
  const rekke = useMemo(() => tikkRekke(rammer, modus), [rammer, modus])
  useEffect(() => {
    if (!spiller) return
    setTikk(0)
    const t = setInterval(() => setTikk((i) => i + 1), 1000 / fps)
    return () => clearInterval(t)
  }, [spiller, fps, rekke])
  const spillIndeks = spiller ? rekke[tikk % rekke.length] : null

  // ---- Endringer med angre/gjør om

  const endre = useCallback(
    (ny: Partial<Pick<Prosjekt, 'rammer' | 'bakgrunn'>>, nyAktiv = aktiv) => {
      setAngreStabel((s) => [...s.slice(-39), { rammer, bakgrunn, aktiv }])
      setGjorOmStabel([])
      setProsjekt((p) => ({ ...p, ...ny }))
      setAktiv(nyAktiv)
    },
    [rammer, bakgrunn, aktiv],
  )
  const gjenopprett = (t: Tilstand) => {
    setProsjekt((p) => ({ ...p, rammer: t.rammer, bakgrunn: t.bakgrunn }))
    setAktiv(Math.min(t.aktiv, t.rammer.length - 1))
  }
  const angre = useCallback(() => {
    const forrige = angreStabel[angreStabel.length - 1]
    if (!forrige) return
    setGjorOmStabel((s) => [...s, { rammer, bakgrunn, aktiv }])
    setAngreStabel((s) => s.slice(0, -1))
    gjenopprett(forrige)
  }, [angreStabel, rammer, bakgrunn, aktiv])
  const gjorOm = useCallback(() => {
    const neste = gjorOmStabel[gjorOmStabel.length - 1]
    if (!neste) return
    setAngreStabel((s) => [...s, { rammer, bakgrunn, aktiv }])
    setGjorOmStabel((s) => s.slice(0, -1))
    gjenopprett(neste)
  }, [gjorOmStabel, rammer, bakgrunn, aktiv])

  // ---- Strekfigurer (ledd som dras, som i Pivot Animator)

  const figurer = rammer[aktiv]?.figurer ?? []
  const valgt = figurer.find((f) => f.id === valgtFigur) ?? null

  /** Endrer figurene i aktiv ramme. `medAngre` lager et angre-steg. */
  const endreFigurer = (fn: (f: Strekfigur[]) => Strekfigur[], medAngre = true) => {
    const nye = rammer.map((r, i) => (i === aktiv ? { ...r, figurer: fn(r.figurer) } : r))
    if (medAngre) endre({ rammer: nye })
    else setProsjekt((p) => ({ ...p, rammer: p.rammer.map((r, i) => (i === aktiv ? { ...r, figurer: fn(r.figurer) } : r)) }))
  }
  const endreValgt = (fn: (f: Strekfigur) => Strekfigur) => valgt && endreFigurer((fs) => fs.map((f) => (f.id === valgt.id ? fn(f) : f)))

  function svgPunkt(e: { clientX: number; clientY: number }, el: Element) {
    const r = el.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * B, y: ((e.clientY - r.top) / r.height) * H }
  }

  function figurNed(e: React.PointerEvent<SVGSVGElement>) {
    if (e.button > 0) return
    const p = svgPunkt(e, e.currentTarget)
    const treff = nærmesteLedd(figurer, p, e.pointerType === 'mouse' ? 12 : 20)
    if (treff) {
      // Angre-steg tas ved starten av dra, så hele bevegelsen kan angres på én gang.
      setAngreStabel((s) => [...s.slice(-39), { rammer, bakgrunn, aktiv }])
      setGjorOmStabel([])
      setValgtFigur(treff.figur)
      draFigur.current = treff
      e.currentTarget.setPointerCapture(e.pointerId)
      return
    }
    if (figurer.length >= MAKS_FIGURER) return setMelding(`Du kan ha opptil ${MAKS_FIGURER} strekfigurer i en ramme.`)
    let n = 1
    while (rammer.some((r) => r.figurer.some((f) => f.id === `figur-${n}`))) n++
    const ny = nyStrekfigur(`figur-${n}`, p.x, p.y, v.farge === '#ffffff' ? '#1b1b1b' : v.farge, Math.max(3, Math.min(14, v.tykkelse)))
    endreFigurer((fs) => [...fs, ny])
    setValgtFigur(ny.id)
  }

  function figurFlytt(e: React.PointerEvent<SVGSVGElement>) {
    const d = draFigur.current
    if (!d) return
    const p = svgPunkt(e, e.currentTarget)
    endreFigurer((fs) => fs.map((f) => (f.id === d.figur ? draLedd(f, d.ledd, p) : f)), false)
  }

  /** Lagrer hovedlerretet i laget vi tegner på. */
  function lagreLerret() {
    const data = hoved.current!.toDataURL('image/png')
    sistTegnet.current = v.lag + ':' + data
    if (v.lag === 'bakgrunn') endre({ bakgrunn: data })
    else endre({ rammer: rammer.map((r, i) => (i === aktiv ? { ...r, bilde: data } : r)) })
  }

  // ---- Tegning

  function punkt(e: { clientX: number; clientY: number }) {
    const r = kladd.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * B, y: ((e.clientY - r.top) / r.height) * H }
  }

  const bredde = (e: PointerEvent | React.PointerEvent) => (e.pointerType === 'pen' && e.pressure > 0 ? v.tykkelse * (0.35 + e.pressure * 1.3) : v.tykkelse)

  /** Et strøk fra a til b, og speilet hvis symmetri er på. */
  function segment(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, w: number) {
    ctx.lineWidth = w
    for (const s of v.symmetri ? [false, true] : [false]) {
      ctx.beginPath()
      ctx.moveTo(s ? speil(ax, B) : ax, ay)
      ctx.lineTo(s ? speil(bx, B) : bx, by)
      ctx.stroke()
    }
  }

  function tegnFormPaaKladd(x0: number, y0: number, x1: number, y1: number) {
    const k = kladd.current!.getContext('2d')!
    k.clearRect(0, 0, B, H)
    k.strokeStyle = v.farge
    k.fillStyle = v.farge
    k.lineWidth = v.tykkelse
    k.lineCap = 'round'
    k.lineJoin = 'round'
    const form = v.verktoy as Form
    tegnForm(k, form, x0, y0, x1, y1, v.fyllt)
    if (v.symmetri) tegnForm(k, form, speil(x0, B), y0, speil(x1, B), y1, v.fyllt)
  }

  async function hentFarge(x: number, y: number) {
    // Les fargen der eleven trykker, fra bakgrunn + ramme slik det ser ut.
    const c = document.createElement('canvas')
    c.width = B
    c.height = H
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, B, H)
    const bg = await lastBilde(bakgrunn)
    if (bg) ctx.drawImage(bg, 0, 0, B, H)
    if (v.lag === 'ramme') ctx.drawImage(hoved.current!, 0, 0)
    const [r, g, b] = ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data
    sett({ farge: '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join(''), verktoy: forrigeVerktoy.current === 'pipette' ? 'blyant' : forrigeVerktoy.current })
  }

  function ned(e: React.PointerEvent<HTMLCanvasElement>) {
    if (spiller || e.button > 0) return
    const { x, y } = punkt(e)
    const ctx = hoved.current!.getContext('2d')!
    const k = kladd.current!.getContext('2d')!
    if (v.verktoy === 'pipette') return void hentFarge(x, y)
    if (v.verktoy === 'fyll') {
      const bilde = ctx.getImageData(0, 0, B, H)
      const [r, g, b] = hexTilRgb(v.farge)
      let n = flomfyll(bilde.data, B, H, x, y, [r, g, b, Math.round(255 * v.dekkevne)])
      if (v.symmetri) n += flomfyll(bilde.data, B, H, speil(x, B), y, [r, g, b, Math.round(255 * v.dekkevne)])
      if (n) {
        ctx.putImageData(bilde, 0, 0)
        lagreLerret()
      }
      return
    }
    if (v.verktoy === 'stempel') {
      const s = v.tykkelse * 3 + 18
      stempel(k, v.stempel, x, y, s)
      if (v.symmetri) stempel(k, v.stempel, speil(x, B), y, s)
      slippKladd()
      return
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    strok.current = { x0: x, y0: y, x, y }
    if (v.verktoy === 'flytt') {
      strok.current.bilde = ctx.getImageData(0, 0, B, H)
      return
    }
    const mal = v.verktoy === 'viskelaer' ? ctx : k
    mal.lineCap = 'round'
    mal.lineJoin = 'round'
    mal.strokeStyle = v.farge
    mal.globalAlpha = 1
    mal.globalCompositeOperation = v.verktoy === 'viskelaer' ? 'destination-out' : 'source-over'
    if (v.verktoy === 'blyant' || v.verktoy === 'viskelaer') segment(mal, x, y, x + 0.01, y, v.verktoy === 'viskelaer' ? v.tykkelse * 2 : bredde(e))
    if (v.verktoy === 'spray') {
      spray(k, x, y, v.tykkelse * 2, v.farge)
      if (v.symmetri) spray(k, speil(x, B), y, v.tykkelse * 2, v.farge)
    }
  }

  function flyttPeker(e: React.PointerEvent<HTMLCanvasElement>) {
    const s = strok.current
    if (!s) return
    const ctx = hoved.current!.getContext('2d')!
    const k = kladd.current!.getContext('2d')!
    const hendelser = e.nativeEvent.getCoalescedEvents?.() ?? []
    for (const h of hendelser.length ? hendelser : [e.nativeEvent]) {
      const { x, y } = punkt(h)
      if (v.verktoy === 'blyant') segment(k, s.x, s.y, x, y, bredde(h))
      else if (v.verktoy === 'viskelaer') segment(ctx, s.x, s.y, x, y, v.tykkelse * 2)
      else if (v.verktoy === 'spray') {
        spray(k, x, y, v.tykkelse * 2, v.farge)
        if (v.symmetri) spray(k, speil(x, B), y, v.tykkelse * 2, v.farge)
      }
      s.x = x
      s.y = y
    }
    if (v.verktoy === 'linje' || v.verktoy === 'rektangel' || v.verktoy === 'ellipse') tegnFormPaaKladd(s.x0, s.y0, s.x, s.y)
    if (v.verktoy === 'flytt' && s.bilde) {
      ctx.clearRect(0, 0, B, H)
      ctx.putImageData(s.bilde, Math.round(s.x - s.x0), Math.round(s.y - s.y0))
    }
  }

  /** Legger kladden (strøket) over på hovedlerretet med valgt dekkevne. */
  function slippKladd() {
    const ctx = hoved.current!.getContext('2d')!
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = v.dekkevne
    ctx.drawImage(kladd.current!, 0, 0)
    ctx.globalAlpha = 1
    kladd.current!.getContext('2d')!.clearRect(0, 0, B, H)
    lagreLerret()
  }

  function opp() {
    if (!strok.current) return
    strok.current = null
    const ctx = hoved.current!.getContext('2d')!
    ctx.globalCompositeOperation = 'source-over'
    if (KLADD_VERKTOY.has(v.verktoy)) slippKladd()
    else lagreLerret()
  }

  // ---- Rammer

  const rammeHandling = (r: { rammer: Ramme[]; ny: number }) => {
    setSpiller(false)
    if (r.rammer !== rammer) endre({ rammer: r.rammer }, r.ny)
    else setAktiv(r.ny)
  }
  const nyRamme = (kopi: boolean) => {
    if (rammer.length >= MAKS_RAMMER) return setMelding(`Du kan ha opptil ${MAKS_RAMMER} rammer.`)
    rammeHandling(leggTil(rammer, aktiv, kopi ? kopierRamme(rammer[aktiv]) : tomRamme()))
    sett({ lag: 'ramme' })
  }

  function nyAnimasjon() {
    if (!confirm('Starte en ny animasjon? Den du har nå blir borte. Last ned prosjektfilen først hvis du vil ta vare på den.')) return
    setSpiller(false)
    setAngreStabel([])
    setGjorOmStabel([])
    sistTegnet.current = null
    setProsjekt(nyttProsjekt())
    setAktiv(0)
    sett({ lag: 'ramme' })
  }

  // ---- Bakgrunn

  async function velgBakgrunnsbilde(fil: File | undefined) {
    if (!fil) return
    try {
      endre({ bakgrunn: await bildeTilBakgrunn(fil) })
      setMelding('Bildet er lagt inn som bakgrunn. Det lagres bare på denne enheten.')
    } catch {
      setMelding('Kunne ikke lese bildet. Prøv en JPG eller PNG.')
    }
  }

  // ---- Eksport

  async function lastNedGif() {
    setLagerGif(true)
    setMelding('')
    setSpiller(false)
    try {
      const bb = 480
      const hh = 360
      const c = document.createElement('canvas')
      c.width = bb
      c.height = hh
      const ctx = c.getContext('2d', { willReadFrequently: true })!
      const bg = await lastBilde(bakgrunn)
      const piksler: Uint8ClampedArray[] = []
      for (const r of rammer) {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, bb, hh)
        if (bg) ctx.drawImage(bg, 0, 0, bb, hh)
        const img = await lastBilde(r.bilde)
        if (img) ctx.drawImage(img, 0, 0, bb, hh)
        tegnFigurer(ctx, r.figurer, bb / B)
        piksler.push(ctx.getImageData(0, 0, bb, hh).data)
        await new Promise((ok) => setTimeout(ok)) // la siden puste
      }
      const palett = lagAdaptivPalett(piksler, 256)
      const indekser = piksler.map((p) => tilIndekser(p, palett))
      const rekkefolge = gifRekke(rammer, fps, modus)
      const gif = lagGif(rekkefolge.map((r) => indekser[r.indeks]), bb, hh, palett, rekkefolge.map((r) => r.forsinkelse))
      lastNed(new Blob([gif as BlobPart], { type: 'image/gif' }), 'min-animasjon.gif')
      setMelding('GIF-en er lastet ned. Den ligger i Nedlastinger.')
    } catch {
      setMelding('Kunne ikke lage GIF-en. Prøv igjen.')
    } finally {
      setLagerGif(false)
    }
  }

  function lastNed(blob: Blob, navn: string) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = navn
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }

  function lagreProsjekt() {
    lastNed(new Blob([JSON.stringify(prosjekt)], { type: 'application/json' }), 'min-animasjon.animasjon.json')
    setMelding('Prosjektfilen er lastet ned. Åpne den her igjen for å jobbe videre, også på en annen maskin.')
  }

  async function apneProsjekt(fil: File | undefined) {
    if (!fil) return
    try {
      const p = rensProsjekt(JSON.parse(await fil.text()))
      setSpiller(false)
      setAngreStabel([])
      setGjorOmStabel([])
      sistTegnet.current = null
      setProsjekt(p)
      setAktiv(0)
      setMelding(`Åpnet animasjon med ${p.rammer.length} rammer.`)
    } catch {
      setMelding('Filen kunne ikke åpnes. Velg en .animasjon.json-fil.')
    }
  }

  // ---- Tastatur

  useEffect(() => {
    const tast = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return
      const mod = e.ctrlKey || e.metaKey
      const t = e.key.toLowerCase()
      if (kino && e.key === 'Escape') return setKino(false)
      if (mod && t === 'z') {
        e.preventDefault()
        if (e.shiftKey) gjorOm()
        else angre()
      } else if (mod && t === 'y') {
        e.preventDefault()
        gjorOm()
      } else if (mod) return
      else if ((e.key === 'Delete' || e.key === 'Backspace') && v.verktoy === 'strekfigur' && valgtFigur) {
        e.preventDefault()
        endreFigurer((fs) => fs.filter((f) => f.id !== valgtFigur))
        setValgtFigur(null)
      } else if (e.key === 'ArrowLeft') setAktiv((a) => Math.max(0, a - 1))
      else if (e.key === 'ArrowRight') setAktiv((a) => Math.min(rammer.length - 1, a + 1))
      else if (e.key === ' ' && (e.target === document.body || e.target instanceof HTMLCanvasElement)) {
        e.preventDefault()
        setSpiller((s) => !s)
      } else {
        const verktoy = VERKTOY.find((x) => x.tast.toLowerCase() === t)
        if (verktoy) sett({ verktoy: verktoy.id })
      }
    }
    document.addEventListener('keydown', tast)
    return () => document.removeEventListener('keydown', tast)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [angre, gjorOm, rammer.length, kino, sett, v.verktoy, valgtFigur, rammer, aktiv])

  // ---- Visning

  const tegnerFigur = v.lag === 'ramme'
  const lok: { ramme: Ramme; filter: string; opacity: number }[] = []
  if (tegnerFigur && !spiller) {
    for (let n = v.lokFor; n >= 1; n--) {
      const r = rammer[aktiv - n]
      if (r && (r.bilde || r.figurer.length)) lok.push({ ramme: r, filter: 'sepia(1) saturate(6) hue-rotate(-50deg)', opacity: 0.38 / n })
    }
    const neste = rammer[aktiv + 1]
    if (v.lokEtter && neste && (neste.bilde || neste.figurer.length)) lok.push({ ramme: neste, filter: 'sepia(1) saturate(6) hue-rotate(70deg)', opacity: 0.3 })
  }
  const malBilder = useMemo(() => (v.lag === 'bakgrunn' ? BAKGRUNNSMALER.map((m) => ({ ...m, bilde: malTilBilde(m) })) : []), [v.lag])
  const markor = v.verktoy === 'fyll' ? 'cell' : v.verktoy === 'flytt' ? 'move' : v.verktoy === 'pipette' ? 'copy' : 'crosshair'

  const scene = (indeks: number | null) => (
    <>
      {bakgrunn && <img src={bakgrunn} alt="" style={lagFull} />}
      {indeks !== null && rammer[indeks]?.bilde && <img src={rammer[indeks].bilde} alt="" style={lagFull} />}
      {indeks !== null && <Figurer figurer={rammer[indeks]?.figurer ?? []} />}
    </>
  )

  return (
    <VerktoySide
      tittel="Animasjonsstudio"
      verktoy={
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button style={knapp} onClick={nyAnimasjon}>
            Ny
          </button>
          <button style={knapp} onClick={() => prosjektFil.current?.click()}>
            Åpne …
          </button>
          <button style={knapp} onClick={lagreProsjekt} title="Last ned prosjektet som fil, så du kan jobbe videre senere">
            Lagre fil
          </button>
          <button style={primar} onClick={lastNedGif} disabled={lagerGif}>
            {lagerGif ? 'Lager GIF …' : 'Last ned GIF'}
          </button>
          <input ref={prosjektFil} type="file" accept=".json,application/json" hidden onChange={(e) => { apneProsjekt(e.target.files?.[0]); e.target.value = '' }} />
        </div>
      }
    >
      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <Verktoylinje v={v} sett={sett} kanAngre={angreStabel.length > 0} kanGjoreOm={gjorOmStabel.length > 0} onAngre={angre} onGjorOm={gjorOm} />

        <div style={{ flex: '999 1 420px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ position: 'relative', width: '100%', maxWidth: 900, aspectRatio: `${B} / ${H}`, background: '#fff', borderRadius: 14, overflow: 'hidden', boxShadow: '0 24px 60px -20px rgba(0,0,0,.7)' }}>
            {spiller ? (
              scene(spillIndeks)
            ) : (
              <>
                {tegnerFigur && bakgrunn && <img src={bakgrunn} alt="" style={lagFull} />}
                {lok.map((l, i) => (
                  <div key={i} style={{ ...lagFull, opacity: l.opacity, filter: l.filter, pointerEvents: 'none' }}>
                    {l.ramme.bilde && <img src={l.ramme.bilde} alt="" style={lagFull} />}
                    <Figurer figurer={l.ramme.figurer} />
                  </div>
                ))}
              </>
            )}
            <canvas ref={hoved} width={B} height={H} style={{ ...lagFull, visibility: spiller ? 'hidden' : 'visible' }} />
            {!tegnerFigur && !spiller && rammer[aktiv]?.bilde && <img src={rammer[aktiv].bilde} alt="" style={{ ...lagFull, opacity: 0.35, pointerEvents: 'none' }} />}
            <canvas
              ref={kladd}
              width={B}
              height={H}
              aria-label={tegnerFigur ? `Tegneflate, ramme ${aktiv + 1} av ${rammer.length}` : 'Tegneflate for bakgrunnen'}
              onPointerDown={ned}
              onPointerMove={flyttPeker}
              onPointerUp={opp}
              onPointerCancel={opp}
              style={{ ...lagFull, opacity: v.dekkevne, touchAction: 'none', cursor: markor, visibility: spiller ? 'hidden' : 'visible' }}
            />
            {!spiller && (tegnerFigur && v.verktoy === 'strekfigur' ? (
              <svg
                viewBox={`0 0 ${B} ${H}`}
                preserveAspectRatio="none"
                aria-label={`Strekfigurer i ramme ${aktiv + 1}. Trykk for ny figur, dra i leddene for å stille den.`}
                onPointerDown={figurNed}
                onPointerMove={figurFlytt}
                onPointerUp={() => (draFigur.current = null)}
                onPointerCancel={() => (draFigur.current = null)}
                style={{ ...lagFull, touchAction: 'none', cursor: 'pointer' }}
              >
                {figurer.map((f) => (
                  <FigurSvg key={f.id} f={f} ledd valgt={f.id === valgtFigur} />
                ))}
              </svg>
            ) : (
              <Figurer figurer={figurer} stil={tegnerFigur ? undefined : { opacity: 0.35 }} />
            ))}
            {v.symmetri && !spiller && <span aria-hidden style={{ position: 'absolute', top: 0, bottom: 0, left: '50%', borderLeft: '2px dashed rgba(124,196,255,.8)', pointerEvents: 'none' }} />}
            <span style={{ position: 'absolute', top: 10, left: 12, ...etikett, color: '#556', background: 'rgba(255,255,255,.75)', padding: '4px 8px', borderRadius: 6, pointerEvents: 'none' }}>
              {spiller ? `Ramme ${(spillIndeks ?? 0) + 1} / ${rammer.length}` : tegnerFigur ? `Figur · ramme ${aktiv + 1}` : 'Bakgrunn (felles for alle rammer)'}
            </span>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <button style={{ ...primar, minWidth: 112 }} onClick={() => setSpiller((s) => !s)}>
              {spiller ? '■ Stopp' : '▶ Spill av'}
            </button>
            <button style={knapp} onClick={() => { setKino(true); setSpiller(true) }} title="Vis animasjonen stort, som på kino">
              🎬 Kino
            </button>
            <div role="radiogroup" aria-label="Avspilling" style={{ display: 'flex', gap: 6 }}>
              {([['lokke', '↻ Løkke'], ['frem-tilbake', '⇋ Frem og tilbake']] as [Modus, string][]).map(([m, navn]) => (
                <button key={m} role="radio" aria-checked={modus === m} onClick={() => setProsjekt((p) => ({ ...p, modus: m }))} style={{ ...valgStil(modus === m), padding: '0 12px' }}>
                  {navn}
                </button>
              ))}
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 220px', fontSize: '.92rem' }}>
              Fart
              <input type="range" min={MIN_FPS} max={MAKS_FPS} value={fps} onChange={(e) => setProsjekt((p) => ({ ...p, fps: Number(e.target.value) }))} style={{ flex: 1 }} />
              <span style={{ fontVariantNumeric: 'tabular-nums', minWidth: 92 }}>{fps} bilder/sek</span>
            </label>
          </div>

          {tegnerFigur && v.verktoy === 'strekfigur' && (
            <div style={{ ...glass, borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <span style={{ fontSize: '.92rem' }}>
                <strong>Strekfigur:</strong> trykk på lerretet for en ny figur. Dra i de gule leddene for å stille armer, bein og hode, og i det røde hofte-leddet for å flytte hele figuren. Trykk «Kopier ramme» og still figuren litt
                om for hver ramme.
              </span>
              {valgt ? (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button style={knapp} onClick={() => endreValgt(snuFigur)}>
                    ⇆ Snu figuren
                  </button>
                  <button style={knapp} onClick={() => endreValgt((f) => skalerFigur(f, 1.15))}>
                    ＋ Større
                  </button>
                  <button style={knapp} onClick={() => endreValgt((f) => skalerFigur(f, 1 / 1.15))}>
                    − Mindre
                  </button>
                  <button style={knapp} onClick={() => endreValgt((f) => ({ ...f, farge: v.farge, tykkelse: Math.max(3, Math.min(14, v.tykkelse)) }))} title="Bruk fargen og tykkelsen som er valgt i verktøylinjen">
                    🎨 Bruk valgt farge
                  </button>
                  <button style={{ ...knapp, color: '#ffb4a8' }} onClick={() => { endreFigurer((fs) => fs.filter((f) => f.id !== valgt.id)); setValgtFigur(null) }}>
                    Slett figuren
                  </button>
                </div>
              ) : (
                <span style={{ fontSize: '.85rem', color: 'var(--color-dempet)' }}>Velg en figur ved å dra i et av leddene.</span>
              )}
            </div>
          )}

          {v.lag === 'bakgrunn' && (
            <div style={{ ...glass, borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Gruppe tittel="Start med en ferdig bakgrunn (du kan tegne videre på den)">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: 8 }}>
                  {malBilder.map((m) => (
                    <button key={m.id} onClick={() => endre({ bakgrunn: m.bilde })} style={{ all: 'unset', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 4, fontSize: '.8rem', fontWeight: 600, textAlign: 'center' }}>
                      <img src={m.bilde} alt="" style={{ width: '100%', aspectRatio: '4 / 3', borderRadius: 8, border: '1px solid var(--color-glass-kant)' }} />
                      {m.navn}
                    </button>
                  ))}
                </div>
              </Gruppe>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button style={knapp} onClick={() => bakgrunnFil.current?.click()}>
                  Bruk eget bilde …
                </button>
                <button style={knapp} onClick={() => endre({ bakgrunn: '' })} disabled={!bakgrunn}>
                  Hvit bakgrunn
                </button>
                <input ref={bakgrunnFil} type="file" accept="image/*" hidden onChange={(e) => { velgBakgrunnsbilde(e.target.files?.[0]); e.target.value = '' }} />
              </div>
            </div>
          )}

          {melding && (
            <p role="status" style={{ margin: 0, padding: '10px 14px', borderRadius: 12, background: 'rgba(124,196,255,.14)', fontSize: '.92rem' }}>
              {melding}
            </p>
          )}
        </div>
      </div>

      <Tidslinje
        rammer={rammer}
        bakgrunn={bakgrunn}
        aktiv={aktiv}
        spillIndeks={spillIndeks}
        onVelg={(i) => {
          setSpiller(false)
          setAktiv(i)
          sett({ lag: 'ramme' })
        }}
        onNy={() => nyRamme(false)}
        onKopier={() => nyRamme(true)}
        onFlytt={(steg) => rammeHandling(flytt(rammer, aktiv, steg))}
        onSlett={() => rammeHandling(slett(rammer, aktiv, tomRamme()))}
        onHold={(hold) => endre({ rammer: rammer.map((r, i) => (i === aktiv ? { ...r, hold: klamHold(hold) } : r)) })}
        onSnu={() => endre({ rammer: snu(rammer) }, rammer.length - 1 - aktiv)}
      />
      <p style={{ margin: 0, fontSize: '.82rem', color: 'var(--color-svak)' }}>
        Tips: tegn bakgrunnen én gang, og figuren i rammene. Trykk «Kopier ramme» og flytt figuren litt, gjenta, og trykk «Spill av». Tastatur: F strekfigur, B pensel, E viskelær, S spray, G fyll, L linje,
        R rektangel, O ellipse, T stempel, I pipette, V flytt, ←/→ bytter ramme, mellomrom spiller av. Animasjonen lagres bare på denne enheten.
      </p>

      {kino && (
        <div role="dialog" aria-modal="true" aria-label="Kino" onClick={() => setKino(false)} style={{ position: 'fixed', inset: 0, zIndex: 50, background: '#000', display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ position: 'relative', width: `min(100%, calc((100vh - 100px) * ${B / H}))`, aspectRatio: `${B} / ${H}`, background: '#fff', borderRadius: 8, overflow: 'hidden' }}>{scene(spillIndeks)}</div>
          <button style={{ ...knapp, position: 'fixed', top: 16, right: 16 }} onClick={() => setKino(false)}>
            Lukk (Esc)
          </button>
        </div>
      )}
    </VerktoySide>
  )
}
