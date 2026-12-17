import { useMemo, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  antallBingo,
  innebygdeLister,
  kanVisesSomQr,
  lagBrett,
  lagElevSti,
  lesElevSti,
  lesOrdlister,
  listeTilTekst,
  muligeStorrelser,
  parseOrdliste,
  unikeSvar,
  type ElevOppsett,
  type Ordliste,
  type Ordpar,
} from '../features/ordbingo'
import { lagKlasseId } from '../features/klasser'
import { trekk } from '../features/tilfeldig'
import VerktoySide from '../components/VerktoySide'
import { etikett, felt, knapp, panel, primar } from '../components/stil'
import { useLagret } from '../lib/lagring'

/** `#ordbingo` = lærerens opprop, `#ordbingo/elev/<str>/<navn>/<svar>` = elevbrett, `#ordbingo/utskrift` = brett på papir. */
export default function Ordbingo({ deler }: { deler: string[] }) {
  if (deler[0] === 'elev') return <Elevbrett oppsett={lesElevSti(deler.slice(1))} />
  if (deler[0] === 'utskrift') return <Utskrift />
  return <Opprop />
}

// ---------- Lister og innstillinger (deles av opprop og utskrift)

function useOrdlister() {
  const [egne, setEgne] = useLagret<Ordliste[]>('tavla.ordlister', [], lesOrdlister)
  const [valgtId, setValgtId] = useLagret<string>('tavla.valgtOrdliste', innebygdeLister[0].id)
  const [str, setStr] = useLagret<number>('tavla.ordbingoStorrelse', 4)
  const alle = [...egne, ...innebygdeLister]
  const valgt = alle.find((l) => l.id === valgtId) ?? innebygdeLister[0]
  const storrelser = muligeStorrelser(valgt.par)
  const brukStr = storrelser.includes(str) ? str : storrelser[storrelser.length - 1] ?? 3
  return { egne, setEgne, alle, valgt, setValgtId, storrelser, str: brukStr, setStr }
}
type Lister = ReturnType<typeof useOrdlister>

function Innstillinger({ l, onRediger }: { l: Lister; onRediger: (liste: Ordliste | 'ny') => void }) {
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
      <select id="ob-liste" value={l.valgt.id} onChange={(e) => l.setValgtId(e.target.value)} style={{ ...felt, width: 'auto', maxWidth: '100%' }} aria-label="Ordliste">
        {l.egne.length > 0 && (
          <optgroup label="Mine lister">
            {l.egne.map((x) => <option key={x.id} value={x.id}>{x.navn} ({x.par.length})</option>)}
          </optgroup>
        )}
        <optgroup label="Ferdige lister">
          {innebygdeLister.map((x) => <option key={x.id} value={x.id}>{x.navn}</option>)}
        </optgroup>
      </select>
      {l.storrelser.length > 0 && (
        <select id="ob-str" value={l.str} onChange={(e) => l.setStr(Number(e.target.value))} style={{ ...felt, width: 'auto' }} aria-label="Brettstørrelse">
          {l.storrelser.map((s) => <option key={s} value={s}>{s}×{s} brett</option>)}
        </select>
      )}
      {l.valgt.innebygd ? (
        <button style={{ ...knapp, padding: '8px 12px' }} onClick={() => onRediger({ ...l.valgt, id: '', navn: `${l.valgt.navn} (kopi)`, innebygd: false })}>Lag kopi</button>
      ) : (
        <button style={{ ...knapp, padding: '8px 12px' }} onClick={() => onRediger(l.valgt)}>Rediger</button>
      )}
      <button style={{ ...knapp, padding: '8px 12px' }} onClick={() => onRediger('ny')}>+ Ny liste</button>
    </div>
  )
}

function ListeSkjema({ start, l, onFerdig }: { start: Ordliste | 'ny'; l: Lister; onFerdig: () => void }) {
  const eksisterende = start !== 'ny' && start.id ? start : null
  const [navn, setNavn] = useState(start === 'ny' ? '' : start.navn)
  const [tekst, setTekst] = useState(start === 'ny' ? '' : listeTilTekst(start.par))
  const [bekreft, setBekreft] = useState(false)
  const par = parseOrdliste(tekst)
  const ulike = unikeSvar(par).length
  const kanLagre = navn.trim() && ulike >= 9

  function lagre() {
    if (!kanLagre) return
    if (eksisterende) {
      l.setEgne(l.egne.map((x) => (x.id === eksisterende.id ? { ...x, navn: navn.trim(), par } : x)))
    } else {
      const id = 'egen-' + lagKlasseId(navn, l.alle.map((x) => x.id.replace(/^egen-/, '')))
      l.setEgne([{ id, navn: navn.trim(), par }, ...l.egne])
      l.setValgtId(id)
    }
    onFerdig()
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); lagre() }} style={{ ...panel, display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 640 }}>
      <h2 style={{ margin: 0, font: '700 1.15rem/1.2 var(--font-display)' }}>{eksisterende ? 'Rediger liste' : 'Ny ordliste'}</h2>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ fontSize: '.9rem', color: 'var(--color-dempet)' }}>Navn</span>
        <input id="ob-navn" value={navn} onChange={(e) => setNavn(e.target.value)} placeholder="Dyr på engelsk" style={felt} />
      </label>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ fontSize: '.9rem', color: 'var(--color-dempet)' }}>
          Ett par per linje: <strong style={{ color: 'var(--color-tekst)' }}>det du roper opp = det elevene finner</strong>. Bare ett ord på linja gir samme ord på begge sider. Du kan også lime inn to kolonner fra et regneark.
        </span>
        <textarea id="ob-tekst" value={tekst} onChange={(e) => setTekst(e.target.value)} rows={10} placeholder={'hund = dog\nkatt = cat\nhest = horse\n…'} style={{ ...felt, resize: 'vertical', fontFamily: 'var(--font-mono)', fontSize: '.9rem' }} />
      </label>
      <p style={{ margin: 0, fontSize: '.85rem', color: ulike >= 9 ? 'var(--color-svak)' : 'var(--color-dev)' }}>
        {par.length} par, {ulike} ulike svar. {ulike < 9 ? `Trenger minst 9 ulike svar (3×3-brett).` : `Holder til ${muligeStorrelser(par).map((s) => `${s}×${s}`).join(', ')}.`}
        {' '}Lista lagres bare i denne nettleseren.
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="submit" style={{ ...primar, opacity: kanLagre ? 1 : 0.5 }} disabled={!kanLagre}>Lagre liste</button>
        <button type="button" style={knapp} onClick={onFerdig}>Avbryt</button>
        {eksisterende && (bekreft
          ? <button type="button" style={{ ...knapp, color: '#ff8a80' }} onClick={() => { l.setEgne(l.egne.filter((x) => x.id !== eksisterende.id)); l.setValgtId(innebygdeLister[0].id); onFerdig() }}>Ja, slett lista</button>
          : <button type="button" style={knapp} onClick={() => setBekreft(true)}>Slett</button>)}
      </div>
    </form>
  )
}

// ---------- Lærerens opprop

function Opprop() {
  const l = useOrdlister()
  const [redigerer, setRedigerer] = useState<Ordliste | 'ny' | null>(null)
  const [oppropt, setOppropt] = useState<Ordpar[]>([])
  const [visSvar, setVisSvar] = useState(false)
  const [visQr, setVisQr] = useState(false)
  const [forrigeListe, setForrigeListe] = useState(l.valgt.id)
  if (forrigeListe !== l.valgt.id) {
    // Ny liste = nytt spill
    setForrigeListe(l.valgt.id)
    setOppropt([])
    setVisSvar(false)
  }

  const naa = oppropt[oppropt.length - 1]
  const igjen = l.valgt.par.length - oppropt.length
  const spillbar = l.storrelser.length > 0
  const elevUrl = `${location.origin}/#${lagElevSti(l.valgt.navn, l.str, l.valgt.par.map((p) => p.svar))}`

  const qrMulig = kanVisesSomQr(elevUrl)

  function neste() {
    if (!igjen) return
    const { valgt } = trekk(l.valgt.par, oppropt)
    if (valgt) setOppropt([...oppropt, valgt])
    setVisSvar(false)
  }

  return (
    <VerktoySide tittel="Ordbingo" verktoy={<a href="#ordbingo/utskrift" style={knapp}>Skriv ut brett</a>}>
      {redigerer ? (
        <ListeSkjema start={redigerer} l={l} onFerdig={() => setRedigerer(null)} />
      ) : (
        <>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
            <Innstillinger l={l} onRediger={setRedigerer} />
            {spillbar && <button style={knapp} onClick={() => setVisQr(!visQr)}>{visQr ? 'Skjul QR' : 'QR til elevbrett'}</button>}
          </div>

          {!spillbar && (
            <p role="status" style={{ margin: 0, color: 'var(--color-dev)' }}>Lista har for få ulike svar til et brett. Legg til flere ord (minst 9).</p>
          )}

          {visQr && spillbar && (
            <div style={{ ...panel, display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
              {qrMulig && (
                <div style={{ background: '#fff', padding: 14, borderRadius: 16, lineHeight: 0 }}>
                  <QRCodeSVG value={elevUrl} size={elevUrl.length > 900 ? 260 : 200} level="L" />
                </div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: '46ch' }}>
                {qrMulig ? (
                  <p style={{ margin: 0, color: 'var(--color-dempet)' }}>
                    Elevene skanner koden og får hvert sitt tilfeldige {l.str}×{l.str}-brett fra «{l.valgt.navn}». Ingen innlogging, ingenting lagres.
                  </p>
                ) : (
                  <p role="status" style={{ margin: 0, color: 'var(--color-dev)' }}>
                    Lista er for lang for en QR-kode. Åpne elevlenken eller bruk papirbrett.
                  </p>
                )}
                {qrMulig && elevUrl.length > 1800 && (
                  <p style={{ margin: 0, fontSize: '.85rem', color: 'var(--color-dev)' }}>Lista er lang, så QR-koden blir tett. Gå nærmere tavla, eller del ut papirbrett.</p>
                )}
                <a style={{ ...knapp, alignSelf: 'flex-start' }} href={elevUrl} target="_blank" rel="noopener noreferrer">Åpne elevbrett</a>
              </div>
            </div>
          )}

          {spillbar && (
            <>
              <div style={{ ...panel, minHeight: 280, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, textAlign: 'center' }}>
                {naa ? (
                  <>
                    <span style={etikett}>Nr. {oppropt.length} · {l.valgt.navn}</span>
                    <div style={{ font: '700 clamp(3rem, 12vw, 7.5rem)/1.05 var(--font-display)', letterSpacing: '-0.02em', wordBreak: 'break-word' }}>{naa.sporsmal}</div>
                    <div style={{ minHeight: '2.4rem', font: '600 clamp(1.4rem, 4vw, 2.2rem)/1.2 var(--font-display)', color: 'var(--color-live)' }}>
                      {visSvar && naa.svar !== naa.sporsmal ? naa.svar : ''}
                    </div>
                  </>
                ) : (
                  <p style={{ margin: 0, color: 'var(--color-dempet)', maxWidth: '46ch' }}>
                    Velg en liste, og la elevene scanne QR-koden eller del ut papirbrett. Trykk «Første ord» når alle er klare.
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <button style={{ ...primar, fontSize: '1.1rem', padding: '14px 28px' }} onClick={neste} disabled={!igjen}>
                  {naa ? 'Neste ord' : 'Første ord'}
                </button>
                {naa && naa.svar !== naa.sporsmal && <button style={knapp} onClick={() => setVisSvar(!visSvar)}>{visSvar ? 'Skjul svar' : 'Vis svar'}</button>}
                {oppropt.length > 0 && <button style={knapp} onClick={() => { setOppropt([]); setVisSvar(false) }}>Nytt spill</button>}
                <span style={{ color: 'var(--color-dempet)', fontSize: '.9rem' }}>{igjen} igjen</span>
              </div>

              {oppropt.length > 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <span style={etikett}>Ropt opp (bruk lista til å sjekke en bingo)</span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {oppropt.slice(0, -1).reverse().map((p) => (
                      <span key={p.sporsmal} style={{ padding: '5px 11px', borderRadius: 999, border: '1px solid var(--color-glass-kant)', fontSize: '.88rem' }}>
                        {p.sporsmal === p.svar ? <strong>{p.svar}</strong> : <>{p.sporsmal} → <strong>{p.svar}</strong></>}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
    </VerktoySide>
  )
}

// ---------- Brett

function Brett({ brett, str, markert, onTrykk, utskrift }: { brett: string[]; str: number; markert?: boolean[]; onTrykk?: (i: number) => void; utskrift?: boolean }) {
  const lengst = Math.max(...brett.map((s) => s.length))
  const skala = lengst > 14 ? 0.72 : lengst > 9 ? 0.86 : 1
  return (
    <div className={utskrift ? 'utskrift-rutenett' : undefined} style={{ display: 'grid', gridTemplateColumns: `repeat(${str}, 1fr)`, gap: utskrift ? 0 : 8, width: '100%', maxWidth: utskrift ? 520 : 640, border: utskrift ? '2px solid #000' : undefined }}>
      {brett.map((ord, i) => {
        const p = markert?.[i]
        return (
          <button
            key={ord}
            onClick={() => onTrykk?.(i)}
            aria-pressed={onTrykk ? !!p : undefined}
            disabled={!onTrykk}
            style={{
              all: 'unset',
              boxSizing: 'border-box',
              cursor: onTrykk ? 'pointer' : 'default',
              aspectRatio: '1',
              maxWidth: '100%',
              display: 'grid',
              placeItems: 'center',
              textAlign: 'center',
              padding: 4,
              borderRadius: utskrift ? 0 : 14,
              font: `600 calc(${str === 5 ? 'clamp(.8rem, 3.4vw, 1.25rem)' : 'clamp(.95rem, 4.4vw, 1.5rem)'} * ${skala})/1.1 var(--font-display)`,
              overflowWrap: 'anywhere',
              wordBreak: 'normal',
              hyphens: 'auto',
              background: utskrift ? '#fff' : p ? 'var(--color-live)' : 'var(--color-glass)',
              color: utskrift ? '#000' : p ? 'var(--color-bakgrunn)' : 'var(--color-tekst)',
              border: utskrift ? '1px solid #000' : '1px solid var(--color-glass-kant)',
              transition: 'background .15s',
            }}
          >
            {/* Tillat linjeskift etter skråstrek («was/were») */}
            {ord.replace(/\//g, '/​')}
          </button>
        )
      })}
    </div>
  )
}

function Elevbrett({ oppsett }: { oppsett: ElevOppsett | null }) {
  const [frø, setFrø] = useState(0)
  const brett = useMemo(() => (oppsett ? lagBrett(oppsett.svar, oppsett.storrelse) : []), [oppsett?.svar.join('\n'), oppsett?.storrelse, frø])
  const [markert, setMarkert] = useState<boolean[]>([])

  const ramme = {
    paddingBlock: 'calc(env(safe-area-inset-top, 0px) + 20px) 40px',
    paddingLeft: 'max(16px, env(safe-area-inset-left, 0px))',
    paddingRight: 'max(16px, env(safe-area-inset-right, 0px))',
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    gap: 18,
    maxWidth: 680,
    margin: '0 auto',
  }

  if (!oppsett) {
    return (
      <main style={ramme}>
        <h1 style={{ margin: 0, font: '700 1.6rem/1.1 var(--font-display)' }}>Ordbingo</h1>
        <p style={{ margin: 0, color: 'var(--color-dempet)', textAlign: 'center' }}>Lenken virker ikke. Scan QR-koden på tavla på nytt.</p>
      </main>
    )
  }
  const bingo = antallBingo(markert, oppsett.storrelse)
  return (
    <main style={ramme}>
      <header style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <h1 style={{ margin: 0, font: '700 1.7rem/1.1 var(--font-display)' }}>Ordbingo</h1>
        <p style={{ margin: 0, color: 'var(--color-dempet)' }}>{oppsett.navn}</p>
      </header>
      <Brett brett={brett} str={oppsett.storrelse} markert={markert} onTrykk={(i) => { const m = [...markert]; m[i] = !m[i]; setMarkert(m) }} />
      <div aria-live="polite" style={{ minHeight: '2.6rem', font: '700 2rem/1.2 var(--font-display)', color: 'var(--color-dev)' }}>
        {bingo > 0 ? (bingo > 1 ? `BINGO ×${bingo}!` : 'BINGO!') : ''}
      </div>
      <button style={knapp} onClick={() => { setFrø(frø + 1); setMarkert([]) }}>Nytt brett</button>
    </main>
  )
}

// ---------- Utskrift

function Utskrift() {
  const l = useOrdlister()
  const [redigerer, setRedigerer] = useState<Ordliste | 'ny' | null>(null)
  const [antall, setAntall] = useState(30)
  const [frø, setFrø] = useState(0)
  const svar = l.valgt.par.map((p) => p.svar)
  const brett = useMemo(
    () => (l.storrelser.length ? Array.from({ length: antall }, () => lagBrett(svar, l.str)) : []),
    [svar.join('\n'), l.str, antall, frø, l.storrelser.length],
  )

  return (
    <VerktoySide tittel="Ordbingo · brett på papir" verktoy={<a href="#ordbingo" style={knapp}>Til oppropet</a>}>
      {redigerer ? (
        <ListeSkjema start={redigerer} l={l} onFerdig={() => setRedigerer(null)} />
      ) : (
        <>
          <div className="ikke-utskrift" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <Innstillinger l={l} onRediger={setRedigerer} />
            <input id="ob-antall" type="number" min={1} max={60} value={antall} onChange={(e) => setAntall(Math.min(60, Math.max(1, Number(e.target.value) || 1)))} style={{ ...felt, width: 80 }} aria-label="Antall brett" />
            <span style={{ color: 'var(--color-dempet)' }}>brett</span>
            <button style={knapp} onClick={() => setFrø(frø + 1)}>Stokk på nytt</button>
            <button style={primar} onClick={() => window.print()} disabled={!brett.length}>Skriv ut</button>
          </div>
          <p className="ikke-utskrift" style={{ margin: 0, color: 'var(--color-dempet)', fontSize: '.9rem' }}>
            {brett.length ? 'To brett per A4-side. Hvert brett er stokket for seg.' : 'Lista har for få ulike svar til et brett. Legg til flere ord (minst 9).'}
          </p>
          <div className="utskrift-brett" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            {brett.map((b, i) => (
              <section key={i} className="utskrift-side" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <div className="utskrift-tittel" style={{ font: '700 1.2rem/1.2 var(--font-display)', textAlign: 'center' }}>
                  Ordbingo · {l.valgt.navn} · Navn: ____________
                </div>
                <Brett brett={b} str={l.str} utskrift />
              </section>
            ))}
          </div>
        </>
      )}
    </VerktoySide>
  )
}
