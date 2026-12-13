// Julebrustest: blindtest av julebrus for familien. Verten viser en QR-kode, alle blir med med fornavn,
// verten serverer én brus om gangen (navnet holdes skjult), alle gir karakter 1–10, og brusen avsløres
// når alle har stemt. Statistikken oppdateres fortløpende for alle.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  aktivRunde,
  aktiveDeltakere,
  brusNavn,
  dommere,
  fordeling,
  formatSnitt,
  hoydepunkter,
  karakterFarge,
  karakterFra,
  KODE_MONSTER,
  rensKode,
  rensNavn,
  sisteAvslorte,
  toppliste,
  venterPaa,
  type Runde,
  type Tilstand,
} from '../features/julebrus'
import * as api from '../lib/julebrus'

const GULL = '#f5c451'
const ROD = '#e0303f'
const GRONN = '#2fb36b'
const KORT: CSSProperties = {
  background: 'linear-gradient(160deg, rgba(255,255,255,.10), rgba(255,255,255,.04))',
  border: '1px solid rgba(255,255,255,.14)',
  borderRadius: 22,
  padding: 18,
  boxShadow: '0 10px 30px rgba(0,0,0,.25)',
  backdropFilter: 'blur(6px)',
}

const FEILTEKST: Record<string, string> = {
  navn: 'Skriv inn et navn først.',
  navn_tatt: 'Det navnet er tatt. Legg til en initial, f.eks. «Anne B».',
  ukjent: 'Fant ingen julebrustest med den koden. Den kan være utløpt (slettes etter 14 dager).',
  fullt: 'Testen er full.',
  travelt: 'Det er travelt akkurat nå. Prøv igjen om litt.',
  pagaar: 'Alle må stemme på brusen som pågår før neste kan serveres.',
  ikke_vert: 'Bare verten kan gjøre dette.',
  lukket: 'Denne brusen er allerede avslørt.',
  ukjent_deltaker: 'Verten har satt deg på pause. Si fra, så slipper verten deg inn igjen.',
}

function feilmelding(f: unknown): string {
  if (typeof f === 'string' && FEILTEKST[f]) return FEILTEKST[f]
  return 'Fikk ikke kontakt med serveren. Sjekk nettet og prøv igjen.'
}

function joinUrl(kode: string) {
  return `${location.origin}${location.pathname}#julebrus/${kode}`
}

export default function Julebrus({ deler }: { deler: string[] }) {
  const kode = rensKode(deler[0] ?? '')
  return (
    <div className="julebrus" style={{ minHeight: '100dvh', color: '#fff', position: 'relative', overflowX: 'hidden', background: 'radial-gradient(ellipse at 50% -10%, #17386b 0%, #0b1e3d 45%, #050d1c 100%)' }}>
      <Stil />
      <Snofall />
      <div style={{ position: 'relative', zIndex: 1 }}>
        {KODE_MONSTER.test(kode) ? <Inngang key={kode} kode={kode} /> : <Start />}
      </div>
    </div>
  )
}

// ---------------- Startsiden ----------------

function Logo({ liten }: { liten?: boolean }) {
  return (
    <img
      src="/julebrus/logo.webp"
      alt="Julebrustest"
      style={{
        width: liten ? 'min(220px, 46vw)' : 'min(640px, 100%)',
        display: 'block',
        margin: liten ? 0 : '0 auto',
        filter: 'drop-shadow(0 6px 24px rgba(245,196,81,.25))',
      }}
    />
  )
}

function Start() {
  const [navn, setNavn] = useState('')
  const [kode, setKode] = useState('')
  const [feil, setFeil] = useState('')
  const [jobber, setJobber] = useState(false)
  const tidligere = api.mineTester()

  async function opprett() {
    const n = rensNavn(navn)
    if (!n) return setFeil(FEILTEKST.navn)
    setJobber(true)
    setFeil('')
    try {
      const s = await api.opprettTest(n)
      if (!s.ok) return setFeil(feilmelding(s.feil))
      api.lagrePlass(s.kode, { id: s.id, token: s.token, navn: n, vert: s.vert })
      location.hash = `#julebrus/${s.kode}`
    } catch {
      setFeil(feilmelding(null))
    } finally {
      setJobber(false)
    }
  }

  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '20px 16px 60px', display: 'grid', gap: 18 }}>
      <a href="#" style={{ color: 'rgba(255,255,255,.7)', textDecoration: 'none', fontWeight: 600 }}>
        ← Tavla
      </a>
      <Logo />
      <p style={{ textAlign: 'center', margin: 0, fontSize: '1.1rem', color: 'rgba(255,255,255,.85)' }}>
        Blindtest av julebrus for hele familien. Smak, gi karakter fra 1 til 10, og se hvilken brus som vinner. 🥤🎄
      </p>

      <section style={KORT}>
        <h2 style={h2}>🎅 Start en ny test</h2>
        <p style={dempet}>Du blir vert: du viser QR-koden, serverer brusene og stemmer selv også.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            opprett()
          }}
          style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}
        >
          <input value={navn} onChange={(e) => setNavn(e.target.value)} placeholder="Navnet ditt" maxLength={20} aria-label="Navnet ditt" style={felt} />
          <button type="submit" disabled={jobber} style={knapp(GULL, '#3a2500')}>
            {jobber ? 'Starter …' : 'Start julebrustest'}
          </button>
        </form>
      </section>

      <section style={KORT}>
        <h2 style={h2}>🙋 Bli med</h2>
        <p style={dempet}>Skann QR-koden hos verten, eller skriv inn koden på fire bokstaver.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (KODE_MONSTER.test(kode)) location.hash = `#julebrus/${kode}`
          }}
          style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}
        >
          <input
            value={kode}
            onChange={(e) => setKode(rensKode(e.target.value))}
            placeholder="KODE"
            aria-label="Kode"
            autoCapitalize="characters"
            style={{ ...felt, letterSpacing: '.3em', fontWeight: 800, textTransform: 'uppercase', flex: '0 1 180px' }}
          />
          <button type="submit" disabled={!KODE_MONSTER.test(kode)} style={knapp(ROD, '#fff')}>
            Bli med
          </button>
        </form>
      </section>

      {tidligere.length > 0 && (
        <section style={KORT}>
          <h2 style={h2}>🕰️ Fortsett</h2>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {tidligere.map((t) => (
              <a key={t.kode} href={`#julebrus/${t.kode}`} style={{ ...chip, textDecoration: 'none' }}>
                <b style={{ letterSpacing: '.15em' }}>{t.kode}</b> · {t.navn}
                {t.vert ? ' ⭐' : ''}
              </a>
            ))}
          </div>
        </section>
      )}
      {feil && <Feil>{feil}</Feil>}
      <p style={{ ...dempet, textAlign: 'center', fontSize: '.85rem' }}>
        Fornavnene og karakterene lagres på en server i EU og slettes automatisk etter 14 dager uten bruk.
      </p>
    </main>
  )
}

// ---------------- Bli med (fra QR) ----------------

function Inngang({ kode }: { kode: string }) {
  const [plass, setPlass] = useState(() => api.minPlass(kode))
  if (plass) return <Spill kode={kode} plass={plass} glem={() => (api.glemPlass(kode), setPlass(null))} />
  return <BliMed kode={kode} ferdig={setPlass} />
}

function BliMed({ kode, ferdig }: { kode: string; ferdig: (p: api.MinPlass) => void }) {
  const [navn, setNavn] = useState('')
  const [feil, setFeil] = useState('')
  const [jobber, setJobber] = useState(false)
  async function send() {
    const n = rensNavn(navn)
    if (!n) return setFeil(FEILTEKST.navn)
    setJobber(true)
    setFeil('')
    try {
      const s = await api.bliMed(kode, n)
      if (!s.ok) return setFeil(feilmelding(s.feil))
      const p = { id: s.id, token: s.token, navn: n }
      api.lagrePlass(kode, p)
      ferdig(p)
    } catch {
      setFeil(feilmelding(null))
    } finally {
      setJobber(false)
    }
  }
  return (
    <main style={{ maxWidth: 560, margin: '0 auto', padding: '24px 16px', display: 'grid', gap: 18 }}>
      <Logo />
      <section style={{ ...KORT, textAlign: 'center' }}>
        <div style={{ fontSize: '3rem' }} aria-hidden="true">
          🥤
        </div>
        <h1 style={{ ...h2, fontSize: '1.6rem' }}>Velkommen til julebrustesten!</h1>
        <p style={dempet}>
          Kode <b style={{ letterSpacing: '.2em', color: GULL }}>{kode}</b>. Skriv fornavnet ditt, så er du med.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            send()
          }}
          style={{ display: 'grid', gap: 12 }}
        >
          <input value={navn} onChange={(e) => setNavn(e.target.value)} placeholder="Fornavn" maxLength={20} aria-label="Fornavn" autoFocus style={{ ...felt, textAlign: 'center', fontSize: '1.3rem' }} />
          <button type="submit" disabled={jobber} style={{ ...knapp(GULL, '#3a2500'), fontSize: '1.2rem', padding: '16px' }}>
            {jobber ? 'Blir med …' : 'Bli med 🎄'}
          </button>
        </form>
      </section>
      {feil && <Feil>{feil}</Feil>}
      <a href="#julebrus" style={{ color: 'rgba(255,255,255,.7)', textAlign: 'center' }}>
        Start eller bli med i en annen test
      </a>
    </main>
  )
}

// ---------------- Selve testen ----------------

type Fane = 'smak' | 'stats' | 'inviter'

function useBred() {
  const [bred, setBred] = useState(() => window.innerWidth >= 960)
  useEffect(() => {
    const opp = () => setBred(window.innerWidth >= 960)
    window.addEventListener('resize', opp)
    return () => window.removeEventListener('resize', opp)
  }, [])
  return bred
}

function Spill({ kode, plass, glem }: { kode: string; plass: api.MinPlass; glem: () => void }) {
  const [t, setT] = useState<Tilstand | null>(null)
  const [skjult, setSkjult] = useState<Record<string, string>>({})
  const [fane, setFane] = useState<Fane>(plass.vert ? 'inviter' : 'smak')
  const [nett, setNett] = useState<'ok' | 'feil'>('ok')
  const [ukjent, setUkjent] = useState(false)
  const versjon = useRef(0)
  const bred = useBred()
  const erVert = !!plass.vert

  const hent = useCallback(async () => {
    try {
      const s = await api.hentTest(kode, versjon.current, plass.token)
      setNett('ok')
      if (!s.ok) {
        if (s.feil === 'ukjent') setUkjent(true)
        return
      }
      if (s.uendret) return
      versjon.current = s.versjon
      setT(s as Tilstand)
    } catch {
      setNett('feil')
    }
  }, [kode, plass.token])

  useEffect(() => {
    hent()
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') hent()
    }, 2000)
    const synlig = () => document.visibilityState === 'visible' && hent()
    document.addEventListener('visibilitychange', synlig)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', synlig)
    }
  }, [hent])

  // Verten får vite hva som er servert (skjult for de andre).
  const aktiv = t ? aktivRunde(t) : null
  useEffect(() => {
    if (!erVert || !aktiv || skjult[aktiv.nr]) return
    api.hentSkjult(kode, plass.vert!).then((s) => s.ok && s.skjult && setSkjult((f) => ({ ...f, ...s.skjult })))
  }, [erVert, aktiv, skjult, kode, plass.vert])

  if (ukjent) {
    return (
      <main style={{ maxWidth: 560, margin: '0 auto', padding: '24px 16px', display: 'grid', gap: 16 }}>
        <Logo />
        <Feil>{FEILTEKST.ukjent}</Feil>
        <button onClick={glem} style={knapp(GULL, '#3a2500')}>
          Til start
        </button>
      </main>
    )
  }
  if (!t) return <p style={{ padding: 40, textAlign: 'center' }}>Henter julebrustesten … 🥤</p>

  const etterHandling = () => {
    versjon.current = 0
    hent()
  }

  const smak = <Smak t={t} plass={plass} skjult={skjult} oppdater={etterHandling} />
  const stats = <Statistikk t={t} />
  const inviter = <Inviter t={t} plass={plass} oppdater={etterHandling} />
  const venstre = fane === 'inviter' ? inviter : smak

  return (
    <>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '10px 16px', maxWidth: 1240, margin: '0 auto' }}>
        <a href="#julebrus" aria-label="Til start">
          <Logo liten />
        </a>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'flex-end', fontSize: '.9rem', minWidth: 0 }}>
          {nett === 'feil' && <span style={{ ...chip, background: 'rgba(224,48,63,.3)' }}>📡 Mister nett …</span>}
          <span style={{ ...chip, padding: '5px 10px', maxWidth: '34vw', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', display: 'inline-block' }}>
            {erVert ? '⭐ ' : '🙂 '}
            {plass.navn}
          </span>
          <span style={{ ...chip, padding: '5px 10px', letterSpacing: '.14em', fontWeight: 800, color: GULL }}>{t.kode}</span>
        </div>
      </header>
      <main style={{ maxWidth: 1240, margin: '0 auto', padding: '6px 16px 120px' }}>
        {bred ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 20, alignItems: 'start' }}>
            <div>{venstre}</div>
            <div>{stats}</div>
          </div>
        ) : fane === 'smak' ? (
          smak
        ) : fane === 'stats' ? (
          stats
        ) : (
          inviter
        )}
      </main>
      <Meny fane={bred && fane === 'stats' ? 'smak' : fane} sett={setFane} bred={bred} venter={venterPaa(t).length} />
    </>
  )
}

function Meny({ fane, sett, bred, venter }: { fane: Fane; sett: (f: Fane) => void; bred: boolean; venter: number }) {
  const valg: { id: Fane; ikon: string; navn: string }[] = [
    { id: 'smak', ikon: '🥤', navn: bred ? 'Smak & stats' : 'Smak' },
    ...(bred ? [] : [{ id: 'stats' as Fane, ikon: '📊', navn: 'Statistikk' }]),
    { id: 'inviter', ikon: '📱', navn: 'Inviter' },
  ]
  return (
    <nav
      aria-label="Meny"
      style={{
        position: 'fixed',
        left: '50%',
        bottom: 'max(12px, env(safe-area-inset-bottom))',
        transform: 'translateX(-50%)',
        display: 'flex',
        gap: 6,
        padding: 6,
        borderRadius: 999,
        background: 'rgba(8,18,38,.82)',
        border: '1px solid rgba(255,255,255,.16)',
        boxShadow: '0 12px 40px rgba(0,0,0,.5)',
        backdropFilter: 'blur(12px)',
        zIndex: 20,
        width: 'min(460px, calc(100vw - 24px))',
      }}
    >
      {valg.map((v) => {
        const valgt = fane === v.id
        return (
          <button
            key={v.id}
            onClick={() => sett(v.id)}
            aria-current={valgt ? 'page' : undefined}
            style={{
              flex: 1,
              border: 0,
              borderRadius: 999,
              padding: '10px 6px',
              cursor: 'pointer',
              background: valgt ? `linear-gradient(135deg, ${ROD}, #b3122b)` : 'transparent',
              color: '#fff',
              font: '700 .95rem/1.1 var(--font-display, inherit)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 2,
              position: 'relative',
            }}
          >
            <span style={{ fontSize: '1.35rem' }} aria-hidden="true">
              {v.ikon}
            </span>
            {v.navn}
            {v.id === 'smak' && venter > 0 && (
              <span style={{ position: 'absolute', top: 2, right: '22%', background: GULL, color: '#3a2500', borderRadius: 999, fontSize: '.72rem', padding: '1px 6px' }}>{venter}</span>
            )}
          </button>
        )
      })}
    </nav>
  )
}

// ---------------- Smak-fanen ----------------

function Smak({ t, plass, skjult, oppdater }: { t: Tilstand; plass: api.MinPlass; skjult: Record<string, string>; oppdater: () => void }) {
  const aktiv = aktivRunde(t)
  const siste = sisteAvslorte(t)
  const erVert = !!plass.vert
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {aktiv ? (
        <AktivRunde t={t} r={aktiv} plass={plass} skjult={skjult[aktiv.nr]} oppdater={oppdater} />
      ) : siste ? (
        <Avsloring key={siste.nr} t={t} r={siste} />
      ) : (
        <section style={{ ...KORT, textAlign: 'center' }}>
          <div className="jb-flyt" style={{ fontSize: '4rem' }} aria-hidden="true">
            🍾
          </div>
          <h2 style={h2}>{erVert ? 'Klar for første brus?' : 'Venter på første brus …'}</h2>
          <p style={dempet}>
            {erVert
              ? 'Vis QR-koden under «Inviter» til alle er med, og server den første brusen her under.'
              : 'Verten skjenker snart. Brusnavnet holdes hemmelig til alle har gitt karakter.'}
          </p>
          <Deltakerliste t={t} />
        </section>
      )}
      {erVert && !aktiv && <Server t={t} plass={plass} oppdater={oppdater} />}
    </div>
  )
}

function AktivRunde({ t, r, plass, skjult, oppdater }: { t: Tilstand; r: Runde; plass: api.MinPlass; skjult?: string; oppdater: () => void }) {
  const lagret = t.mine[String(r.nr)] ?? null
  const [valgt, setValgt] = useState<number | null>(lagret)
  const [feil, setFeil] = useState('')
  const [visHemmelig, setVisHemmelig] = useState(false)
  useEffect(() => setValgt(lagret), [lagret])
  const meg = t.deltakere.find((d) => d.id === plass.id)
  const paPause = meg && !meg.aktiv
  const aktive = aktiveDeltakere(t)
  const antallStemt = aktive.filter((d) => r.stemt.includes(d.id)).length

  async function gi(k: number) {
    setValgt(k)
    setFeil('')
    try {
      const s = await api.stem(t.kode, plass.token, r.nr, k)
      if (!s.ok) setFeil(feilmelding(s.feil))
      oppdater()
    } catch {
      setFeil(feilmelding(null))
    }
  }

  async function tvingAvsloring() {
    if (!confirm('Avsløre brusen nå, selv om ikke alle har stemt?')) return
    const s = await api.avslor(t.kode, plass.vert!).catch(() => null)
    if (!s?.ok) setFeil(feilmelding(s?.feil))
    oppdater()
  }

  return (
    <section style={{ ...KORT, textAlign: 'center', display: 'grid', gap: 14 }}>
      <div>
        <div style={{ color: GULL, fontWeight: 800, letterSpacing: '.2em', fontSize: '.85rem' }}>RUNDE {r.nr}</div>
        <h2 style={{ ...h2, fontSize: 'clamp(2rem, 7vw, 3rem)', margin: '4px 0' }}>Brus #{r.nr}</h2>
        <div className="jb-flyt" style={{ fontSize: '4.2rem', lineHeight: 1 }} aria-hidden="true">
          🥤
        </div>
        <p style={{ ...dempet, margin: '6px 0 0' }}>Hemmelig brus! Smak, og gi karakter fra 1 til 10.</p>
      </div>

      {erVertKort(plass) && (
        <button
          onClick={() => setVisHemmelig((v) => !v)}
          style={{ ...chip, justifySelf: 'center', cursor: 'pointer', border: `1px dashed ${GULL}` }}
          aria-label="Vis eller skjul hva som er servert"
        >
          🤫 Servert:{' '}
          <b style={{ filter: visHemmelig ? 'none' : 'blur(7px)', transition: 'filter .2s' }}>{skjult ?? '…'}</b>
        </button>
      )}

      {paPause ? (
        <Feil>{FEILTEKST.ukjent_deltaker}</Feil>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }} role="group" aria-label="Gi karakter">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((k) => {
            const er = valgt === k
            return (
              <button
                key={k}
                onClick={() => gi(k)}
                aria-pressed={er}
                className="jb-karakter"
                style={{
                  aspectRatio: '1',
                  border: er ? '3px solid #fff' : '1px solid rgba(255,255,255,.2)',
                  borderRadius: 18,
                  background: er ? karakterFarge(k) : `color-mix(in srgb, ${karakterFarge(k)} 28%, transparent)`,
                  color: '#fff',
                  font: '800 clamp(1.4rem, 5vw, 2rem)/1 var(--font-display, inherit)',
                  cursor: 'pointer',
                  transform: er ? 'scale(1.08)' : 'none',
                  boxShadow: er ? `0 0 24px ${karakterFarge(k)}` : 'none',
                  transition: 'transform .15s, box-shadow .15s',
                }}
              >
                {k}
              </button>
            )
          })}
        </div>
      )}
      {valgt != null && !paPause && (
        <p style={{ margin: 0, fontWeight: 700 }}>
          Du ga <span style={{ color: karakterFarge(valgt) }}>{valgt}</span>. Du kan endre helt til alle har stemt.
        </p>
      )}

      <div>
        <div style={{ height: 10, borderRadius: 99, background: 'rgba(255,255,255,.12)', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${aktive.length ? (antallStemt / aktive.length) * 100 : 0}%`, background: `linear-gradient(90deg, ${ROD}, ${GULL})`, transition: 'width .4s' }} />
        </div>
        <p style={{ ...dempet, margin: '8px 0' }}>
          {antallStemt} av {aktive.length} har stemt
        </p>
        <Deltakerliste t={t} runde={r} />
      </div>
      {erVertKort(plass) && (
        <button onClick={tvingAvsloring} style={{ ...knapp('transparent', '#fff'), border: '1px solid rgba(255,255,255,.3)', justifySelf: 'center' }}>
          Avslør nå (uten å vente)
        </button>
      )}
      {feil && <Feil>{feil}</Feil>}
    </section>
  )
}

const erVertKort = (p: api.MinPlass) => !!p.vert

function Deltakerliste({ t, runde }: { t: Tilstand; runde?: Runde }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
      {t.deltakere.map((d) => {
        const stemt = runde?.stemt.includes(d.id)
        return (
          <span
            key={d.id}
            style={{
              ...chip,
              opacity: d.aktiv ? 1 : 0.45,
              background: stemt ? 'rgba(47,179,107,.28)' : 'rgba(255,255,255,.08)',
              borderColor: stemt ? GRONN : 'rgba(255,255,255,.15)',
            }}
          >
            {runde ? (stemt ? '✅ ' : d.aktiv ? '⏳ ' : '💤 ') : '🎄 '}
            {d.navn}
          </span>
        )
      })}
    </div>
  )
}

function Avsloring({ t, r }: { t: Tilstand; r: Runde }) {
  const stemmer = r.stemmer ?? []
  const s = stemmer.length ? stemmer.reduce((a, b) => a + b.k, 0) / stemmer.length : 0
  const plass = toppliste(t).findIndex((b) => b.nr === r.nr) + 1
  const [konfetti, setKonfetti] = useState(false)
  useEffect(() => {
    // Konfetti bare første gang denne brusen avsløres på denne enheten.
    const nokkel = `tavla.julebrus.sett.${t.kode}.${r.nr}`
    try {
      if (sessionStorage.getItem(nokkel)) return
      sessionStorage.setItem(nokkel, '1')
    } catch {
      /* uten lagring: vis konfetti likevel */
    }
    setKonfetti(true)
  }, [t.kode, r.nr])
  useEffect(() => {
    if (!konfetti) return
    const id = setTimeout(() => setKonfetti(false), 4500)
    return () => clearTimeout(id)
  }, [konfetti])
  const navn = (id: number) => t.deltakere.find((d) => d.id === id)?.navn ?? '?'
  return (
    <section className="jb-avslor" style={{ ...KORT, textAlign: 'center', display: 'grid', gap: 12, border: `1px solid ${GULL}`, boxShadow: `0 0 60px rgba(245,196,81,.25)` }}>
      {konfetti && <Konfetti />}
      <div style={{ color: GULL, fontWeight: 800, letterSpacing: '.2em', fontSize: '.85rem' }}>BRUS #{r.nr} VAR …</div>
      <h2 className="jb-glans" style={{ margin: 0, font: '900 clamp(2.2rem, 9vw, 3.6rem)/1.05 var(--font-display, inherit)' }}>
        {brusNavn(r)}
      </h2>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 10 }}>
        <span style={{ font: '900 clamp(3rem, 12vw, 4.5rem)/1 var(--font-display, inherit)', color: karakterFarge(s) }}>{formatSnitt(s)}</span>
        <span style={dempet}>i snitt</span>
      </div>
      {plass > 0 && <p style={{ margin: 0, fontWeight: 700 }}>{plass === 1 ? '👑 Ligger på 1. plass!' : `Plass ${plass} av ${toppliste(t).length} så langt`}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
        {[...stemmer]
          .sort((a, b) => b.k - a.k)
          .map((x) => (
            <span key={x.d} style={{ ...chip, background: `color-mix(in srgb, ${karakterFarge(x.k)} 35%, transparent)`, borderColor: karakterFarge(x.k) }}>
              {navn(x.d)} <b style={{ marginLeft: 4 }}>{x.k}</b>
            </span>
          ))}
      </div>
      <p style={{ ...dempet, margin: 0 }}>Venter på neste brus fra verten … 🎄</p>
    </section>
  )
}

function Server({ t, plass, oppdater }: { t: Tilstand; plass: api.MinPlass; oppdater: () => void }) {
  const [navn, setNavn] = useState('')
  const [feil, setFeil] = useState('')
  const [jobber, setJobber] = useState(false)
  const nr = t.runder.length + 1
  async function send() {
    const n = rensNavn(navn, 40)
    if (!n) return setFeil('Skriv hvilken brus du serverer (bare du ser det).')
    setJobber(true)
    setFeil('')
    try {
      const s = await api.nyRunde(t.kode, plass.vert!, n)
      if (!s.ok) return setFeil(feilmelding(s.feil))
      setNavn('')
      oppdater()
    } catch {
      setFeil(feilmelding(null))
    } finally {
      setJobber(false)
    }
  }
  return (
    <section style={{ ...KORT, border: `1px dashed ${GULL}` }}>
      <h2 style={h2}>⭐ Server brus #{nr}</h2>
      <p style={dempet}>Skriv hva du skjenker. Navnet er hemmelig til alle har stemt.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
        style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}
      >
        <input value={navn} onChange={(e) => setNavn(e.target.value)} placeholder="F.eks. Mack julebrus" maxLength={40} aria-label="Hvilken brus" autoComplete="off" style={felt} />
        <button type="submit" disabled={jobber} style={knapp(GULL, '#3a2500')}>
          {jobber ? 'Skjenker …' : `Server brus #${nr} 🥤`}
        </button>
      </form>
      {feil && <Feil>{feil}</Feil>}
    </section>
  )
}

// ---------------- Inviter-fanen ----------------

function Inviter({ t, plass, oppdater }: { t: Tilstand; plass: api.MinPlass; oppdater: () => void }) {
  const url = joinUrl(t.kode)
  const [kopiert, setKopiert] = useState(false)
  const erVert = !!plass.vert
  async function del() {
    try {
      if (navigator.share) await navigator.share({ title: 'Julebrustest', text: 'Bli med på julebrustesten!', url })
      else {
        await navigator.clipboard.writeText(url)
        setKopiert(true)
      }
    } catch {
      /* avbrutt */
    }
  }
  async function veksle(id: number, aktiv: boolean) {
    await api.settAktiv(t.kode, plass.vert!, id, aktiv).catch(() => null)
    oppdater()
  }
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <section style={{ ...KORT, textAlign: 'center', display: 'grid', gap: 12, justifyItems: 'center' }}>
        <h2 style={h2}>📱 Skann for å bli med</h2>
        <div style={{ background: '#fff', padding: 16, borderRadius: 22, boxShadow: `0 0 0 6px ${ROD}, 0 0 0 12px ${GULL}, 0 20px 50px rgba(0,0,0,.5)` }}>
          <QRCodeSVG value={url} size={Math.min(300, window.innerWidth - 110)} level="M" fgColor="#0b1e3d" />
        </div>
        <div style={{ font: '900 2.6rem/1 var(--font-display, inherit)', letterSpacing: '.3em', color: GULL, marginTop: 8 }}>{t.kode}</div>
        <p style={{ ...dempet, margin: 0, wordBreak: 'break-all' }}>{url.replace(/^https?:\/\//, '')}</p>
        <button onClick={del} style={knapp(ROD, '#fff')}>
          {kopiert ? 'Lenke kopiert ✓' : 'Del lenken'}
        </button>
      </section>
      <section style={KORT}>
        <h2 style={h2}>
          👨‍👩‍👧‍👦 Med i testen ({aktiveDeltakere(t).length})
        </h2>
        {erVert ? (
          <>
            <p style={dempet}>Har noen gått fra bordet? Sett dem på pause, så venter ikke runden på dem. Karakterene deres beholdes.</p>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
              {t.deltakere.map((d) => (
                <li key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, ...chip, borderRadius: 14 }}>
                  <span style={{ opacity: d.aktiv ? 1 : 0.5 }}>
                    {d.aktiv ? '🎄' : '💤'} {d.navn}
                    {d.id === plass.id ? ' (deg)' : ''}
                  </span>
                  {d.id !== plass.id && (
                    <button onClick={() => veksle(d.id, !d.aktiv)} style={{ ...knapp('rgba(255,255,255,.12)', '#fff'), padding: '6px 12px', fontSize: '.9rem' }}>
                      {d.aktiv ? 'Pause' : 'Ta med igjen'}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <Deltakerliste t={t} />
        )}
      </section>
    </div>
  )
}

// ---------------- Statistikk ----------------

function Statistikk({ t }: { t: Tilstand }) {
  const liste = useMemo(() => toppliste(t), [t])
  const hoy = useMemo(() => hoydepunkter(t), [t])
  const ford = useMemo(() => fordeling(t), [t])
  const dom = useMemo(() => dommere(t).sort((a, b) => b.snitt - a.snitt), [t])
  const avslorte = t.runder.filter((r) => r.avslort)
  const maksFord = Math.max(1, ...ford)

  if (liste.length === 0) {
    return (
      <section style={{ ...KORT, textAlign: 'center' }}>
        <div style={{ fontSize: '3rem' }} aria-hidden="true">
          📊
        </div>
        <h2 style={h2}>Statistikken kommer!</h2>
        <p style={dempet}>Så snart den første brusen er avslørt, dukker resultatlista og morsomme utmerkelser opp her.</p>
      </section>
    )
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <section style={KORT}>
        <h2 style={h2}>🏆 Resultatliste</h2>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
          {liste.map((b, i) => (
            <li key={b.nr} className="jb-inn" style={{ display: 'grid', gridTemplateColumns: '40px 1fr auto', alignItems: 'center', gap: 10, animationDelay: `${i * 60}ms` }}>
              <span
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 99,
                  display: 'grid',
                  placeItems: 'center',
                  fontWeight: 900,
                  background: i === 0 ? `linear-gradient(135deg, #ffe08a, ${GULL})` : 'rgba(255,255,255,.12)',
                  color: i === 0 ? '#3a2500' : '#fff',
                }}
              >
                {i === 0 ? '👑' : i + 1}
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.navn}</div>
                <div style={{ height: 10, borderRadius: 99, background: 'rgba(255,255,255,.1)', marginTop: 4, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${b.snitt * 10}%`, background: `linear-gradient(90deg, ${karakterFarge(b.snitt)}, ${karakterFarge(Math.min(10, b.snitt + 2))})`, borderRadius: 99, transition: 'width .6s' }} />
                </div>
              </div>
              <span style={{ font: '900 1.5rem/1 var(--font-display, inherit)', color: karakterFarge(b.snitt) }}>{formatSnitt(b.snitt)}</span>
            </li>
          ))}
        </ol>
      </section>

      {hoy.length > 0 && (
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10 }}>
          {hoy.map((h) => (
            <div key={h.tittel} className="jb-inn" style={{ ...KORT, padding: 14 }}>
              <div style={{ fontSize: '1.8rem' }} aria-hidden="true">
                {h.ikon}
              </div>
              <div style={{ fontWeight: 800, color: GULL }}>{h.tittel}</div>
              <div style={{ color: 'rgba(255,255,255,.85)' }}>{h.tekst}</div>
            </div>
          ))}
        </section>
      )}

      <section style={KORT}>
        <h2 style={h2}>🎯 Karakterene som er gitt</h2>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 130 }}>
          {ford.map((n, i) => (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
              <span style={{ fontSize: '.8rem', color: 'rgba(255,255,255,.75)' }}>{n || ''}</span>
              <div style={{ width: '100%', height: `${(n / maksFord) * 90}%`, minHeight: n ? 4 : 0, background: karakterFarge(i + 1), borderRadius: '8px 8px 3px 3px', transition: 'height .5s' }} />
              <span style={{ fontWeight: 800 }}>{i + 1}</span>
            </div>
          ))}
        </div>
      </section>

      <section style={KORT}>
        <h2 style={h2}>🧾 Alle karakterer</h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'separate', borderSpacing: 4, width: '100%', fontSize: '.95rem' }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', padding: 4 }}>Brus</th>
                {t.deltakere.map((d) => (
                  <th key={d.id} style={{ padding: 4, fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {d.navn}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {avslorte.map((r) => (
                <tr key={r.nr}>
                  <td style={{ padding: 4, fontWeight: 700, whiteSpace: 'nowrap' }}>{brusNavn(r)}</td>
                  {t.deltakere.map((d) => {
                    const k = karakterFra(r, d.id)
                    return (
                      <td key={d.id} style={{ textAlign: 'center', padding: '6px 4px', borderRadius: 8, fontWeight: 800, background: k ? karakterFarge(k) : 'rgba(255,255,255,.05)', color: k ? '#fff' : 'rgba(255,255,255,.3)' }}>
                        {k ?? '–'}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {dom.length > 0 && (
        <section style={KORT}>
          <h2 style={h2}>⚖️ Dommerne</h2>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
            {dom.map((d) => (
              <li key={d.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <span>
                  <b>{d.navn}</b>
                  {d.favoritt && <span style={{ color: 'rgba(255,255,255,.7)' }}> · favoritt: {d.favoritt}</span>}
                </span>
                <span style={{ fontWeight: 800, color: karakterFarge(d.snitt) }}>snitt {formatSnitt(d.snitt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

// ---------------- Pynt ----------------

function Feil({ children }: { children: ReactNode }) {
  return (
    <p role="alert" style={{ margin: 0, padding: '10px 14px', borderRadius: 14, background: 'rgba(224,48,63,.22)', border: '1px solid rgba(224,48,63,.6)' }}>
      {children}
    </p>
  )
}

function Snofall() {
  const fnugg = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        venstre: (i * 37) % 100,
        storrelse: 4 + ((i * 7) % 8),
        tid: 9 + ((i * 13) % 12),
        forsinkelse: -((i * 17) % 20),
        drift: ((i % 5) - 2) * 18,
      })),
    [],
  )
  return (
    <div aria-hidden="true" style={{ position: 'fixed', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 0 }}>
      {fnugg.map((f, i) => (
        <span
          key={i}
          className="jb-sno"
          style={
            {
              left: `${f.venstre}%`,
              width: f.storrelse,
              height: f.storrelse,
              animationDuration: `${f.tid}s`,
              animationDelay: `${f.forsinkelse}s`,
              '--drift': `${f.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

function Konfetti() {
  const biter = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        venstre: Math.random() * 100,
        farge: [GULL, ROD, GRONN, '#ffffff', '#7cc4ff'][i % 5],
        tid: 2.2 + Math.random() * 1.8,
        forsinkelse: Math.random() * 0.6,
        rotasjon: Math.random() * 720 - 360,
      })),
    [],
  )
  return (
    <div aria-hidden="true" style={{ position: 'fixed', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 30 }}>
      {biter.map((b, i) => (
        <span
          key={i}
          className="jb-konfetti"
          style={
            {
              left: `${b.venstre}%`,
              background: b.farge,
              animationDuration: `${b.tid}s`,
              animationDelay: `${b.forsinkelse}s`,
              '--rot': `${b.rotasjon}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

function Stil() {
  return (
    <style>{`
      .julebrus button:disabled { opacity: .55; cursor: default; }
      .julebrus input::placeholder { color: rgba(255,255,255,.45); }
      .jb-sno { position: absolute; top: -12px; border-radius: 50%; background: rgba(255,255,255,.8); filter: blur(.5px); animation-name: jb-fall; animation-timing-function: linear; animation-iteration-count: infinite; }
      @keyframes jb-fall { to { transform: translate(var(--drift), 105vh); } }
      .jb-konfetti { position: absolute; top: -20px; width: 10px; height: 16px; border-radius: 3px; animation-name: jb-konfetti; animation-timing-function: cubic-bezier(.2,.6,.4,1); animation-fill-mode: both; }
      @keyframes jb-konfetti { to { transform: translateY(105vh) rotate(var(--rot)); opacity: .9; } }
      .jb-flyt { animation: jb-flyt 2.6s ease-in-out infinite; display: inline-block; }
      @keyframes jb-flyt { 50% { transform: translateY(-8px) rotate(-6deg); } }
      .jb-avslor { animation: jb-pop .6s cubic-bezier(.2,1.4,.4,1) both; }
      @keyframes jb-pop { from { transform: scale(.85); opacity: 0; } }
      .jb-glans { background: linear-gradient(100deg, #ffe08a 20%, #fff 40%, ${GULL} 60%, #ffe08a 80%); background-size: 250% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: jb-glans 3s linear infinite; }
      @keyframes jb-glans { to { background-position: -250% 0; } }
      .jb-inn { animation: jb-inn .45s ease both; }
      @keyframes jb-inn { from { transform: translateY(8px); opacity: 0; } }
      .jb-karakter:active { transform: scale(.94) !important; }
      @media (prefers-reduced-motion: reduce) {
        .jb-sno, .jb-konfetti, .jb-flyt, .jb-glans, .jb-avslor, .jb-inn { animation: none !important; }
        .jb-sno, .jb-konfetti { display: none; }
      }
    `}</style>
  )
}

// ---------------- Stiler ----------------

const h2: CSSProperties = { margin: '0 0 8px', font: '800 1.35rem/1.2 var(--font-display, inherit)' }
const dempet: CSSProperties = { color: 'rgba(255,255,255,.72)', margin: '0 0 12px' }
const chip: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '6px 12px',
  borderRadius: 999,
  background: 'rgba(255,255,255,.08)',
  border: '1px solid rgba(255,255,255,.15)',
  color: '#fff',
  fontWeight: 600,
}
const felt: CSSProperties = {
  flex: '1 1 200px',
  minWidth: 0,
  padding: '13px 16px',
  borderRadius: 14,
  border: '1px solid rgba(255,255,255,.25)',
  background: 'rgba(255,255,255,.08)',
  color: '#fff',
  fontSize: '1.1rem',
}
function knapp(bakgrunn: string, farge: string): CSSProperties {
  return {
    padding: '13px 20px',
    borderRadius: 14,
    border: 0,
    background: bakgrunn === GULL ? `linear-gradient(135deg, #ffe08a, ${GULL} 60%, #e0a52c)` : bakgrunn === ROD ? `linear-gradient(135deg, #ff5a68, ${ROD} 60%, #b3122b)` : bakgrunn,
    color: farge,
    font: '800 1.05rem/1.1 var(--font-display, inherit)',
    cursor: 'pointer',
    boxShadow: bakgrunn === 'transparent' ? 'none' : '0 6px 18px rgba(0,0,0,.3)',
  }
}
