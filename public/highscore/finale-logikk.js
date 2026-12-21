// Ren logikk for finaleboardet til Cork7 (finale.html). Ingen DOM og ingen nettverk, så den kan testes
// (src/features/cork7Finale.test.ts). Finalen lagres som `finale` i samme tavle som highscore-lista.
//
// finale = {
//   fase: 'venter' | 'trekning' | 'live' | 'ferdig',
//   finalister: [{ id, name, className, kvalik }],   // kvalik = poengsummen fra highscore-lista
//   kjoringer: { [id]: number[] },                     // poeng per kjøring i finalen, beste teller
//   naa: id | null,                                    // hvem som kjører nå
//   antall: number,                                    // kjøringer per finalist
//   visning: number                                    // øker for å spille av trekning/kåring på nytt
// }

export const ANTALL_FINALISTER = 4;
export const MAKS_KJORINGER = 5;

export function tomFinale() {
  return { fase: 'venter', finalister: [], kjoringer: {}, naa: null, antall: 3, visning: 0 };
}

/** Rydder data fra serveren, så siden aldri krasjer på rare verdier. */
export function normaliserFinale(f) {
  const t = tomFinale();
  if (!f || typeof f !== 'object') return t;
  const fase = ['venter', 'trekning', 'live', 'ferdig'].includes(f.fase) ? f.fase : 'venter';
  const finalister = Array.isArray(f.finalister)
    ? f.finalister
        .filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string')
        .slice(0, ANTALL_FINALISTER)
        .map((x) => ({ id: x.id, name: x.name, className: String(x.className || ''), kvalik: Number(x.kvalik) || 0 }))
    : [];
  const kjoringer = {};
  for (const x of finalister) {
    const liste = f.kjoringer && Array.isArray(f.kjoringer[x.id]) ? f.kjoringer[x.id] : [];
    kjoringer[x.id] = liste.map(Number).filter((n) => Number.isFinite(n) && n >= 0).slice(0, MAKS_KJORINGER);
  }
  const antall = Math.min(MAKS_KJORINGER, Math.max(1, Math.round(Number(f.antall) || t.antall)));
  const naa = finalister.some((x) => x.id === f.naa) ? f.naa : null;
  return { fase, finalister, kjoringer, naa, antall, visning: Number(f.visning) || 0 };
}

/** De fire beste på highscore-lista (beste først). */
export function trekkFinalister(elever, antall = ANTALL_FINALISTER) {
  return (Array.isArray(elever) ? elever : [])
    .filter((e) => e && Number(e.score) > 0)
    .slice()
    .sort((a, b) => Number(b.score) - Number(a.score))
    .slice(0, antall)
    .map((e) => ({ id: String(e.id), name: String(e.name), className: String(e.className || ''), kvalik: Number(e.score) }));
}

export function beste(kjoringer) {
  return kjoringer && kjoringer.length ? Math.max(...kjoringer) : null;
}

/**
 * Stillingen i finalen. Beste kjøring teller; likt = nest beste kjøring, så kvalikresultatet.
 * Finalister uten kjøring havner nederst, i kvalikrekkefølge.
 */
export function stilling(finale) {
  const f = normaliserFinale(finale);
  const rader = f.finalister.map((x, i) => {
    const k = f.kjoringer[x.id] || [];
    const sortert = k.slice().sort((a, b) => b - a);
    return { ...x, kjoringer: k, beste: beste(k), nestBeste: sortert[1] ?? -1, seed: i + 1, ferdig: k.length >= f.antall };
  });
  rader.sort((a, b) => {
    if (a.beste === null && b.beste === null) return a.seed - b.seed;
    if (a.beste === null) return 1;
    if (b.beste === null) return -1;
    return b.beste - a.beste || b.nestBeste - a.nestBeste || b.kvalik - a.kvalik;
  });
  return rader.map((r, i) => ({ ...r, plass: i + 1 }));
}

/** Hvem som skal kjøre etter `id`: neste i startrekkefølgen (4. seed først) som har kjøringer igjen. */
export function nesteIBakken(finale, id) {
  const f = normaliserFinale(finale);
  const rekke = f.finalister.slice().reverse(); // lavest seed starter, lederen kjører sist
  if (!rekke.length) return null;
  const start = Math.max(0, rekke.findIndex((x) => x.id === id) + 1);
  for (let i = 0; i < rekke.length; i++) {
    const x = rekke[(start + i) % rekke.length];
    if ((f.kjoringer[x.id] || []).length < f.antall) return x.id;
  }
  return null;
}

export function leggTilKjoring(finale, id, poeng) {
  const f = normaliserFinale(finale);
  const p = Math.round(Number(poeng));
  if (!f.finalister.some((x) => x.id === id)) return { ok: false, feil: 'ukjent' };
  if (!Number.isFinite(p) || p < 0 || p > 999999999) return { ok: false, feil: 'poeng' };
  if (f.kjoringer[id].length >= f.antall) return { ok: false, feil: 'ferdig' };
  f.kjoringer[id] = [...f.kjoringer[id], p];
  f.naa = nesteIBakken(f, id);
  return { ok: true, finale: f };
}

export function angreKjoring(finale, id) {
  const f = normaliserFinale(finale);
  if (!f.kjoringer[id] || !f.kjoringer[id].length) return f;
  f.kjoringer[id] = f.kjoringer[id].slice(0, -1);
  f.naa = id;
  return f;
}

/** Sammenligner to stillinger og forteller hva som skjedde (til animasjon og feiring). */
export function hendelse(gammel, ny) {
  const g = stilling(gammel);
  const n = stilling(ny);
  const antallG = g.reduce((s, r) => s + r.kjoringer.length, 0);
  const antallN = n.reduce((s, r) => s + r.kjoringer.length, 0);
  if (antallN <= antallG) return null;
  const hvem = n.find((r) => r.kjoringer.length > (g.find((x) => x.id === r.id)?.kjoringer.length ?? 0));
  if (!hvem) return null;
  const poeng = hvem.kjoringer[hvem.kjoringer.length - 1];
  const gLeder = g[0] && g[0].beste !== null ? g[0] : null;
  const nyLeder = n[0].id === hvem.id && (!gLeder || gLeder.id !== hvem.id);
  const forbedret = (g.find((x) => x.id === hvem.id)?.beste ?? -1) < poeng;
  return { id: hvem.id, name: hvem.name, poeng, plass: hvem.plass, nyLeder, forbedret };
}
