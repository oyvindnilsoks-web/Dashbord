# Tavla — instruksjoner for AI-assistenter

Hjemskjerm (React + Vite + TypeScript) som lenker til Øyvinds undervisningsapper. Helt statisk på Netlify.
All UI-tekst og alle identifikatorer er på norsk bokmål.
Hele prosjektet (appene, reglene, arbeidsflyt, publisering og idémyldring) er forklart i `docs/PROSJEKTBESKRIVELSE.md`.

- `src/data/apper.json` — appregisteret. Ny app = ny oppføring + ikon i `public/ikoner/`.
- `src/features/` — ren logikk med `.test.ts` ved siden av. Ingen DOM- eller nettverksavhengighet der.
- `src/verktoy/` — innebygde verktøy (timer, elevvelger, gruppedeler, ordbingo, aktivitetshefte, sjakk, animasjonsstudio, Speaking Wheel, Would You Rather) og «Les mer»-sidene (`#om/<id>`), rutet med hash i `App.tsx`.
- Ny app skal ha `lesMer` i `apper.json` med skjermbilder i `public/skjermbilder/` (testen sjekker at bildene finnes).
- Besøkstelling: GoatCounter via `src/lib/teller.ts`. Send aldri mer enn appnavnet (se `features/besok.ts`).
- Hjemskjermen er et lite «OS» (`src/components/Skrivebord.tsx`): rekkefølge, mapper, dokk, skjulte apper, bakgrunn og notat lagres i localStorage (`tavla.skrivebord`, eget bilde i `tavla.bakgrunnsbilde`). Logikken ligger i `features/skrivebord.ts`; `rensOppsett` tilpasser lagret oppsett når apper legges til eller fjernes.
- Klasselister lagres kun i localStorage (`src/lib/lagring.ts`). Ikke send elevnavn til noen server.
  Unntak: Julehighscore (`public/highscore/`) lagrer kallenavn/fornavn + initial i Supabase (EU) etter Øyvinds ønske; se README.
  Julebrustesten er flyttet til egen app (juletest.netlify.app, repo `oyvindnilsoks-web/juletest`); `#julebrus…` sender videre dit.
- `src/components/` — UI med inline style-objekter og tokens via `var(--color-*)` (definert i `src/styles.css`).

## Regler

- Appene er selvstendige prosjekter. Ikke flytt kode fra dem inn hit; Tavla bare lenker.
- Ikke vis apper i iframe (bryter kamera/QR-skanning, innlogging og PWA).
- `npm test` og `npm run build` skal være grønne før push. Jobb i branch, PR til `main`.
