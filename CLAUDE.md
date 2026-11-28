# Tavla — instruksjoner for AI-assistenter

Hjemskjerm (React + Vite + TypeScript) som lenker til Øyvinds undervisningsapper. Helt statisk på Netlify.
All UI-tekst og alle identifikatorer er på norsk bokmål.

- `src/data/apper.json` — appregisteret. Ny app = ny oppføring + ikon i `public/ikoner/`.
- `src/features/` — ren logikk med `.test.ts` ved siden av. Ingen DOM- eller nettverksavhengighet der.
- `src/verktoy/` — innebygde verktøy (timer, elevvelger, gruppedeler, verbbingo), rutet med hash i `App.tsx`.
- Klasselister lagres kun i localStorage (`src/lib/lagring.ts`). Ikke send elevnavn til noen server.
- `src/components/` — UI med inline style-objekter og tokens via `var(--color-*)` (definert i `src/styles.css`).

## Regler

- Appene er selvstendige prosjekter. Ikke flytt kode fra dem inn hit; Tavla bare lenker.
- Ikke vis apper i iframe (bryter kamera/QR-skanning, innlogging og PWA).
- `npm test` og `npm run build` skal være grønne før push. Jobb i branch, PR til `main`.
