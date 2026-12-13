// Julebrustest på TV/storskjerm: skriv inn koden, så vises testen live som et dashbord.
// TV-en er bare tilskuer (ikke deltaker), så den bremser aldri avstemningen. Ingen innlogging,
// ingen skriving til serveren – den leser bare det samme som alle andre ser.
// Laget for TV-nettlesere: ingen scrolling, store tekster, fjernkontroll (piltaster + OK) og skjermen holdes våken.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  aktivRunde,
  aktiveDeltakere,
  dommere,
  formatSnitt,
  hoydepunkter,
  karakterFarge,
  KODE_MONSTER,
  rensKode,
  sisteAvslorte,
  toppliste,
  type Runde,
  type Tilstand,
} from '../features/julebrus'
import { mineTester } from '../lib/julebrus'
import { Avsloring, Glass, GULL, joinUrl, KORT, Logo, ROD, Snofall, Stil, useFlip, useJulebrus } from './Julebrus'

const GRONN = '#2fb36b'

export default function JulebrusTv({ kode: raKode }: { kode: string }) {
  const kode = rensKode(raKode)
  useTvSkala()
  return (
    <div
      className="julebrus jb-tv"
      style={{ height: '100vh', overflow: 'hidden', color: '#fff', position: 'relative', background: 'radial-gradient(ellipse at 30% -10%, #1d4486 0%, #0b1e3d 45%, #040a16 100%)' }}
    >
      <Stil />
      <TvStil />
      <Snofall />
      <div style={{ position: 'relative', zIndex: 1, height: '100%' }}>{KODE_MONSTER.test(kode) ? <Tavle key={kode} kode={kode} /> : <Kodeinngang />}</div>
    </div>
  )
}

// ---------------- Skriv inn koden ----------------

function Kodeinngang() {
  const [kode, setKode] = useState('')
  const felt = useRef<HTMLInputElement>(null)
  const tidligere = mineTester()
  useEffect(() => felt.current?.focus(), [])
  const gaa = (k: string) => {
    if (KODE_MONSTER.test(k)) location.hash = `#julebrus/${k}/tv`
  }
  return (
    <main style={{ height: '100%', display: 'grid', placeItems: 'center', padding: '4vh 4vw', boxSizing: 'border-box' }}>
      <div style={{ display: 'grid', gap: '3vh', justifyItems: 'center', textAlign: 'center', width: 'min(90vw, 70rem)' }}>
        <Logo />
        <div style={{ fontSize: '1.6rem', fontWeight: 800, color: GULL, letterSpacing: '.18em' }}>📺 TAVLEVISNING</div>
        <p style={{ margin: 0, fontSize: '1.3rem', color: 'rgba(255,255,255,.8)' }}>Skriv inn koden på fire bokstaver fra verten sin telefon (under «Inviter»).</p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            gaa(kode)
          }}
          style={{ display: 'flex', gap: '1.2rem', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}
        >
          <input
            ref={felt}
            value={kode}
            onChange={(e) => setKode(rensKode(e.target.value))}
            placeholder="KODE"
            aria-label="Kode"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            className="jb-tv-fokus"
            style={{
              width: '9em',
              fontSize: '3.2rem',
              fontWeight: 900,
              letterSpacing: '.3em',
              textAlign: 'center',
              textTransform: 'uppercase',
              padding: '.3em .4em',
              borderRadius: '.4em',
              border: `3px solid ${GULL}`,
              background: 'rgba(255,255,255,.08)',
              color: '#fff',
            }}
          />
          <button type="submit" disabled={!KODE_MONSTER.test(kode)} className="jb-tv-fokus" style={tvKnapp}>
            Vis live ▶
          </button>
        </form>
        {tidligere.length > 0 && (
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {tidligere.map((t) => (
              <a key={t.kode} href={`#julebrus/${t.kode}/tv`} className="jb-tv-fokus" style={{ ...tvKnapp, background: 'rgba(255,255,255,.1)', color: '#fff', textDecoration: 'none', fontSize: '1.2rem' }}>
                {t.kode}
              </a>
            ))}
          </div>
        )}
        <p style={{ margin: 0, color: 'rgba(255,255,255,.55)' }}>TV-en blir ikke med som deltaker – den bare viser testen. Bruk piltastene og OK på fjernkontrollen.</p>
        <a href="#julebrus" style={{ color: 'rgba(255,255,255,.6)' }} className="jb-tv-fokus">
          ← Tilbake
        </a>
      </div>
    </main>
  )
}

// ---------------- Selve tavla ----------------

/** Holder TV-skjermen våken så lenge tavla vises (der nettleseren støtter det). */
function useVaaken() {
  useEffect(() => {
    type Laas = { release: () => Promise<void> }
    let laas: Laas | null = null
    const hent = async () => {
      try {
        const wl = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<Laas> } }).wakeLock
        if (wl && document.visibilityState === 'visible') laas = await wl.request('screen')
      } catch {
        /* ikke støttet eller avslått – helt greit */
      }
    }
    hent()
    document.addEventListener('visibilitychange', hent)
    return () => {
      document.removeEventListener('visibilitychange', hent)
      laas?.release().catch(() => {})
    }
  }, [])
}

/** Større tekst på TV: rot-skriftstørrelsen følger skjermen, så alt skalerer likt på 720p, 1080p og 4K. */
function useTvSkala() {
  useEffect(() => {
    const html = document.documentElement
    const for_ = html.style.fontSize
    html.style.fontSize = 'clamp(14px, min(1.25vw, 2.2vh), 64px)'
    return () => {
      html.style.fontSize = for_
    }
  }, [])
}

function Tavle({ kode }: { kode: string }) {
  const { t, nett, ukjent } = useJulebrus(kode, null)
  useVaaken()

  if (ukjent) {
    return (
      <main style={{ height: '100%', display: 'grid', placeItems: 'center', textAlign: 'center', padding: '5vh' }}>
        <div style={{ display: 'grid', gap: '2rem', justifyItems: 'center' }}>
          <Logo />
          <p style={{ fontSize: '1.6rem', margin: 0 }}>Fant ingen julebrustest med koden {kode}.</p>
          <a href="#julebrus/tv" className="jb-tv-fokus" style={{ ...tvKnapp, textDecoration: 'none' }}>
            Prøv en annen kode
          </a>
        </div>
      </main>
    )
  }
  if (!t) return <p style={{ padding: '10vh', textAlign: 'center', fontSize: '2rem' }}>Kobler til julebrustesten {kode} … 🥤</p>

  return (
    <div style={{ height: '100%', display: 'grid', gridTemplateRows: 'auto minmax(0, 1fr) auto', gap: '1.2vh', padding: '2vh 2.2vw 1.6vh', boxSizing: 'border-box' }}>
      <Topp t={t} nett={nett} />
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)', gap: '2vw', minHeight: 0 }}>
        <Scene t={t} />
        <Sidepanel t={t} />
      </div>
      <Ticker t={t} />
    </div>
  )
}

function Topp({ t, nett }: { t: Tilstand; nett: 'ok' | 'feil' }) {
  const [fullskjerm, setFullskjerm] = useState(false)
  useEffect(() => {
    const f = () => setFullskjerm(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])
  const kanFullskjerm = typeof document.documentElement.requestFullscreen === 'function'
  return (
    <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '2vw' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.6vw', minWidth: 0 }}>
        <div className="jb-logo">
          <Logo liten bredde="min(24vw, 30rem)" />
        </div>
        <span className="jb-live" style={{ ...merke, background: nett === 'ok' ? 'rgba(224,48,63,.25)' : 'rgba(120,120,120,.35)', borderColor: nett === 'ok' ? ROD : '#888' }}>
          <span className="jb-prikk" style={{ background: nett === 'ok' ? ROD : '#aaa' }} /> {nett === 'ok' ? 'LIVE' : 'KOBLER TIL …'}
        </span>
        <span style={{ ...merke }}>👨‍👩‍👧‍👦 {aktiveDeltakere(t).length} med</span>
        <span style={{ ...merke }}>🥤 {t.runder.length} brus</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.2vw' }}>
        {kanFullskjerm && !fullskjerm && (
          <button className="jb-tv-fokus" onClick={() => document.documentElement.requestFullscreen().catch(() => {})} style={{ ...tvKnapp, background: 'rgba(255,255,255,.1)', color: '#fff', fontSize: '.95rem', padding: '.5em .9em' }}>
            ⛶ Fullskjerm
          </button>
        )}
        <div style={{ textAlign: 'right', lineHeight: 1.15 }}>
          <div style={{ fontSize: '.95rem', color: 'rgba(255,255,255,.75)' }}>Bli med: skann eller skriv koden</div>
          <div style={{ fontSize: '2.4rem', fontWeight: 900, letterSpacing: '.22em', color: GULL }}>{t.kode}</div>
        </div>
        <div style={{ background: '#fff', padding: '.45rem', borderRadius: '.7rem', boxShadow: `0 0 0 .25rem ${ROD}, 0 0 0 .5rem ${GULL}` }}>
          <QRCodeSVG value={joinUrl(t.kode)} size={Math.round(Math.min(window.innerHeight * 0.13, 170))} level="M" fgColor="#0b1e3d" />
        </div>
      </div>
    </header>
  )
}

/** Venstre del: det som skjer akkurat nå (venter, smaking pågår eller avsløring). */
function Scene({ t }: { t: Tilstand }) {
  const aktiv = aktivRunde(t)
  const siste = sisteAvslorte(t)
  return (
    <section style={{ ...KORT, padding: '2.2vh 2vw', display: 'grid', alignContent: 'center', minHeight: 0, overflow: 'hidden', position: 'relative' }}>
      {aktiv ? (
        <Smaking key={aktiv.nr} t={t} r={aktiv} />
      ) : siste ? (
        <div className="jb-tv-avslor" style={{ display: 'grid' }}>
          <Avsloring key={siste.nr} t={t} r={siste} stor />
        </div>
      ) : (
        <Venter t={t} />
      )}
    </section>
  )
}

function Venter({ t }: { t: Tilstand }) {
  return (
    <div className="jb-skjenk" style={{ textAlign: 'center', display: 'grid', gap: '2.4vh', justifyItems: 'center' }}>
      <div className="jb-vugge" style={{ fontSize: '6rem', display: 'inline-block' }} aria-hidden="true">
        🍾
      </div>
      <h1 style={{ margin: 0, fontSize: '3rem', fontWeight: 900 }}>Snart starter julebrustesten!</h1>
      <p style={{ margin: 0, fontSize: '1.4rem', color: 'rgba(255,255,255,.8)' }}>Skann QR-koden oppe til høyre og skriv fornavnet ditt.</p>
      <Navnevegg t={t} />
    </div>
  )
}

function Smaking({ t, r }: { t: Tilstand; r: Runde }) {
  const aktive = aktiveDeltakere(t)
  const stemt = aktive.filter((d) => r.stemt.includes(d.id)).length
  const andel = aktive.length ? stemt / aktive.length : 0
  const glass = Math.round(Math.min(window.innerHeight * 0.26, 300))
  return (
    <div className="jb-skjenk" style={{ display: 'grid', gridTemplateColumns: 'auto minmax(0, 1fr)', gap: '3vw', alignItems: 'center' }}>
      <div style={{ textAlign: 'center', display: 'grid', gap: '1.6vh', justifyItems: 'center' }}>
        <div style={{ color: GULL, fontWeight: 800, letterSpacing: '.25em', fontSize: '1.1rem' }}>RUNDE {r.nr}</div>
        <Glass storrelse={glass} />
        <div style={{ fontSize: '3.6rem', fontWeight: 900, lineHeight: 1 }}>Brus #{r.nr}</div>
        <div style={{ fontSize: '1.2rem', color: 'rgba(255,255,255,.75)' }}>Hemmelig brus 🤫</div>
      </div>
      <div style={{ display: 'grid', gap: '2vh', minWidth: 0 }}>
        <div style={{ fontSize: '2.2rem', fontWeight: 900, lineHeight: 1.1 }}>Smak – og gi karakter på mobilen! 📱</div>
        <div>
          <div style={{ height: '1.4rem', borderRadius: 99, background: 'rgba(255,255,255,.12)', overflow: 'hidden' }}>
            <div className="jb-skimmer" style={{ height: '100%', width: `${andel * 100}%`, transition: 'width .8s cubic-bezier(.2,1.2,.4,1)', borderRadius: 99 }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '.6rem', fontSize: '1.3rem', fontWeight: 700 }}>
            <span>
              <span key={stemt} className="jb-pop" style={{ display: 'inline-block', color: GULL, fontSize: '1.8rem' }}>
                {stemt}
              </span>{' '}
              av {aktive.length} har stemt
            </span>
            <span style={{ color: 'rgba(255,255,255,.7)' }}>{stemt === aktive.length ? 'Avsløres nå! 🥁' : 'Venter på resten …'}</span>
          </div>
        </div>
        <Navnevegg t={t} runde={r} />
      </div>
    </div>
  )
}

/** Store navnelapper. Ved smaking: grønn med ✅ når personen har stemt (ikke hva de stemte). */
function Navnevegg({ t, runde }: { t: Tilstand; runde?: Runde }) {
  const liste = t.deltakere.filter((d) => d.aktiv)
  const stor = liste.length <= 8
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.8rem', justifyContent: runde ? 'flex-start' : 'center' }}>
      {liste.map((d, i) => {
        const stemt = runde?.stemt.includes(d.id)
        return (
          <span
            key={`${d.id}-${stemt ? 'ja' : 'nei'}`}
            className={stemt ? 'jb-pop' : 'jb-inn'}
            style={{
              animationDelay: stemt ? '0ms' : `${i * 60}ms`,
              padding: stor ? '.55em 1em' : '.4em .75em',
              borderRadius: 999,
              fontSize: stor ? '1.5rem' : '1.1rem',
              fontWeight: 800,
              background: stemt ? 'rgba(47,179,107,.3)' : 'rgba(255,255,255,.08)',
              border: `2px solid ${stemt ? GRONN : 'rgba(255,255,255,.18)'}`,
              boxShadow: stemt ? `0 0 1.2rem rgba(47,179,107,.45)` : 'none',
            }}
          >
            {runde ? (stemt ? '✅ ' : '⏳ ') : d.telefon === false ? '📵 ' : '🎄 '}
            {d.navn}
          </span>
        )
      })}
    </div>
  )
}

/** Høyre del: resultatliste og en roterende utmerkelse. */
function Sidepanel({ t }: { t: Tilstand }) {
  const liste = useMemo(() => toppliste(t), [t])
  const hoy = useMemo(() => hoydepunkter(t), [t])
  const flip = useFlip(liste.map((b) => b.nr).join(','))
  const [indeks, setIndeks] = useState(0)
  useEffect(() => {
    if (hoy.length < 2) return
    const id = setInterval(() => setIndeks((i) => i + 1), 7000)
    return () => clearInterval(id)
  }, [hoy.length])
  const vist = hoy.length ? hoy[indeks % hoy.length] : null
  const maks = 8

  return (
    <aside style={{ display: 'grid', gridTemplateRows: 'minmax(0, 1fr) auto', gap: '1.6vh', minHeight: 0 }}>
      <section style={{ ...KORT, padding: '2vh 1.6vw', minHeight: 0, overflow: 'hidden' }}>
        <h2 style={{ margin: '0 0 1.4vh', fontSize: '1.7rem', fontWeight: 900 }}>🏆 Resultatliste</h2>
        {liste.length === 0 ? (
          <p style={{ fontSize: '1.3rem', color: 'rgba(255,255,255,.7)', margin: 0 }}>Lista fylles opp etter hvert som brusene avsløres.</p>
        ) : (
          <ol ref={flip} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '1.1vh' }}>
            {liste.slice(0, maks).map((b, i) => (
              <li key={b.nr} data-flip={b.nr} className="jb-inn" style={{ animationDelay: `${i * 70}ms`, display: 'grid', gridTemplateColumns: '2.6rem minmax(0, 1fr) auto', gap: '.9rem', alignItems: 'center' }}>
                <span
                  style={{
                    width: '2.4rem',
                    height: '2.4rem',
                    borderRadius: 99,
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 900,
                    fontSize: '1.15rem',
                    background: i === 0 ? `linear-gradient(135deg, #ffe08a, ${GULL})` : 'rgba(255,255,255,.12)',
                    color: i === 0 ? '#3a2500' : '#fff',
                  }}
                >
                  {i === 0 ? <span className="jb-krone">👑</span> : i + 1}
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: '1.3rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.navn}</div>
                  <div style={{ height: '.6rem', borderRadius: 99, background: 'rgba(255,255,255,.1)', marginTop: '.3rem', overflow: 'hidden' }}>
                    <div className="jb-vekst" style={{ height: '100%', width: `${b.snitt * 10}%`, borderRadius: 99, background: `linear-gradient(90deg, ${karakterFarge(b.snitt)}, ${karakterFarge(Math.min(10, b.snitt + 2))})`, transition: 'width .8s' }} />
                  </div>
                </div>
                <span style={{ fontSize: '2rem', fontWeight: 900, color: karakterFarge(b.snitt) }}>{formatSnitt(b.snitt)}</span>
              </li>
            ))}
          </ol>
        )}
        {liste.length > maks && <p style={{ margin: '1vh 0 0', color: 'rgba(255,255,255,.6)' }}>+ {liste.length - maks} til</p>}
      </section>
      <section style={{ ...KORT, padding: '1.8vh 1.6vw', minHeight: '7.5rem', display: 'grid', alignItems: 'center' }}>
        {vist ? (
          <div key={`${vist.tittel}-${indeks}`} className="jb-tv-bytt" style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '1.2rem', alignItems: 'center' }}>
            <span style={{ fontSize: '3.4rem' }} aria-hidden="true">
              {vist.ikon}
            </span>
            <div>
              <div style={{ color: GULL, fontWeight: 900, fontSize: '1.4rem' }}>{vist.tittel}</div>
              <div style={{ fontSize: '1.3rem', color: 'rgba(255,255,255,.88)' }}>{vist.tekst}</div>
            </div>
          </div>
        ) : (
          <div style={{ fontSize: '1.2rem', color: 'rgba(255,255,255,.7)' }}>🎖️ Utmerkelser dukker opp her: julebrusmester, strengeste dommer og mer.</div>
        )}
      </section>
    </aside>
  )
}

/** Rullende tekst nederst med dommernes snitt. */
function Ticker({ t }: { t: Tilstand }) {
  const dom = useMemo(() => dommere(t).sort((a, b) => b.snitt - a.snitt), [t])
  const tekst = dom.length
    ? dom.map((d) => `${d.navn}: snitt ${formatSnitt(d.snitt)}${d.favoritt ? ` · favoritt ${d.favoritt}` : ''}`).join('   ✦   ')
    : 'God jul! 🎄   ✦   Smak, gi karakter og se hvilken julebrus som vinner   ✦   Brusen avsløres når alle har stemt'
  const varighet = Math.max(20, tekst.length * 0.22)
  return (
    <div style={{ overflow: 'hidden', borderRadius: 999, background: 'rgba(0,0,0,.28)', border: '1px solid rgba(255,255,255,.12)', padding: '.55rem 0', whiteSpace: 'nowrap', fontSize: '1.15rem' }} aria-label="Dommernes snitt">
      <div className="jb-ticker" style={{ display: 'inline-block', animationDuration: `${varighet}s` }}>
        <span style={{ paddingRight: '4rem' }}>⚖️ {tekst}</span>
        <span style={{ paddingRight: '4rem' }} aria-hidden="true">
          ⚖️ {tekst}
        </span>
      </div>
    </div>
  )
}

function TvStil() {
  return (
    <style>{`
      .jb-tv-fokus:focus, .jb-tv-fokus:focus-visible { outline: .3rem solid ${GULL}; outline-offset: .3rem; }
      .jb-live { display: inline-flex; align-items: center; gap: .5rem; }
      .jb-prikk { width: .8rem; height: .8rem; border-radius: 50%; display: inline-block; animation: jb-puls 1.4s ease-in-out infinite; }
      @keyframes jb-puls { 50% { transform: scale(1.5); opacity: .5; } }
      .jb-ticker { animation-name: jb-ticker; animation-timing-function: linear; animation-iteration-count: infinite; }
      @keyframes jb-ticker { to { transform: translateX(-50%); } }
      .jb-tv-bytt { animation: jb-tv-bytt .6s ease both; }
      @keyframes jb-tv-bytt { from { opacity: 0; transform: translateX(2rem); } }
      .jb-tv-avslor > section { font-size: 1.45rem; gap: 2.2vh !important; }
      .jb-tv-avslor h2 { font-size: 5.2rem !important; }
      .jb-tv-avslor > section { box-shadow: none !important; border: 0 !important; background: none !important; backdrop-filter: none !important; }
      @media (prefers-reduced-motion: reduce) { .jb-ticker { animation: none !important; } }
    `}</style>
  )
}

const merke: CSSProperties = {
  padding: '.4em .9em',
  borderRadius: 999,
  border: '1px solid rgba(255,255,255,.18)',
  background: 'rgba(255,255,255,.08)',
  fontWeight: 800,
  fontSize: '1.05rem',
  whiteSpace: 'nowrap',
}

const tvKnapp: CSSProperties = {
  padding: '.7em 1.3em',
  borderRadius: '.6em',
  border: 0,
  background: `linear-gradient(135deg, #ffe08a, ${GULL} 60%, #e0a52c)`,
  color: '#3a2500',
  fontWeight: 900,
  fontSize: '1.6rem',
  cursor: 'pointer',
}
