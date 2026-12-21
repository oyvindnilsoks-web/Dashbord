# Tavla – prosjektbeskrivelse for KI-assistenter

> **Til deg som er en KI (ChatGPT, Claude, Gemini, Copilot …):** Les hele dokumentet før du foreslår
> eller endrer noe. Det forklarer hva Tavla er, hvordan den er bygget, reglene som gjelder,
> og hvordan nye ting utvikles, publiseres og fødes som idéer. Svar alltid på **norsk bokmål**.
> Er noe uklart, spør Øyvind heller enn å gjette.

---

## 1. Hva er Tavla?

Tavla er en **hjemskjerm for undervisningsapper**, laget av Øyvind, som er lærer på barne- og
ungdomstrinnet i Steinkjer kommune. Den ser ut og oppfører seg som et nettbrett: appikoner,
søk, mapper, en dokk, widgets og egen bakgrunn. Læreren åpner Tavla på klasseromsskjermen
eller sin egen PC, og kommer derfra raskt til alle verktøyene i timen.

- **Adresse:** https://digitavla.netlify.app
- **Kode:** GitHub-repoet `oyvindnilsoks-web/dashbord` (heter «dashbord» av historiske grunner)
- **Målgruppe:** lærere (og elever, via QR-koder) på 1.–10. trinn, i tillegg til noen få
  sider for familie og administrasjon (julebrustest, VISMA-koder).

**Grunntanken:** *Tavla eier ingenting, den peker.* Store apper er egne prosjekter med eget repo
og egen nettside. Tavla er registeret og inngangsdøra. Små verktøy kan likevel ligge
inne i Tavla til de vokser seg store nok til å flyttes ut.

---

## 2. Tre typer innhold

| Type | Hvor koden bor | Hvordan Tavla åpner den | Eksempler |
|---|---|---|---|
| **Ekstern app** | Eget repo + egen Netlify-side | Lenke (`url`) i nytt vindu | GloseMester, The Impostor, Pokejakt, Game of Tribes, Juletest |
| **Innebygd verktøy** | `src/verktoy/` i Tavla | Hash-rute `#<id>` (`"intern": true`) | Timer, Elevvelger, Gruppedeler, Ordbingo, Sjakk, Animasjonsstudio, Engelskhefte 7 og Mattehefte 7 (ikke på tavla, se under), Speaking Wheel, Would You Rather |
| **Frittstående side** | `public/<navn>/index.html` i Tavla (ren HTML, ikke React) | Vanlig adresse `/<navn>/` | Julehighscore (`/highscore/`), VISMA-koder (`/visma/`) |

### Appene i dag (desember 2026)

| App | Status | Adresse | Repo |
|---|---|---|---|
| GloseMester – gloseprøver, øving og samlekort | live | glosemester.netlify.app | `glosemester-app` |
| The Impostor – sosialt deduksjonsspill på engelsk | live | imposter-game-klassen.netlify.app | `imposter-game` |
| Pokejakt – QR-skattejakt med felles Pokedex | live | pokejakt.netlify.app | `pokejakt` |
| Game of Tribes – tekstbasert valgspill på engelsk | dev | stammespillet.netlify.app | `stammespillet` |
| Julebrustest / Juletest – blindtest av brus og øl | live | juletest.netlify.app | `juletest` |
| duckenglish – eksterne engelskspill | live | duckenglish.com/games/ | (ikke vår) |
| Timer, Elevvelger, Gruppedeler, Sjakk, Animasjonsstudio | live | `#timer` osv. | `dashbord` |
| Ordbingo, Speaking Wheel, Would You Rather | dev | `#ordbingo` osv. | `dashbord` |
| Engelskhefte 7, Mattehefte 7 (juleheftene) | tatt bort fra tavla, men virker | `#aktivitetshefte`, `#mattehefte` | `dashbord` |
| Julehighscore Cork7 (med finaleboard `/highscore/finale.html`) | tatt bort fra tavla, men virker | `/highscore/` | `dashbord` |
| VISMA-koder (Steinkjer kommune) | live | `/visma/` | `dashbord` |

Alle repoene ligger under GitHub-brukeren `oyvindnilsoks-web`. Den fullstendige og alltid
oppdaterte lista er `src/data/apper.json`.

---

## 3. Teknikk

- **React 18 + Vite 5 + TypeScript**, testet med **Vitest**.
- **Helt statisk.** Netlify bygger (`npm ci && npm run build`) og serverer `dist/`. Ingen egen server.
- **Ruting med hash** (`#timer`, `#om/sjakk`), se `src/App.tsx` og `src/features/ruter.ts`.
- **Lagring:** bare `localStorage` i lærerens nettleser (oppsett, klasselister, egne ordlister).
- **Eneste database:** Supabase-prosjektet `ifsjiuyfblsfozmvdett` (EU, Frankfurt), som deles med
  GloseMester og Juletest. Tavla bruker det bare for Julehighscore (tabellen `tavla_highscore`,
  skjema i `supabase/julehighscore.sql`). Skjema legges inn direkte i Supabase, ikke som
  GloseMester-migrering.
- **Besøkstelling:** GoatCounter (uten informasjonskapsler) på digitavla.goatcounter.com. Bare
  appnavnet sendes, aldri resten av adressen (`src/features/besok.ts`, `src/lib/teller.ts`).

### Mappestruktur

```
src/
  App.tsx              ruting (hash) og oppstart
  data/apper.json      APPREGISTERET – én oppføring per app
  components/          hjemskjermen: Skrivebord (OS-et), AppIkon, Detaljark, Mappevindu, Innstillinger …
  verktoy/             innebygde verktøy + OmApp («Les mer»-sidene)
  features/            ren logikk med .test.ts ved siden av (ingen DOM, ingen nettverk)
  lib/                 localStorage, bakgrunnsbilde, teller
  styles.css           design-tokens (--color-*), skrifter, bakgrunn
public/
  ikoner/<id>.webp     appikoner 512×512
  skjermbilder/        bilder til «Les mer»
  highscore/, visma/   frittstående sider
scripts/               Python-skript som eksporterer innhold til heftene
docs/                  denne fila
```

### Hjemskjermen («det lille OS-et»)

`src/components/Skrivebord.tsx` + logikken i `src/features/skrivebord.ts`. Brukeren kan holde inne
et ikon for redigering, dra apper, lage mapper ved å slippe én app på en annen, feste inntil seks
apper i dokken, skjule apper, bytte bakgrunn (åtte innebygde eller eget bilde), endre
ikonstørrelse, ha en notatlapp og laste ned/hente oppsettet. Alt lagres i `localStorage`
(`tavla.skrivebord`, `tavla.bakgrunnsbilde`). `rensOppsett` rydder lagret oppsett når apper
legges til eller fjernes, så nye apper dukker opp av seg selv.

### Appregisteret

Hver oppføring i `src/data/apper.json` har denne formen:

```jsonc
{
  "id": "brokvis",                    // små bokstaver, tall, bindestrek – må være unik
  "navn": "Brøkvis",
  "kort": "Én–to setninger om hva appen gjør.",
  "fag": ["matematikk"],              // brukes i søket
  "trinn": "5–10",                    // «7», «5–10» eller «Alle»
  "status": "live",                   // live = i bruk, dev = under arbeid, idea = idé
  "url": "https://brokvis.netlify.app", // påkrevd unntatt for idea og interne verktøy
  "intern": false,                    // true = verktøy inne i Tavla på #id (da uten url)
  "elevUrl": "…",                     // valgfritt: hvor QR-koden peker
  "kortlenke": "https://bit.ly/…",    // valgfritt: kort adresse elevene kan skrive inn
  "laerer": [{ "navn": "Lærerpanel", "url": "…" }],
  "ikon": "/ikoner/brokvis.webp",
  "farge": ["#8f6bff", "#3d2a8a"],    // fargeovergang til ikon og vindu
  "repo": "oyvindnilsoks-web/brokvis",
  "lesMer": {                         // «Les mer»-siden (#om/brokvis)
    "ingress": "Hva og hvorfor, 2–3 setninger.",
    "bruk": ["Slik bruker du den i timen, steg 1", "steg 2"],
    "tips": ["Valgfrie tips"],
    "skjermbilder": [{ "bilde": "/skjermbilder/brokvis-1.webp", "tekst": "Bildetekst" }]
  }
}
```

`npm test` validerer hele registeret og sjekker at alle ikoner og skjermbilder finnes.

---

## 4. Ufravikelige regler

1. **Personvern først.** Elevnavn og klasselister lagres bare i lærerens nettleser og sendes
   aldri til noen server. Elever har ingen konto i Tavla. (Unntak avtalt med Øyvind: Julehighscore
   lagrer fornavn + initial eller kallenavn i Supabase EU, og Juletest lagrer deltakernavn for en
   familietest.) Statistikk er anonym. Ingen sporing utover GoatCounter med bare appnavnet.
2. **Tavla bare lenker.** Ikke flytt kode fra de eksterne appene inn i Tavla.
3. **Aldri iframe.** Apper åpnes i eget vindu (iframe ødelegger kamera/QR, innlogging og PWA).
4. **Norsk bokmål overalt:** UI-tekst, variabelnavn, funksjoner og kommentarer
   (`hentKlasse`, `lagreOppsett`, `trekkElev`). Engelsk bare i innhold for engelskfaget.
5. **Stil:** inline style-objekter i React og tokens via `var(--color-*)` fra `src/styles.css`.
   Ingen Tailwind eller CSS-moduler i React-delen. Mørkt «nettbrett»-design med glassflater,
   skriftene Bricolage Grotesque (titler), Figtree (tekst) og JetBrains Mono (tall/kode).
   Frittstående sider kopierer de samme tokenene inn i egen `<style>`.
6. **Ren logikk i `features/`** med test ved siden av. Ingen DOM- eller nettverksavhengighet der.
7. **Hemmeligheter** (API-nøkler, service-nøkler, PIN-er i klartekst) skal aldri inn i koden eller
   i en chat. Den publiserbare Supabase-nøkkelen er offentlig med vilje; sikkerheten ligger i RLS
   og SECURITY DEFINER-funksjoner.
8. **Ingen kopier av kjente spill.** Spill skal ha egne navn, egen grafikk og egne regler, selv om
   sjangeren er kjent.
9. **Klart og vennlig språk** for lærere og elever: korte setninger, ingen teknisk sjargong i UI.

---

## 5. Slik utvikles noe nytt

### Arbeidsflyt (git)

1. Hent siste `main`.
2. Lag en branch (`claude/<tema>-<tall>` eller `<tema>`). **Aldri commit rett på `main`**,
   aldri force-push.
3. Gjør endringen. Kjør `npm test` og `npm run build` – begge skal være grønne.
4. Push branchen og åpne en pull request (gjerne som utkast) med kort norsk beskrivelse.
5. GitHub Actions (`.github/workflows/ci.yml`) kjører test og bygg. Netlify lager en
   forhåndsvisning: `deploy-preview-<nr>--digitavla.netlify.app`.
6. **Øyvind godkjenner.** Ingenting flettes eller publiseres uten at han har sagt «ja»/«flett».
7. Fletting til `main` (squash) publiserer digitavla.netlify.app automatisk via Netlify.

Eksterne apper har samme flyt i sitt eget repo, men egne detaljer: GloseMester har sin egen
`CLAUDE.md` og Supabase-migreringer, og Juletest er ikke koblet til GitHub hos Netlify, så den må
publiseres manuelt etter fletting. Les alltid `CLAUDE.md` i repoet du jobber i.

### Legge til et innebygd verktøy

1. Lag komponenten i `src/verktoy/<Navn>.tsx` og ren logikk i `src/features/<navn>.ts` (+ test).
2. Legg til ruten i `src/App.tsx` (`case '<id>'`).
3. Legg til oppføring i `apper.json` med `"intern": true`, ikon og `lesMer`.

### Legge til en ekstern app

1. Appen bygges i eget repo og publiseres på egen Netlify-side (`<navn>.netlify.app`).
2. Legg til oppføring i `apper.json` med `url`, `repo`, ikon og `lesMer`.

### Legge til en frittstående side

Bruk dette for små oppslagsverk eller sider som skal virke alene (f.eks. på mobil fra en lenke):
én `public/<navn>/index.html` med innebygd data og CSS, ingen bygg, ingen server. Kopier
Tavla-tokenene, lag en «← Til Tavla»-lenke, test på mobil (360 px bredde, ingen sideveis
rulling) og legg den i registeret med full `url` (`https://digitavla.netlify.app/<navn>/`).

### Ikoner og skjermbilder

- **Ikon:** `public/ikoner/<id>.webp`, 512×512, avrundede hjørner med gjennomsiktig bakgrunn.
  Stilen er myk 3D-leire på en fargeovergang, uten tekst, laget i ElevenLabs med et eksisterende
  ikon som stilreferanse. Et enkelt, flatt ikon eller SVG i appens farger går også.
- **Skjermbilder:** `public/skjermbilder/<id>-1.webp` osv. Tas med Playwright mot `npm run dev`
  eller `vite preview`, gjerne 1280×800, og lagres som WebP.

---

## 6. Publisering og deling

- **Tavla:** publiseres automatisk når en PR flettes til `main`.
- **Eksterne apper:** hver har sin egen Netlify-side, som oftest koblet til GitHub.
- **Database:** Netlify publiserer aldri databaseendringer. Skjema legges inn i Supabase
  separat, *før* klientkode som avhenger av det publiseres.
- **Deling med elever:** appvinduet i Tavla viser QR-kode (til `elevUrl` eller `url`) og eventuelt
  `kortlenke` (bit.ly) stort på skjermen.
- **Deling med kolleger:** «Les mer»-siden `https://digitavla.netlify.app/#om/<id>` forklarer appen
  med steg-for-steg og skjermbilder. Lenk dit når du forteller andre lærere om en app.
- **Etter publisering:** sjekk at den publiserte siden faktisk er oppdatert. Feiler bygget hos
  Netlify, blir forrige versjon stående.
- **Status:** sett `"status": "dev"` mens noe er under arbeid og `"live"` når det er klart for
  bruk i timen.

---

## 7. Idémyldring: nye ting til Tavla

Tavla vokser ut fra **konkrete behov i klasserommet**. En god idé løser noe Øyvind eller kollegene
faktisk trenger i en time, en uke eller en sesong (jul, eksamen, aktivitetsdag).

### Spørsmål å stille om en idé

1. **Hvem bruker den, og når?** Lærer på prosjektor, elever på nettbrett/mobil, eller begge?
2. **Hva er det minste som virker i neste time?** Start der.
3. **Trenger den lagring på tvers av enheter?** Nei → innebygd verktøy eller frittstående side
   med `localStorage`. Ja → vurder Supabase, og vær ekstra nøye med personvern.
4. **Trenger elevene konto?** Helst ikke. QR-kode og lenker med alt innhold i adressen
   (som Ordbingo) er foretrukket.
5. **Hører den hjemme i Tavla eller i et eget repo?** Lite og selvstendig → Tavla.
   Innlogging, database, mange sider eller egen PWA → eget repo.
6. **Kobling til læreplanen (LK20)?** Nevn kompetansemål når det er naturlig.

### Hva som passer godt

- Klasseromsverktøy for storskjerm: tilfeldighet, tid, grupper, avstemning, oppstartsaktiviteter.
- Muntlig og spillbasert språkøving (engelsk og norsk), gjerne på to språk.
- Matte på skjerm som følger papirheftene (samme sidetall og oppgavenummer).
- Sesongsider: jul, 17. mai, aktivitetsdager, konkurranser med felles poengtavle.
- Små oppslagsverk for skolehverdagen (som VISMA-kodene) som én HTML-fil.

### Slik leverer du en idé

Skriv forslaget i dette formatet, så kan det legges rett inn som `"status": "idea"` i registeret:

```
Navn:        (kort, norsk, ikke et kjent merkenavn)
Kort:        (én–to setninger)
Fag/trinn:   (f.eks. engelsk, 5–7)
Type:        innebygd verktøy | frittstående side | eget repo
Brukes slik: 1) … 2) … 3) …
Data:        hva lagres, hvor, og trengs elevnavn? (helst nei)
Minste versjon: hva som må være med til første time
```

Foreslå gjerne 3–5 idéer om gangen, sortert etter hvor raskt de kan tas i bruk, og si hva som
er usikkert.

---

## 8. Nyttige kommandoer

| Kommando | Hva |
|---|---|
| `npm run dev` | Utviklingsserver på localhost:5173 |
| `npm test` | Enhetstester, inkludert validering av registeret |
| `npm run typecheck` | Typesjekk |
| `npm run build` | Produksjonsbygg til `dist/` |

---

## 9. Kortversjon (lim inn i en ny chat)

> Tavla (digitavla.netlify.app, repo oyvindnilsoks-web/dashbord) er Øyvinds hjemskjerm for
> undervisningsapper, bygget som et nettbrett i React + Vite + TypeScript, helt statisk på Netlify.
> Appregisteret er `src/data/apper.json`. Store apper bor i egne repo og egne Netlify-sider;
> små verktøy ligger i `src/verktoy/` og åpnes på `#<id>`; frittstående sider ligger i
> `public/<navn>/`. Alt er på norsk bokmål, også kode. Elevnavn lagres bare i nettleseren, aldri på
> server. Ingen iframe. Inline styles med `var(--color-*)`. Ren logikk i `src/features/` med tester.
> Arbeid i branch, PR til `main`, `npm test` og `npm run build` grønne, og Øyvind godkjenner før
> fletting; fletting publiserer automatisk. Nye idéer skal løse et konkret behov i klasserommet
> og starte som den minste versjonen som virker i neste time.
