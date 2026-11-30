// Web Worker: sjakkmotoren tenker her, så brettet ikke fryser mens den regner.
// «trekk» = motorens eget trekk, «tips» = beste trekk for spilleren (nivå 1).
import { besteTrekk, velgTrekk } from '../features/sjakk/motor'

self.onmessage = (e: MessageEvent<{ id: number; type?: 'trekk' | 'tips'; fen: string; nivaa: number }>) => {
  const { id, type = 'trekk', fen, nivaa } = e.data
  const trekk = type === 'tips' ? besteTrekk(fen) : velgTrekk(fen, nivaa)
  self.postMessage({ id, type, trekk })
}
