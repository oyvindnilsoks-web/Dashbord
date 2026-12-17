import { describe, expect, it } from 'vitest'
import {
  FEM_MINUTTER_MS, MAKS_OPPGAVE_LENGDE, STANDARD_OPPGAVE,
  lesDagensOppgave, lokalDato, pauseNedtelling, startNedtelling, tidIgjen,
} from './startTimen'

describe('Start timen', () => {
  it('starter på fem minutter og stopper ved null selv om klokken hopper', () => {
    const tid = startNedtelling(10_000)
    expect(tidIgjen(tid, 10_000)).toBe(FEM_MINUTTER_MS)
    expect(tidIgjen(tid, 11_000)).toBe(299_000)
    expect(tidIgjen(tid, 400_000)).toBe(0)
  })

  it('kan settes på pause, fortsette og starte på nytt', () => {
    const pauset = pauseNedtelling(startNedtelling(0), 25_000)
    expect(tidIgjen(pauset, 100_000)).toBe(275_000)
    expect(tidIgjen(startNedtelling(100_000, pauset.restMs), 101_000)).toBe(274_000)
    expect(tidIgjen(startNedtelling(100_000), 100_000)).toBe(FEM_MINUTTER_MS)
  })

  it('bruker datoen fra den lokale klokken', () => {
    expect(lokalDato(new Date(2026, 0, 2, 0, 1))).toBe('2026-01-02')
  })

  it('viser en lagret oppgave bare på samme dato', () => {
    const oppgave = { dato: '2026-01-02', tekst: 'Skriv én setning.' }
    expect(lesDagensOppgave(oppgave, '2026-01-02')).toBe(oppgave.tekst)
    expect(lesDagensOppgave(oppgave, '2026-01-03')).toBe(STANDARD_OPPGAVE)
  })

  it('tåler tomme og ugyldige verdier og begrenser tekstlengden', () => {
    const dato = '2026-01-02'
    expect(lesDagensOppgave(null, dato)).toBe(STANDARD_OPPGAVE)
    expect(lesDagensOppgave({ dato, tekst: 3 }, dato)).toBe(STANDARD_OPPGAVE)
    expect(lesDagensOppgave({ dato, tekst: ' ' }, dato)).toBe(STANDARD_OPPGAVE)
    expect(lesDagensOppgave({ dato, tekst: 'a'.repeat(300) }, dato)).toHaveLength(MAKS_OPPGAVE_LENGDE)
  })
})
