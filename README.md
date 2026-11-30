# Tavla

Hjemskjerm for undervisningsappene mine, bygget som et nettbrett: ikoner, søk, widgets og en dock.
Hver app er et eget prosjekt med egen repo og egen Netlify-side. Tavla eier ingenting, den peker.

- **Teknikk:** React + Vite + TypeScript, helt statisk på Netlify.
- **Registeret:** `src/data/apper.json`. Én oppføring per app, i samme form som `tavla.json` (se under).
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
| `#aktivitetshefte` | Aktivitetshefte 7 (Word Explorers, engelsk): oppgaver med retting, kryssord og ordjakter. Svar lagres per enhet |
| `#aktivitetshefte/laerer` | Kompetansemål, «vis fasit på alle oppgaver» og klasseoversikt over leveringer |
| `#aktivitetshefte/levering` | Elevens «Lever til læreren»: QR og kode |
| `#aktivitetshefte/levering/<kode>` | Lærerens mottak av en levering |

### Lever til læreren (aktivitetshefte, uten server)

Eleven trykker «Lever til læreren» (på innholdssiden eller etter siste side), skriver fornavn/initialer
(huskes bare i elevens nettleser) og får en QR-kode og «Kopier kode». Koden er en lenke
`#aktivitetshefte/levering/<kode>` med sidestatus (ikke startet/påbegynt/ferdig), riktige/totalt for
auto-rettede oppgaver, tidspunkt, navn, formatversjon, utgave-fingeravtrykk og sjekksum, bitpakket og
base64url (ca. 270 tegn for hele boka). Skrivesvar er ikke med; «Kopier skrivesvar» kopierer dem som vanlig tekst.

Læreren åpner lenken (f.eks. ved å skanne QR) og trykker «Legg til i klasseoversikten». Listen lagres i lærerens
localStorage (`tavla.aktivitetshefte7.leveringer`); nyeste levering fra samme navn erstatter den gamle. På
`#aktivitetshefte/laerer` ligger «Klasseoversikt»: tabell elever × seksjoner (sider ferdige og % riktige), lim inn
kode/lenke manuelt, slett én elev og «Tøm klasseoversikt». Navn forlater aldri enhetene. Logikken ligger i
`src/features/aktivitetshefte/levering.ts` (med tester); ugyldige eller endrede koder gir en vennlig feilmelding.

Ordbingo tar hvilke som helst par, ett per linje: `det læreren roper opp = det elevene finner`
(f.eks. `hund = dog`, `to go = went`, `3 · 4 = 12`). Én linje med bare ett ord gir samme ord på
begge sider. Egne lister lagres i lærerens nettleser. Ferdige lister ligger i `src/features/ordbingo.ts`.
Innholdet i aktivitetsheftet ligger i `src/features/aktivitetshefte/innhold.ts`. Kryssord og ordjakter er eksportert fra
hefte-generatoren med `scripts/eksporter-aktivitetshefte.py`, så de er like som på papir.

Et verktøy som vokser seg stort kan flyttes ut i egen repo; oppføringen i registeret byttes da
fra `"intern": true` til en `url`.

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
  "ikon": "/ikoner/brokvis.svg",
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
