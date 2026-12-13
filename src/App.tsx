import { lazy, Suspense, useEffect, useState } from 'react'
import Skrivebord from './components/Skrivebord'
import { parseRute, type Rute } from './features/ruter'
import Timer from './verktoy/Timer'
import Elevvelger from './verktoy/Elevvelger'
import Gruppedeler from './verktoy/Gruppedeler'
import Ordbingo from './verktoy/Ordbingo'
import SpeakingWheel from './verktoy/SpeakingWheel'
import WouldYouRather from './verktoy/WouldYouRather'
import Julebrus from './verktoy/Julebrus'
import JulebrusTv from './verktoy/JulebrusTv'

// Stort verktøy: lastes først når det åpnes, så hjemskjermen holder seg rask.
import { tellSide } from './lib/teller'
import OmApp from './verktoy/OmApp'
const Aktivitetshefte = lazy(() => import('./verktoy/Aktivitetshefte'))
const Sjakk = lazy(() => import('./verktoy/Sjakk'))
const Mattehefte = lazy(() => import('./verktoy/Mattehefte'))
const Animasjon = lazy(() => import('./verktoy/Animasjon'))

function useRute(): Rute {
  const [rute, setRute] = useState(() => parseRute(location.hash))
  useEffect(() => {
    tellSide(location.hash)
    const oppdater = () => {
      setRute(parseRute(location.hash))
      window.scrollTo(0, 0)
      tellSide(location.hash)
    }
    window.addEventListener('hashchange', oppdater)
    return () => window.removeEventListener('hashchange', oppdater)
  }, [])
  return rute
}

export default function App() {
  const rute = useRute()
  switch (rute.app) {
    case 'timer':
      return <Timer />
    case 'velger':
      return <Elevvelger />
    case 'grupper':
      return <Gruppedeler />
    case 'ordbingo':
    case 'verbbingo': // gammel adresse
      return <Ordbingo deler={rute.deler} />
    case 'speakingwheel':
      return <SpeakingWheel />
    case 'wouldyourather':
      return <WouldYouRather />
    case 'julebrus':
      // #julebrus/tv (skriv kode) og #julebrus/KODE/tv gir tavlevisningen for TV/storskjerm.
      if (rute.deler[0]?.toLowerCase() === 'tv') return <JulebrusTv kode="" />
      if (rute.deler[1]?.toLowerCase() === 'tv') return <JulebrusTv kode={rute.deler[0]} />
      return <Julebrus deler={rute.deler} />
    case 'aktivitetshefte':
      return (
        <Suspense fallback={<p style={{ padding: 32, color: 'var(--color-dempet)' }}>Laster aktivitetsheftet …</p>}>
          <Aktivitetshefte deler={rute.deler} />
        </Suspense>
      )
    case 'om':
      return <OmApp id={rute.deler[0]} />
    case 'sjakk':
      return (
        <Suspense fallback={<p style={{ padding: 32, color: 'var(--color-dempet)' }}>Laster sjakkbrettet …</p>}>
          <Sjakk />
        </Suspense>
      )
    case 'animasjon':
      return (
        <Suspense fallback={<p style={{ padding: 32, color: 'var(--color-dempet)' }}>Laster animasjonsstudioet …</p>}>
          <Animasjon />
        </Suspense>
      )
    case 'mattehefte':
      return (
        <Suspense fallback={<p style={{ padding: 32, color: 'var(--color-dempet)' }}>Laster matteheftet …</p>}>
          <Mattehefte deler={rute.deler} />
        </Suspense>
      )
    default:
      return <Skrivebord />
  }
}
