# Tavla — instruksjoner for AI-assistenter

Hjemskjerm (React + Vite + TypeScript) som lenker til Øyvinds undervisningsapper. Helt statisk på Netlify.
All UI-tekst og alle identifikatorer er på norsk bokmål.

- `src/data/apper.json` — appregisteret. Ny app = ny oppføring + ikon i `public/ikoner/`.
- `src/features/` — ren logikk med `.test.ts` ved siden av. Ingen DOM- eller nettverksavhengighet der.
- `src/verktoy/` — innebygde verktøy (timer, elevvelger, gruppedeler, ordbingo, aktivitetshefte, sjakk, animasjonsstudio, Speaking Wheel, Would You Rather, Julebrustest) og «Les mer»-sidene (`#om/<id>`), rutet med hash i `App.tsx`.
- Ny app skal ha `lesMer` i `apper.json` med skjermbilder i `public/skjermbilder/` (testen sjekker at bildene finnes).
- Besøkstelling: GoatCounter via `src/lib/teller.ts`. Send aldri mer enn appnavnet (se `features/besok.ts`).
- Hjemskjermen er et lite «OS» (`src/components/Skrivebord.tsx`): rekkefølge, mapper, dokk, skjulte apper, bakgrunn og notat lagres i localStorage (`tavla.skrivebord`, eget bilde i `tavla.bakgrunnsbilde`). Logikken ligger i `features/skrivebord.ts`; `rensOppsett` tilpasser lagret oppsett når apper legges til eller fjernes.
- Klasselister lagres kun i localStorage (`src/lib/lagring.ts`). Ikke send elevnavn til noen server.
  Unntak: Julehighscore (`public/highscore/`) lagrer kallenavn/fornavn + initial i Supabase (EU) etter Øyvinds ønske; se README.
  Unntak: Julebrustest (`#julebrus`, familiebruk) lagrer fornavn og karakterer i Supabase (EU) via funksjonene i
  `supabase/julebrustest.sql` (RLS uten policyer, slettes etter 90 dager). SQL-en legges inn direkte, ikke via Netlify.
  Bruslista og logobildene (`tavla_brus_sort`, JPEG som data-URL, maks ca. 380 kB) ser bare verten; andre får bildet via `tavla_brus_bilde` først når runden er avslørt.
  Tidligere tester: `tavla_brus_tidligere(passord)` lister testene (90 dager) med startpassordet, uten kode; derfra «Se resultatet» (tavlevisning) eller «Åpne som vert» (`tavla_brus_ta_over` med vertsnavnet).
  Tavlevisning (kun lesing, ingen deltaker): `#julebrus/tv` (kodeinngang) og `#julebrus/KODE/tv` (`src/verktoy/JulebrusTv.tsx`).
- `src/components/` — UI med inline style-objekter og tokens via `var(--color-*)` (definert i `src/styles.css`).

## Regler

- Appene er selvstendige prosjekter. Ikke flytt kode fra dem inn hit; Tavla bare lenker.
- Ikke vis apper i iframe (bryter kamera/QR-skanning, innlogging og PWA).
- `npm test` og `npm run build` skal være grønne før push. Jobb i branch, PR til `main`.
