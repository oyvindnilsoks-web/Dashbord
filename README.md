# Tavla

Digitavla er Øyvinds egen prosjektside for ideer og verktøy til bruk i klasserommet og privat. Hjemskjermen er bygget som et nettbrett med ikoner, søk, widgets og dokk.
Større apper har eget repo og egen nettside. Digitavla lenker til dem og har også små innebygde verktøy.

- **Teknikk:** React + Vite + TypeScript, helt statisk på Netlify.
- **Registeret:** `src/data/apper.json`. Én oppføring per app, i samme form som `tavla.json` (se under).
- **For KI-assistenter:** `docs/PROSJEKTBESKRIVELSE.md` forklarer hele prosjektet, reglene, arbeidsflyten og hvordan nye idéer foreslås.
- **Ren logikk:** `src/features/` (søk, gruppedeling, trekning, ordbingo …) med tester ved siden av.

## Innebygde verktøy

Små verktøy ligger inne i Tavla og åpnes på `#<id>`. De deler én klasseliste som bare lagres
i lærerens nettleser (localStorage), aldri på en server.

| Adresse | Verktøy |
|---|---|
| `#timer` | Stor nedtelling for prosjektor, med fargeskift og pip |
| `#velger` | Trekker elever; alle trekkes før noen kommer igjen |
| `#grupper` | Jevne grupper med «skal ikke være sammen»-regler |
| `#ordbingo` | Lærerens opprop, egne ordlister, QR til elevbrett |
| `#ordbingo/elev/<str>/<navn>/<svar>` | Elevbrett; hele svarlista ligger i lenken, så elevene trenger ingen server |
| `#ordbingo/utskrift` | Brett på papir, to per A4-side |
| `#aktivitetshefte` | (Ikke på tavla lenger, men lenkene virker) Engelskhefte 7 (Word Explorers): oppgaver med retting, kryssord og ordjakter. Svar lagres per enhet |
| `#aktivitetshefte/laerer` | Kompetansemål og «vis fasit på alle oppgaver» |
| `#sjakk` | Sjakk mot datamaskinen, ti nivåer. Motoren (`features/sjakk/`) har eget raskt brett (perft-testet) og regner i en Web Worker. Spillet lagres per enhet |
| `#animasjon` | Animasjonsstudio: strekfigurer med ledd (`features/animasjon/strekfigur.ts`), felles bakgrunn (maler/eget bilde) og figur ramme for ramme med pensel (trykkfølsom), spray, former, stempler, speil, flytt og pipette. Løk før/etter, hold per ramme, løkke eller frem og tilbake, kino, GIF (egen koder med adaptiv palett i `features/animasjon/`) og prosjektfil. Lagres per enhet |
| `#om/<id>` | «Les mer» om en app: beskrivelse, slik bruker du den i timen, tips og skjermbilder (`lesMer` i `apper.json`, bilder i `public/skjermbilder/`) |

Ordbingo tar hvilke som helst par, ett per linje: `det læreren roper opp = det elevene finner`
(f.eks. `hund = dog`, `to go = went`, `3 · 4 = 12`). Én linje med bare ett ord gir samme ord på
begge sider. Egne lister lagres i lærerens nettleser. Ferdige lister ligger i `src/features/ordbingo.ts`.
Innholdet i aktivitetsheftet ligger i `src/features/aktivitetshefte/innhold.ts`. Kryssord og ordjakter er eksportert fra
hefte-generatoren med `scripts/eksporter-aktivitetshefte.py`, så de er like som på papir.

Et verktøy som vokser seg stort kan flyttes ut i egen repo; oppføringen i registeret byttes da
fra `"intern": true` til en `url`.

## Hjemskjermen

Hjemskjermen fungerer som et lite operativsystem, og alt lagres bare på enheten:

- **Rediger:** hold inne et ikon (eller trykk ✎ i dokken). Dra apper for å flytte dem; slipp en app oppå en annen for å lage en mappe. Piltastene flytter med tastatur.
- **Mapper:** får navn etter felles fag (kan endres), apper dras ut av mappevinduet, og «Løs opp mappen» legger dem tilbake.
- **Dokk:** inntil seks favoritter («Fest i dokken» i appvinduet).
- **Innstillinger (⚙):** åtte bakgrunner eller eget bilde, ikonstørrelse, widgets (notatlapp), skjulte apper, og «Last ned / Hent oppsett» for å flytte oppsettet til en annen maskin.

## Julehighscore (Cork7)

Tatt bort fra tavla etter konkurransen (desember 2026). Sidene virker fortsatt på `/highscore/` og `/highscore/finale.html`.

`public/highscore/` er en frittstående side (ikke React) for julekonkurransen i Cork7 på 7. trinn:
`index.html` er highscore-tavla og `plakat.html` er A4-plakaten til laminering.
`finale.html` er finaleboardet for topp 4 i Amfi (storskjerm): trekning av finalistene med animasjon,
live-tavle der stillingen oppdateres etter hver kjøring (beste kjøring teller), og kåring med pall og fyrverkeri.
En voksen styrer fra mobilen med samme PIN («🎛️ Styr finalen» eller `finale.html?styr`). Finalen lagres som
`finale` i samme tavle, og skjermene henter den hvert 2,5 sekund. Logikken ligger i `finale-logikk.js`
(testet i `src/features/cork7Finale.test.js`).

Lista er **felles**: den lagres i Supabase-prosjektet `ifsjiuyfblsfozmvdett` (EU) i tabellen `tavla_highscore`,
uavhengig av GloseMester. Skjemaet ligger i `supabase/julehighscore.sql` (kjøres direkte, ikke som
GloseMester-migrering). Alle kan lese tavla; endringer krever PIN, som sjekkes og lagres som hash på serveren,
med sperre etter fem feil. Sidene henter tavla hvert 15. sekund. Bruk fornavn + initial eller kallenavn.

Stilene er Tailwind bygget til `highscore.css`; etter endringer i klassene i `index.html`, bygg på nytt med
`npx tailwindcss@3 -i inn.css -o public/highscore/highscore.css --content public/highscore/index.html --minify`
(der `inn.css` har de tre `@tailwind`-linjene).

## VISMA-koder (Steinkjer kommune)

`public/visma/index.html` er en frittstående side (ikke React) på `/visma/`: søkbar oversikt over VISMA-koder med faner for stillingskoder, ansettelsestyper, LTA-typer, fraværstyper og HR-kontotyper. All data ligger innebygd i fila (`const DATA`), så siden trenger ingen server. Koder med VISMA-verdien «Avklares» merkes tydelig. Fakturering er bevisst utelatt. Endre en kode ved å redigere `DATA` i fila.

## Besøkstelling

GoatCounter (uten informasjonskapsler, EU) teller sidevisninger per app og «Åpne app»-klikk på
https://digitavla.goatcounter.com. Bare den publiserte siden telles, og bare appnavnet sendes, aldri
resten av adressen (elevlenker inneholder ordlister). Kode og vert står i `src/features/besok.ts`.

## Kommandoer

| Kommando | Hva |
|---|---|
| `npm run dev` | Dev-server på localhost:5173 |
| `npm test` | Enhetstester, inkludert validering av hele registeret |
| `npm run build` | Produksjonsbygg til `dist/` |

## Legge til en app

1. Legg et ikon i `public/ikoner/<id>.webp` (512×512, avrundede hjørner med gjennomsiktig bakgrunn).
   Ikonene er laget i ElevenLabs (gpt-image-2) i samme stil: myk 3D-leire på fargeovergang, uten tekst.
   Lag nye med det valgte ikonarket som stilreferanse, og klipp dem med avrundet maske.
   En SVG (`<id>.svg`, hvit strek på fargeovergangen fra `farge`) virker også.
2. Legg til en oppføring i `src/data/apper.json`.
3. `npm test` sjekker at oppføringen er gyldig.

```jsonc
{
  "id": "brokvis",                   // små bokstaver, tall og bindestrek
  "navn": "Brøkvis",
  "kort": "Én–to setninger om hva appen gjør.",
  "fag": ["engelsk", "norsk"],
  "trinn": "5–10",                   // «7» eller «5–10», brukes i søket («engelsk 7»)
  "status": "live",                  // live | dev | idea
  "url": "https://brokvis.netlify.app",   // påkrevd unntatt for idea og interne verktøy
  "intern": false,                   // true = verktøy inne i Tavla (#id), da uten url
  "elevUrl": "https://brokvis.netlify.app/elev",  // valgfritt: hvor QR-koden peker
  "laerer": [{ "navn": "Opprop-skjerm", "url": "https://…/laerer" }],
  "ikon": "/ikoner/brokvis.webp",
  "farge": ["#8f6bff", "#3d2a8a"],   // gradient på ikonet
  "repo": "oyvindnilsoks-web/brokvis"
}
```

## Veikart

1. ✅ Hjemskjerm med håndskrevet register.
1. ✅ Innebygde verktøy: timer, elevvelger, gruppedeler, ordbingo.
2. `tavla.json` i hver app-repo, samlet automatisk ved bygg.
3. Mal-repo (`tavla-mal`) for småapper som vokser ut av Tavla.
4. Eget domene og proxy-regler (`tavla.no/pokejakt`), eventuelt felles lærerinnlogging.
5. Widgets fra appene og en modus for prosjektor.
