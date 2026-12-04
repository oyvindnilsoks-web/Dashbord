// Speaking Wheel: aktivitetshjul for muntlig engelsk (5.–7. trinn).
import { STANDARD_SPORSMAL } from '../features/snurrehjul'
import Aktivitetshjul, { type Oppsett } from './Aktivitetshjul'

const OPPSETT: Oppsett = {
  tittel: 'Speaking Wheel',
  etikett: { no: 'Aktivitetshjul · 5., 6., 7. trinn · Steinkjer kommune', en: 'Activity wheel · Years 5, 6, 7 · Steinkjer kommune' },
  beskrivelse: {
    no: 'Snurr hjulet og svar muntlig på engelsk. Læreren styrer, elevene svarer i par eller i plenum.',
    en: 'Spin the wheel and answer out loud in English. The teacher leads, and you answer in pairs or in front of the class.',
  },
  lagring: 'tavla.snurrehjul',
  standard: STANDARD_SPORSMAL,
  redigeringHjelp: { no: 'Ett spørsmål per linje', en: 'One question per line' },
  modi: [
    {
      id: 'par',
      navn: { no: '👥 I par', en: '👥 In pairs' },
      hint: { no: 'Snakk sammen to og to i ett minutt – begge skal svare.', en: 'Talk in pairs for one minute – you both answer.' },
    },
    {
      id: 'plenum',
      navn: { no: '🙋 I plenum', en: '🙋 Whole class' },
      hint: { no: 'Rekk opp hånda – læreren velger hvem som svarer.', en: 'Put your hand up – the teacher chooses who answers.' },
    },
  ],
}

export default function SpeakingWheel() {
  return <Aktivitetshjul oppsett={OPPSETT} />
}
