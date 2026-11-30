// Rutenettene er eksportert fra hefte-generatoren (scripts/eksporter-aktivitetshefte.py),
// så de er nøyaktig de samme som i papirheftet.
import data from '../../data/aktivitetshefte-puslespill.json'
import type { Puslespill } from './typer'

export const puslespill = data as unknown as Puslespill
