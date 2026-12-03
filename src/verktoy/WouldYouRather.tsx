// Would You Rather: aktivitetshjul der elevene velger mellom to ting og forklarer hvorfor på engelsk.
import { delValg, hjulTekst, STANDARD_WOULD_YOU_RATHER } from '../features/snurrehjul'
import Aktivitetshjul, { type Oppsett } from './Aktivitetshjul'

function Valg({ sporsmal }: { sporsmal: string }) {
  const valg = delValg(sporsmal)
  if (!valg) return <>{sporsmal}</>
  const boks = (farge: string) => ({
    padding: '14px 16px',
    borderRadius: 16,
    background: farge,
    color: '#fff',
    font: '700 clamp(1.3rem, 3.2vw, 2rem)/1.15 var(--font-display)',
    textShadow: '0 1px 2px rgba(0,0,0,.25)',
  })
  return (
    <div style={{ display: 'grid', gap: 10, width: '100%' }}>
      <span style={{ font: '600 clamp(1rem, 2.4vw, 1.3rem)/1.2 var(--font-display)', color: 'var(--color-dempet)' }}>Would you rather …</span>
      <div style={boks('#e4572e')}>
        <span aria-hidden="true">A · </span>
        {valg[0]}
      </div>
      <span style={{ font: '700 1rem/1 var(--font-display)', color: 'var(--color-dempet)' }}>or</span>
      <div style={boks('#118ab2')}>
        <span aria-hidden="true">B · </span>
        {valg[1]}
        <span aria-hidden="true">?</span>
      </div>
    </div>
  )
}

const OPPSETT: Oppsett = {
  tittel: 'Would You Rather',
  etikett: 'Aktivitetshjul · 5., 6., 7. trinn · Steinkjer kommune',
  beskrivelse: 'Snurr hjulet, velg A eller B og forklar hvorfor på engelsk: «I would rather … because …».',
  lagring: 'tavla.wouldyourather',
  standard: STANDARD_WOULD_YOU_RATHER,
  redigeringHjelp: 'Ett spørsmål per linje, med «or» mellom de to valgene',
  hjulTekst,
  visSporsmal: (s) => <Valg sporsmal={s} />,
  modi: [
    { id: 'par', navn: '👥 I par', hint: 'Fortell makkeren hva du velger og hvorfor: «I would rather … because …»' },
    { id: 'plenum', navn: '🙋 I plenum', hint: 'Rekk opp hånda for A eller B – læreren spør noen om hvorfor.' },
    { id: 'side', navn: '🚶 Velg side', hint: 'Gå til venstre side av rommet for A og høyre for B. Forklar valget ditt for noen på samme side.' },
  ],
}

export default function WouldYouRather() {
  return <Aktivitetshjul oppsett={OPPSETT} />
}
