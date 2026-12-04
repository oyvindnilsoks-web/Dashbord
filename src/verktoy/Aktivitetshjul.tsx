// Aktivitetshjul: læreren snurrer, elevene svarer muntlig på engelsk. Brukes av Speaking Wheel
// og Would You Rather. Spørsmålslista kan endres og lagres bare i nettleseren.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import VerktoySide from '../components/VerktoySide'
import { etikett, felt, knapp, panel, primar } from '../components/stil'
import { kortTekst, lesSporsmal, MAKS_SPORSMAL, MIN_SPORSMAL, nyttUtvalg, parseSporsmal, rotasjonTil, velgSegment } from '../features/snurrehjul'

const FARGER = ['#e4572e', '#f3a712', '#29bf12', '#00a5cf', '#7b2cbf', '#ff5d8f', '#118ab2', '#ef476f', '#06d6a0', '#ffb703', '#3a86ff', '#fb5607']
const SPINN_MS = 4200

export type Sprak = 'no' | 'en'
/** Tekst på norsk og engelsk. Spørsmålene er alltid på engelsk; dette gjelder resten av skjermen. */
export type Tekst = Record<Sprak, string>
export type Modus = { id: string; navn: Tekst; hint: Tekst }

const SPRAK_LAGRING = 'tavla.hjulsprak'

const T = {
  no: {
    endre: 'Endre spørsmålene',
    lukk: 'Lukk spørsmålene',
    hvordan: 'Hvordan elevene svarer',
    sporsmalet: 'Spørsmålet',
    snurrer: 'Snurrer …',
    trykk: 'Trykk «Snurr»!',
    snurr: 'Snurr',
    snurrHjulet: 'Snurr hjulet',
    antall: (n: number) => `${n} spørsmål`,
    igjen: (i: number, n: number) => `${i} av ${n} igjen før de gjentas`,
    nytt: 'Start på nytt',
    tips: 'Tips: trykk mellomrom for å snurre.',
    hjul: (n: number) => `Hjul med ${n} spørsmål`,
    lagres: 'Lagres bare på denne maskinen.',
    lagre: (n: number) => `Lagre ${n} spørsmål`,
    standard: 'Tilbake til standardlista',
    forKort: 'Hjulet trenger minst to spørsmål.',
  },
  en: {
    endre: 'Edit questions',
    lukk: 'Close questions',
    hvordan: 'How the pupils answer',
    sporsmalet: 'The question',
    snurrer: 'Spinning …',
    trykk: 'Press «Spin»!',
    snurr: 'Spin',
    snurrHjulet: 'Spin the wheel',
    antall: (n: number) => `${n} questions`,
    igjen: (i: number, n: number) => `${i} of ${n} left before they repeat`,
    nytt: 'Start over',
    tips: 'Tip: press the space bar to spin.',
    hjul: (n: number) => `Wheel with ${n} questions`,
    lagres: 'Saved on this computer only.',
    lagre: (n: number) => `Save ${n} questions`,
    standard: 'Back to the default list',
    forKort: 'The wheel needs at least two questions.',
  },
}
type Ord = (typeof T)['no']

function lesSprak(): Sprak {
  try {
    return localStorage.getItem(SPRAK_LAGRING) === 'en' ? 'en' : 'no'
  } catch {
    return 'no'
  }
}

export type Oppsett = {
  tittel: string
  etikett: Tekst
  beskrivelse: Tekst
  /** localStorage-nøkkel for lærerens egen liste. */
  lagring: string
  standard: readonly string[]
  modi: Modus[]
  /** Hjelpetekst over tekstfeltet når læreren skriver egne spørsmål. */
  redigeringHjelp: Tekst
  /** Teksten på selve hjulet (standard: hele spørsmålet, forkortet). */
  hjulTekst?: (s: string, sprak: Sprak) => string
  /** Hvordan det valgte spørsmålet vises (standard: stor tekst). */
  visSporsmal?: (s: string, sprak: Sprak) => ReactNode
  /** En større bank å trekke nye spørsmål fra, med teksten på knappen som gjør det. */
  bank?: { sporsmal: readonly string[]; knapp: Tekst; antall?: number }
}

function lesLagret(o: Oppsett): string[] {
  try {
    return lesSporsmal(JSON.parse(localStorage.getItem(o.lagring) ?? 'null'), o.standard)
  } catch {
    return [...o.standard]
  }
}

function lagre(o: Oppsett, sporsmal: string[]) {
  try {
    if (sporsmal.join('\n') === o.standard.join('\n')) localStorage.removeItem(o.lagring)
    else localStorage.setItem(o.lagring, JSON.stringify(sporsmal))
  } catch {
    /* privat modus o.l.: lista gjelder bare denne økta */
  }
}

export default function Aktivitetshjul({ oppsett }: { oppsett: Oppsett }) {
  const [sporsmal, setSporsmal] = useState<string[]>(() => lesLagret(oppsett))
  const [rotasjon, setRotasjon] = useState(0)
  const [spinner, setSpinner] = useState(false)
  const [valgt, setValgt] = useState<number | null>(null)
  const [brukt, setBrukt] = useState<number[]>([])
  const [modus, setModus] = useState(oppsett.modi[0].id)
  const [sprak, setSprakState] = useState<Sprak>(lesSprak)
  const t = T[sprak]
  function setSprak(ny: Sprak) {
    setSprakState(ny)
    try {
      localStorage.setItem(SPRAK_LAGRING, ny)
    } catch {
      /* gjelder bare denne økta */
    }
  }
  const [redigerer, setRedigerer] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  const rask = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  function snurr() {
    if (spinner || sporsmal.length < MIN_SPORSMAL) return
    const { indeks, brukt: nyBrukt } = velgSegment(sporsmal.length, brukt)
    const ny = rotasjonTil(rotasjon, indeks, sporsmal.length, rask ? 0 : 5)
    setRotasjon(ny)
    setValgt(null)
    setSpinner(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(
      () => {
        setSpinner(false)
        setValgt(indeks)
        setBrukt(nyBrukt)
      },
      rask ? 50 : SPINN_MS,
    )
  }

  // Mellomrom eller Enter snurrer (ikke mens man skriver i spørsmålslista).
  const snurrRef = useRef(snurr)
  snurrRef.current = snurr
  useEffect(() => {
    const tast = (e: KeyboardEvent) => {
      const mal = e.target as HTMLElement
      if (mal.closest('textarea, input, button, a, select')) return
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        snurrRef.current()
      }
    }
    window.addEventListener('keydown', tast)
    return () => {
      window.removeEventListener('keydown', tast)
      window.clearTimeout(timer.current)
    }
  }, [])

  function nyListe(liste: string[]) {
    setSporsmal(liste)
    lagre(oppsett, liste)
    setBrukt([])
    setValgt(null)
  }

  const tekst = valgt !== null ? sporsmal[valgt] : null
  const igjen = sporsmal.length - brukt.length
  const hint = oppsett.modi.find((m) => m.id === modus)?.hint[sprak]

  return (
    <VerktoySide
      tittel={oppsett.tittel}
      verktoy={
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div role="radiogroup" aria-label="Språk / Language" style={{ display: 'flex', gap: 4 }}>
            {(
              [
                ['no', '🇳🇴 Norsk'],
                ['en', '🇬🇧 English'],
              ] as const
            ).map(([s, navn]) => (
              <button key={s} role="radio" aria-checked={sprak === s} lang={s === 'no' ? 'nb' : 'en'} onClick={() => setSprak(s)} style={valgKnapp(sprak === s)}>
                {navn}
              </button>
            ))}
          </div>
          <button style={knapp} onClick={() => setRedigerer((r) => !r)} aria-expanded={redigerer}>
            ✏️ {redigerer ? t.lukk : t.endre}
          </button>
        </div>
      }
    >
      <p style={{ margin: '-12px 0 0', color: 'var(--color-dempet)' }}>
        <span style={etikett}>{oppsett.etikett[sprak]}</span>
        <br />
        {oppsett.beskrivelse[sprak]}
      </p>

      {redigerer && <Redigering oppsett={oppsett} sprak={sprak} t={t} sporsmal={sporsmal} onLagre={(l) => { nyListe(l); setRedigerer(false) }} />}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center', justifyContent: 'center' }}>
        <Hjul sporsmal={sporsmal} hjulTekst={oppsett.hjulTekst} sprak={sprak} rotasjon={rotasjon} rask={!!rask} spinner={spinner} valgt={valgt} onSnurr={snurr} t={t} />

        <section aria-label={t.sporsmalet} style={{ ...panel, flex: '1 1 340px', maxWidth: 520, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div role="radiogroup" aria-label={t.hvordan} style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {oppsett.modi.map((m) => (
              <button key={m.id} role="radio" aria-checked={modus === m.id} onClick={() => setModus(m.id)} style={valgKnapp(modus === m.id)}>
                {m.navn[sprak]}
              </button>
            ))}
          </div>

          <div
            aria-live="polite"
            style={{
              minHeight: 150,
              display: 'grid',
              placeItems: 'center',
              textAlign: 'center',
              font: '700 clamp(1.7rem, 4.2vw, 2.7rem)/1.15 var(--font-display)',
              letterSpacing: '-0.01em',
              color: spinner ? 'var(--color-dempet)' : 'var(--color-tekst)',
            }}
          >
            {spinner ? t.snurrer : tekst ? (oppsett.visSporsmal?.(tekst, sprak) ?? tekst) : t.trykk}
          </div>

          {tekst && !spinner && (
            <p style={{ margin: 0, textAlign: 'center', color: 'var(--color-dempet)' }}>
              {hint}
            </p>
          )}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <button style={{ ...primar, padding: '14px 28px', fontSize: '1.15rem' }} onClick={snurr} disabled={spinner}>
              🎡 {t.snurr}
            </button>
            <span style={{ fontSize: '.85rem', color: 'var(--color-svak)', flex: 1 }}>
              {igjen === sporsmal.length ? t.antall(sporsmal.length) : t.igjen(igjen, sporsmal.length)}
            </span>
            {oppsett.bank && (
              <button
                style={{ ...knapp, padding: '8px 12px', fontSize: '.85rem' }}
                disabled={spinner}
                onClick={() => nyListe(nyttUtvalg(oppsett.bank!.sporsmal, sporsmal, oppsett.bank!.antall ?? 12))}
              >
                {oppsett.bank.knapp[sprak]}
              </button>
            )}
            {brukt.length > 0 && (
              <button style={{ ...knapp, padding: '8px 12px', fontSize: '.85rem' }} onClick={() => { setBrukt([]); setValgt(null) }}>
                {t.nytt}
              </button>
            )}
          </div>
          <span style={{ fontSize: '.8rem', color: 'var(--color-svak)' }}>{t.tips}</span>
        </section>
      </div>
    </VerktoySide>
  )
}

function Hjul({ sporsmal, hjulTekst = (s) => s, sprak, rotasjon, rask, spinner, valgt, onSnurr, t }: { sporsmal: string[]; hjulTekst?: (s: string, sprak: Sprak) => string; sprak: Sprak; rotasjon: number; rask: boolean; spinner: boolean; valgt: number | null; onSnurr: () => void; t: Ord }) {
  const n = sporsmal.length
  const seg = 360 / n
  const r = 100
  const skrift = n <= 8 ? 7 : n <= 12 ? 6 : n <= 16 ? 5 : 4.2
  // Plass fra kanten inn til midtknappen er ca. 66 enheter; en bokstav er ca. 0,55 × skriftstørrelsen.
  const tegn = Math.floor(66 / (skrift * 0.55))
  // Snus etter hvor segmentet havner når hjulet står stille (rotasjonen er målet for snurret).
  const venstre = (grader: number) => (((grader + rotasjon) % 360) + 360) % 360 > 180
  const punkt = (grader: number, radius: number) => {
    const rad = ((grader - 90) * Math.PI) / 180
    return `${(radius * Math.cos(rad)).toFixed(3)} ${(radius * Math.sin(rad)).toFixed(3)}`
  }
  return (
    <div style={{ position: 'relative', width: 'min(92vw, 520px)', aspectRatio: '1', flex: 'none' }}>
      <svg viewBox="-112 -118 224 230" style={{ width: '100%', height: '100%', overflow: 'visible' }} role="img" aria-label={t.hjul(n)}>
        <g
          style={{
            transform: `rotate(${rotasjon}deg)`,
            transition: rask ? 'none' : `transform ${SPINN_MS}ms cubic-bezier(.15,.75,.15,1)`,
          }}
        >
          {sporsmal.map((s, i) => {
            const fra = i * seg
            const til = (i + 1) * seg
            const stor = seg > 180 ? 1 : 0
            const farge = FARGER[i % FARGER.length]
            const lys = !spinner && valgt === i
            return (
              <g key={i}>
                <path
                  d={`M0 0 L${punkt(fra, r)} A${r} ${r} 0 ${stor} 1 ${punkt(til, r)} Z`}
                  fill={farge}
                  stroke="#fff"
                  strokeWidth={lys ? 3.5 : 1.2}
                  strokeLinejoin="round"
                />
                {/* Teksten går langs radien fra kanten og innover; på venstre halvdel snus den
                    så den ikke står opp ned. Den stopper før midtknappen. */}
                <g transform={`rotate(${venstre(fra + seg / 2) ? fra + seg / 2 + 90 : fra + seg / 2 - 90})`}>
                  <text
                    x={venstre(fra + seg / 2) ? -(r - 6) : r - 6}
                    y={skrift * 0.35}
                    textAnchor={venstre(fra + seg / 2) ? 'start' : 'end'}
                    fill="#fff"
                    style={{ font: `700 ${skrift}px var(--font-display, sans-serif)`, paintOrder: 'stroke', stroke: 'rgba(0,0,0,.25)', strokeWidth: 0.6 }}
                  >
                    {kortTekst(hjulTekst(s, sprak), tegn)}
                  </text>
                </g>
              </g>
            )
          })}
        </g>
        <circle r={r + 1.5} fill="none" stroke="rgba(255,255,255,.9)" strokeWidth={3} />
        {/* Pila kl. 12 */}
        <path d="M-9 -116 L9 -116 L0 -97 Z" fill="#fff" stroke="#11151c" strokeWidth={1.5} strokeLinejoin="round" />
      </svg>
      <button
        onClick={onSnurr}
        disabled={spinner}
        aria-label={t.snurrHjulet}
        style={{
          all: 'unset',
          cursor: spinner ? 'default' : 'pointer',
          position: 'absolute',
          left: '50%',
          top: '51.3%',
          transform: 'translate(-50%, -50%)',
          width: '22%',
          aspectRatio: '1',
          borderRadius: '50%',
          background: '#fff',
          color: '#11151c',
          display: 'grid',
          placeItems: 'center',
          font: '800 clamp(.9rem, 2.6vw, 1.3rem)/1 var(--font-display)',
          boxShadow: '0 6px 20px rgba(0,0,0,.35)',
          border: '4px solid #11151c',
        }}
      >
        {t.snurr}
      </button>
    </div>
  )
}

function Redigering({ oppsett, sprak, t, sporsmal, onLagre }: { oppsett: Oppsett; sprak: Sprak; t: Ord; sporsmal: string[]; onLagre: (liste: string[]) => void }) {
  const [tekst, setTekst] = useState(sporsmal.join('\n'))
  const liste = parseSporsmal(tekst)
  const forKort = liste.length < MIN_SPORSMAL
  return (
    <section aria-label={t.endre} style={{ ...panel, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <label htmlFor="sporsmal" style={{ fontWeight: 600 }}>
        {oppsett.redigeringHjelp[sprak]} (2–{MAKS_SPORSMAL}). {t.lagres}
      </label>
      <textarea id="sporsmal" value={tekst} onChange={(e) => setTekst(e.target.value)} rows={Math.min(14, Math.max(6, liste.length + 1))} style={{ ...felt, resize: 'vertical', lineHeight: 1.5 }} />
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button style={primar} disabled={forKort} onClick={() => onLagre(liste)}>
          {t.lagre(liste.length)}
        </button>
        <button style={knapp} onClick={() => setTekst(oppsett.standard.join('\n'))}>
          {t.standard}
        </button>
        {forKort && <span style={{ color: '#ffb4a8', fontSize: '.9rem' }}>{t.forKort}</span>}
      </div>
    </section>
  )
}

function valgKnapp(aktiv: boolean): CSSProperties {
  return {
    ...knapp,
    padding: '8px 14px',
    fontSize: '.9rem',
    background: aktiv ? 'var(--color-tekst)' : 'var(--color-glass)',
    color: aktiv ? 'var(--color-bakgrunn)' : 'var(--color-tekst)',
  }
}
