import { useMemo, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { antallBingo, engelskeVerb, formNavn, lagBrett, lesForm, type Form, type Verb } from '../features/verbbingo'
import { trekk } from '../features/tilfeldig'
import VerktoySide from '../components/VerktoySide'
import { etikett, felt, knapp, panel, primar } from '../components/stil'

const storrelser = [3, 4, 5]
function lesStorrelse(s?: string) {
  const n = Number(s)
  return storrelser.includes(n) ? n : 4
}
function elevAdresse(form: Form, str: number) {
  return `${location.origin}/#verbbingo/elev/${formNavn[form].kort}/${str}`
}

/** `#verbbingo` = lærerens opprop, `#verbbingo/elev/<form>/<str>` = elevbrett, `#verbbingo/utskrift` = brett på papir. */
export default function Verbbingo({ deler }: { deler: string[] }) {
  if (deler[0] === 'elev') return <Elevbrett form={lesForm(deler[1])} str={lesStorrelse(deler[2])} />
  if (deler[0] === 'utskrift') return <Utskrift />
  return <Opprop />
}

function Innstillinger({ form, setForm, str, setStr }: { form: Form; setForm: (f: Form) => void; str: number; setStr: (n: number) => void }) {
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
      <select id="vb-form" value={form} onChange={(e) => setForm(e.target.value as Form)} style={{ ...felt, width: 'auto' }} aria-label="Verbform">
        <option value="preteritum">Past tense (went)</option>
        <option value="perfektum">Past participle (gone)</option>
      </select>
      <select id="vb-str" value={str} onChange={(e) => setStr(Number(e.target.value))} style={{ ...felt, width: 'auto' }} aria-label="Brettstørrelse">
        {storrelser.map((s) => <option key={s} value={s}>{s}×{s} brett</option>)}
      </select>
    </div>
  )
}

function Opprop() {
  const [form, setForm] = useState<Form>('preteritum')
  const [str, setStr] = useState(4)
  const [oppropt, setOppropt] = useState<Verb[]>([])
  const [visSvar, setVisSvar] = useState(false)
  const [visQr, setVisQr] = useState(false)
  const naa = oppropt[oppropt.length - 1]
  const igjen = engelskeVerb.length - oppropt.length

  function neste() {
    if (!igjen) return
    const { valgt } = trekk(engelskeVerb, oppropt)
    if (valgt) setOppropt([...oppropt, valgt])
    setVisSvar(false)
  }

  return (
    <VerktoySide tittel="Verbbingo" verktoy={<a href="#verbbingo/utskrift" style={knapp}>Skriv ut brett</a>}>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
        <Innstillinger form={form} setForm={(f) => { setForm(f); setOppropt([]) }} str={str} setStr={setStr} />
        <button style={knapp} onClick={() => setVisQr(!visQr)}>{visQr ? 'Skjul QR' : 'QR til elevbrett'}</button>
      </div>

      {visQr && (
        <div style={{ ...panel, display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ background: '#fff', padding: 14, borderRadius: 16, lineHeight: 0 }}>
            <QRCodeSVG value={elevAdresse(form, str)} size={180} />
          </div>
          <p style={{ margin: 0, maxWidth: '42ch', color: 'var(--color-dempet)' }}>
            Elevene scanner koden og får hvert sitt tilfeldige {str}×{str}-brett med <strong style={{ color: 'var(--color-tekst)' }}>{formNavn[form].lang}</strong>. Ingen innlogging, ingenting lagres.
          </p>
        </div>
      )}

      <div style={{ ...panel, minHeight: 280, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, textAlign: 'center' }}>
        {naa ? (
          <>
            <span style={etikett}>Verb nr. {oppropt.length} · finn {formNavn[form].lang}</span>
            <div style={{ font: '700 clamp(3.4rem, 13vw, 8rem)/1 var(--font-display)', letterSpacing: '-0.02em' }}>to {naa.infinitiv}</div>
            <div style={{ minHeight: '2.4rem', font: '600 clamp(1.4rem, 4vw, 2.2rem)/1.2 var(--font-display)', color: 'var(--color-live)' }}>
              {visSvar ? naa[form] : ''}
            </div>
          </>
        ) : (
          <p style={{ margin: 0, color: 'var(--color-dempet)', maxWidth: '44ch' }}>
            Velg verbform og la elevene scanne QR-koden eller dele ut papirbrett. Trykk «Første verb» når alle er klare.
          </p>
        )}
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button style={{ ...primar, fontSize: '1.1rem', padding: '14px 28px' }} onClick={neste} disabled={!igjen}>
          {naa ? 'Neste verb' : 'Første verb'}
        </button>
        {naa && <button style={knapp} onClick={() => setVisSvar(!visSvar)}>{visSvar ? 'Skjul svar' : 'Vis svar'}</button>}
        {oppropt.length > 0 && <button style={knapp} onClick={() => { setOppropt([]); setVisSvar(false) }}>Nytt spill</button>}
        <span style={{ color: 'var(--color-dempet)', fontSize: '.9rem' }}>{igjen} verb igjen</span>
      </div>

      {oppropt.length > 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={etikett}>Ropt opp (bruk lista til å sjekke en bingo)</span>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {oppropt.slice(0, -1).reverse().map((v) => (
              <span key={v.infinitiv} style={{ padding: '5px 11px', borderRadius: 999, border: '1px solid var(--color-glass-kant)', fontSize: '.88rem' }}>
                {v.infinitiv} → <strong>{v[form]}</strong>
              </span>
            ))}
          </div>
        </div>
      )}
    </VerktoySide>
  )
}

function Brett({ brett, form, str, markert, onTrykk, utskrift }: { brett: Verb[]; form: Form; str: number; markert?: boolean[]; onTrykk?: (i: number) => void; utskrift?: boolean }) {
  return (
    <div className={utskrift ? 'utskrift-rutenett' : undefined} style={{ display: 'grid', gridTemplateColumns: `repeat(${str}, 1fr)`, gap: utskrift ? 0 : 8, width: '100%', maxWidth: utskrift ? 520 : 640, border: utskrift ? '2px solid #000' : undefined }}>
      {brett.map((v, i) => {
        const p = markert?.[i]
        return (
          <button
            key={v.infinitiv}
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
              font: `600 ${str === 5 ? 'clamp(.8rem, 3.4vw, 1.25rem)' : 'clamp(.95rem, 4.4vw, 1.5rem)'}/1.1 var(--font-display)`,
              overflowWrap: 'anywhere',
              wordBreak: 'normal',
              background: utskrift ? '#fff' : p ? 'var(--color-live)' : 'var(--color-glass)',
              color: utskrift ? '#000' : p ? 'var(--color-bakgrunn)' : 'var(--color-tekst)',
              border: utskrift ? '1px solid #000' : '1px solid var(--color-glass-kant)',
              transition: 'background .15s',
            }}
          >
            {/* Tillat linjeskift etter skråstrek («was/were») */}
            {v[form].replace('/', '/\u200b')}
          </button>
        )
      })}
    </div>
  )
}

function Elevbrett({ form, str }: { form: Form; str: number }) {
  const [frø, setFrø] = useState(0)
  const brett = useMemo(() => lagBrett(engelskeVerb, form, str), [form, str, frø])
  const [markert, setMarkert] = useState<boolean[]>([])
  const bingo = antallBingo(markert, str)

  return (
    <main
      style={{
        paddingBlock: 'calc(env(safe-area-inset-top, 0px) + 20px) 40px',
        paddingLeft: 'max(16px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(16px, env(safe-area-inset-right, 0px))',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 18,
        maxWidth: 680,
        margin: '0 auto',
      }}
    >
      <header style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <h1 style={{ margin: 0, font: '700 1.7rem/1.1 var(--font-display)' }}>Verb Bingo</h1>
        <p style={{ margin: 0, color: 'var(--color-dempet)' }}>
          Listen to your teacher. Find the <strong style={{ color: 'var(--color-tekst)' }}>{formNavn[form].lang}</strong> and tap it.
        </p>
      </header>
      <Brett brett={brett} form={form} str={str} markert={markert} onTrykk={(i) => { const m = [...markert]; m[i] = !m[i]; setMarkert(m) }} />
      <div aria-live="polite" style={{ minHeight: '2.6rem', font: '700 2rem/1.2 var(--font-display)', color: 'var(--color-dev)' }}>
        {bingo > 0 ? (bingo > 1 ? `BINGO ×${bingo}!` : 'BINGO!') : ''}
      </div>
      <button style={knapp} onClick={() => { setFrø(frø + 1); setMarkert([]) }}>New board</button>
    </main>
  )
}

function Utskrift() {
  const [form, setForm] = useState<Form>('preteritum')
  const [str, setStr] = useState(4)
  const [antall, setAntall] = useState(30)
  const [frø, setFrø] = useState(0)
  const brett = useMemo(() => Array.from({ length: antall }, () => lagBrett(engelskeVerb, form, str)), [form, str, antall, frø])

  return (
    <VerktoySide tittel="Verbbingo · brett på papir" verktoy={<a href="#verbbingo" style={knapp}>Til oppropet</a>}>
      <div className="ikke-utskrift" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <Innstillinger form={form} setForm={setForm} str={str} setStr={setStr} />
        <input id="vb-antall" type="number" min={1} max={60} value={antall} onChange={(e) => setAntall(Math.min(60, Math.max(1, Number(e.target.value) || 1)))} style={{ ...felt, width: 80 }} aria-label="Antall brett" />
        <span style={{ color: 'var(--color-dempet)' }}>brett</span>
        <button style={knapp} onClick={() => setFrø(frø + 1)}>Stokk på nytt</button>
        <button style={primar} onClick={() => window.print()}>Skriv ut</button>
      </div>
      <p className="ikke-utskrift" style={{ margin: 0, color: 'var(--color-dempet)', fontSize: '.9rem' }}>Ett brett per halve A4-side. Hvert brett er stokket for seg.</p>
      <div className="utskrift-brett" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
        {brett.map((b, i) => (
          <section key={i} className="utskrift-side" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <div className="utskrift-tittel" style={{ font: '700 1.2rem/1.2 var(--font-display)' }}>
              Verb Bingo · {formNavn[form].lang} · Name: ____________
            </div>
            <Brett brett={b} form={form} str={str} utskrift />
          </section>
        ))}
      </div>
    </VerktoySide>
  )
}
