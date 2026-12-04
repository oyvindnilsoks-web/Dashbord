// Would You Rather: aktivitetshjul der elevene velger mellom to ting og forklarer hvorfor på engelsk.
import { delValg, dilemmaPaa, hjulTekst, STANDARD_WOULD_YOU_RATHER, WOULD_YOU_RATHER_BANK } from '../features/snurrehjul'
import Aktivitetshjul, { type Oppsett, type Sprak } from './Aktivitetshjul'

function Valg({ sporsmal, sprak }: { sporsmal: string; sprak: Sprak }) {
  // På norsk vises oversettelsen stort og den engelske originalen lite under, så elevene
  // fortsatt ser hvordan de kan si det på engelsk.
  const vist = dilemmaPaa(sporsmal, sprak)
  const valg = delValg(vist.tekst, vist.sprak)
  if (!valg) return <>{vist.tekst}</>
  const norsk = vist.sprak === 'no'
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
      <span style={{ font: '600 clamp(1rem, 2.4vw, 1.3rem)/1.2 var(--font-display)', color: 'var(--color-dempet)' }}>{norsk ? 'Ville du heller …' : 'Would you rather …'}</span>
      <div style={boks('#e4572e')}>
        <span aria-hidden="true">A · </span>
        {valg[0]}
      </div>
      <span style={{ font: '700 1rem/1 var(--font-display)', color: 'var(--color-dempet)' }}>{norsk ? 'eller' : 'or'}</span>
      <div style={boks('#118ab2')}>
        <span aria-hidden="true">B · </span>
        {valg[1]}
        <span aria-hidden="true">?</span>
      </div>
      {norsk && (
        <span lang="en" style={{ fontSize: '1rem', fontWeight: 500, lineHeight: 1.3, letterSpacing: 0, color: 'var(--color-dempet)' }}>
          🇬🇧 {sporsmal}
        </span>
      )}
    </div>
  )
}

const OPPSETT: Oppsett = {
  tittel: 'Would You Rather',
  etikett: { no: 'Aktivitetshjul · 5., 6., 7. trinn · Steinkjer kommune', en: 'Activity wheel · Years 5, 6, 7 · Steinkjer kommune' },
  beskrivelse: {
    no: 'Snurr hjulet, velg A eller B og forklar hvorfor på engelsk: «I would rather … because …».',
    en: 'Spin the wheel, choose A or B and explain why: «I would rather … because …».',
  },
  lagring: 'tavla.wouldyourather',
  standard: STANDARD_WOULD_YOU_RATHER,
  redigeringHjelp: { no: 'Ett spørsmål per linje, med «or» mellom de to valgene', en: 'One question per line, with «or» between the two choices' },
  hjulTekst: (s, sprak) => {
    const vist = dilemmaPaa(s, sprak)
    return hjulTekst(vist.tekst, vist.sprak)
  },
  bank: { sporsmal: WOULD_YOU_RATHER_BANK, knapp: { no: '🔀 Nye dilemmaer', en: '🔀 New dilemmas' } },
  visSporsmal: (s, sprak) => <Valg sporsmal={s} sprak={sprak} />,
  modi: [
    {
      id: 'par',
      navn: { no: '👥 I par', en: '👥 In pairs' },
      hint: { no: 'Fortell makkeren hva du velger og hvorfor: «I would rather … because …»', en: 'Tell your partner what you choose and why: «I would rather … because …»' },
    },
    {
      id: 'plenum',
      navn: { no: '🙋 I plenum', en: '🙋 Whole class' },
      hint: { no: 'Rekk opp hånda for A eller B – læreren spør noen om hvorfor.', en: 'Put your hand up for A or B – the teacher asks someone why.' },
    },
    {
      id: 'side',
      navn: { no: '🚶 Velg side', en: '🚶 Pick a side' },
      hint: {
        no: 'Gå til venstre side av rommet for A og høyre for B. Forklar valget ditt for noen på samme side.',
        en: 'Go to the left side of the room for A and the right side for B. Explain your choice to someone on your side.',
      },
    },
  ],
}

export default function WouldYouRather() {
  return <Aktivitetshjul oppsett={OPPSETT} />
}
