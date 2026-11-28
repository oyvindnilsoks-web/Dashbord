# Tavla

Hjemskjerm for undervisningsappene mine, bygget som et nettbrett: ikoner, søk, widgets og en dock.
Hver app er et eget prosjekt med egen repo og egen Netlify-side. Tavla eier ingenting, den peker.

- **Teknikk:** React + Vite + TypeScript, helt statisk på Netlify.
- **Registeret:** `src/data/apper.json`. Én oppføring per app, i samme form som `tavla.json` (se under).
- **Ren logikk:** `src/features/apper.ts` (søk, sortering, validering) med tester ved siden av.

## Kommandoer

| Kommando | Hva |
|---|---|
| `npm run dev` | Dev-server på localhost:5173 |
| `npm test` | Enhetstester, inkludert validering av hele registeret |
| `npm run build` | Produksjonsbygg til `dist/` |

## Legge til en app

1. Legg en SVG i `public/ikoner/<id>.svg` (hvit strek, 24×24, bakgrunnen kommer fra `farge`).
2. Legg til en oppføring i `src/data/apper.json`.
3. `npm test` sjekker at oppføringen er gyldig.

```jsonc
{
  "id": "verbbingo",                 // små bokstaver, tall og bindestrek
  "navn": "Verbbingo",
  "kort": "Én–to setninger om hva appen gjør.",
  "fag": ["engelsk", "norsk"],
  "trinn": "5–10",                   // «7» eller «5–10», brukes i søket («engelsk 7»)
  "status": "live",                  // live | dev | idea
  "url": "https://verbbingo.netlify.app",   // påkrevd unntatt for idea
  "laerer": [{ "navn": "Opprop-skjerm", "url": "https://…/laerer" }],
  "ikon": "/ikoner/verbbingo.svg",
  "farge": ["#8f6bff", "#3d2a8a"],   // gradient på ikonet
  "repo": "oyvindnilsoks-web/verbbingo"
}
```

## Veikart

1. ✅ Hjemskjerm med håndskrevet register.
2. `tavla.json` i hver app-repo, samlet automatisk ved bygg.
3. Mal-repo (`tavla-mal`) for småapper; Verbbingo blir den første.
4. Eget domene og proxy-regler (`tavla.no/pokejakt`), eventuelt felles lærerinnlogging.
5. Widgets fra appene og en modus for prosjektor.
