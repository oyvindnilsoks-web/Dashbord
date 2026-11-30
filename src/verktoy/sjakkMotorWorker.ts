// Web Worker: sjakkmotoren tenker her, så brettet ikke fryser mens den regner.
import { velgTrekk } from '../features/sjakk/motor'

self.onmessage = (e: MessageEvent<{ id: number; fen: string; nivaa: number }>) => {
  const { id, fen, nivaa } = e.data
  const trekk = velgTrekk(fen, nivaa)
  self.postMessage({ id, trekk })
}
