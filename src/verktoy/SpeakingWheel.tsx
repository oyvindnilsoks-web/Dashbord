// Speaking Wheel: aktivitetshjul for muntlig engelsk (5.–7. trinn).
import { STANDARD_SPORSMAL } from '../features/snurrehjul'
import Aktivitetshjul, { type Oppsett } from './Aktivitetshjul'

const OPPSETT: Oppsett = {
  tittel: 'Speaking Wheel',
  etikett: 'Aktivitetshjul · 5., 6., 7. trinn · Steinkjer kommune',
  beskrivelse: 'Snurr hjulet og svar muntlig på engelsk. Læreren styrer, elevene svarer i par eller i plenum.',
  lagring: 'tavla.snurrehjul',
  standard: STANDARD_SPORSMAL,
  redigeringHjelp: 'Ett spørsmål per linje',
  modi: [
    { id: 'par', navn: '👥 I par', hint: 'Snakk sammen to og to i ett minutt – begge skal svare.' },
    { id: 'plenum', navn: '🙋 I plenum', hint: 'Rekk opp hånda – læreren velger hvem som svarer.' },
  ],
}

export default function SpeakingWheel() {
  return <Aktivitetshjul oppsett={OPPSETT} />
}
