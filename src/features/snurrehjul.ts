// Speaking Wheel (aktivitetshjul): ren logikk for spørsmålslista og hvor hjulet skal stoppe.
// Hjulet tegnes med segment 0 rett under pilen (kl. 12) og resten med klokka.
import { DILEMMAER_NORSK } from './dilemmaerNorsk'
import { trekk, type Rng } from './tilfeldig'

export const STANDARD_SPORSMAL: readonly string[] = [
  'Tell us about your favourite food.',
  'What did you do last weekend?',
  'Describe your dream holiday.',
  'What is your favourite animal? Why?',
  'Name five things in the classroom.',
  'What do you want to be when you grow up?',
  'Describe the weather today.',
  'Tell us about a film or game you like.',
  'What is your favourite Christmas tradition?',
  'Count from 20 to 30 as fast as you can!',
  'Say three words that rhyme with «cat».',
  'If you had a superpower, what would it be?',
]

export const MAKS_SPORSMAL = 24
export const MIN_SPORSMAL = 2

/** Ett spørsmål per linje. Fjerner punkttegn foran, tomme linjer og dubletter. */
export function parseSporsmal(tekst: string): string[] {
  const ut: string[] = []
  const sett = new Set<string>()
  for (const linje of tekst.split(/\r?\n/)) {
    const s = linje.replace(/^\s*(?:[*•\-–]|\d+[.)])\s*/, '').replace(/\s+/g, ' ').trim()
    if (!s || sett.has(s.toLowerCase())) continue
    sett.add(s.toLowerCase())
    ut.push(s)
    if (ut.length >= MAKS_SPORSMAL) break
  }
  return ut
}

/** Leser lagret liste; faller tilbake til standardlista hvis den er ugyldig eller for kort. */
export function lesSporsmal(data: unknown, standard: readonly string[] = STANDARD_SPORSMAL): string[] {
  if (!Array.isArray(data)) return [...standard]
  const liste = parseSporsmal(data.filter((x): x is string => typeof x === 'string').join('\n'))
  return liste.length >= MIN_SPORSMAL ? liste : [...standard]
}

/** Standardlista for «Would You Rather»-hjulet. */
export const STANDARD_WOULD_YOU_RATHER: readonly string[] = [
  'Would you rather be able to fly or be invisible?',
  'Would you rather live in a castle or on a spaceship?',
  'Would you rather have a pet dragon or a pet unicorn?',
  'Would you rather eat only pizza or only ice cream for a week?',
  'Would you rather be the teacher or the headteacher for a day?',
  'Would you rather live where it is always summer or always winter?',
  'Would you rather talk to animals or speak every language?',
  'Would you rather go to the beach or to the mountains?',
  'Would you rather be a famous footballer or a famous singer?',
  'Would you rather have no homework or no tests?',
  'Would you rather travel to the past or to the future?',
  'Would you rather read the book or watch the film?',
]

/** Flere dilemmaer, mange tullete. «Nye dilemmaer» trekker et nytt utvalg herfra (pluss standardlista). */
export const WOULD_YOU_RATHER_BANK: readonly string[] = [
  ...STANDARD_WOULD_YOU_RATHER,
  // Tullete og absurde
  'Would you rather sneeze glitter or hiccup bubbles?',
  'Would you rather have spaghetti for hair or fingers made of carrots?',
  'Would you rather talk like a robot for a day or sing everything you say?',
  'Would you rather have a pet cloud or a tiny rainbow in your pocket?',
  'Would you rather burp like a trumpet or laugh like a squeaky toy?',
  'Would you rather wear a cape every day or wear bunny ears every day?',
  'Would you rather speak only in animal sounds or only in made-up words?',
  'Would you rather have a chair that giggles or a bed that snores?',
  'Would you rather have a nose that glows when you lie or ears that wiggle when you are happy?',
  'Would you rather hop everywhere or spin around before you sit down?',
  'Would you rather have a moose as a teacher or a penguin as a headteacher?',
  'Would you rather ride a giant snail to school or ride a very slow dragon?',
  'Would you rather have socks on your hands or gloves on your feet for a week?',
  'Would you rather smell like old cheese or like a wet dog for a day?',
  'Would you rather have a tail like a monkey or a long neck like a giraffe?',
  'Would you rather be as tall as a house or as small as a mouse?',
  'Would you rather dance every time you hear music or freeze every time someone claps?',
  'Would you rather wake up with blue skin or with green hair?',
  'Would you rather have a talking toaster or a fridge that tells jokes?',
  'Would you rather have a pet elephant that lives in your bedroom or a pet penguin that lives in your freezer?',
  'Would you rather brush your teeth with ketchup or wash your hair with orange juice?',
  'Would you rather have a frog on your head or a butterfly on your nose all day?',
  'Would you rather sleep upside down like a bat or stand on one leg like a flamingo?',
  'Would you rather have eyebrows made of feathers or a moustache made of grass?',
  'Would you rather wear your clothes backwards or wear two different shoes for a week?',
  'Would you rather have a dog that can talk or a cat that can fly?',
  'Would you rather live in a house made of chocolate or a house made of LEGO?',
  'Would you rather be chased by a hundred ducks or by one angry goose?',
  'Would you rather have a teacher who sings everything or a teacher who whispers everything?',
  'Would you rather sit on a squashed banana or step in cold porridge?',
  // Mat
  'Would you rather have carrots that taste like sweets or sweets that taste like carrots?',
  'Would you rather eat a birthday cake made of broccoli or a pizza with jelly beans on top?',
  'Would you rather only eat green food or only eat orange food for a week?',
  'Would you rather eat a sandwich as big as your head or a hundred tiny sandwiches?',
  'Would you rather have breakfast for dinner or dinner for breakfast every day?',
  'Would you rather have a chocolate fountain in the kitchen or a popcorn machine in your bedroom?',
  'Would you rather eat fish balls with ice cream or pancakes with ketchup?',
  'Would you rather never eat pizza again or never eat tacos again?',
  // Dyr og natur
  'Would you rather swim like a dolphin or fly like an eagle?',
  'Would you rather run as fast as a cheetah or climb like a spider?',
  'Would you rather have a hundred hamsters or one giant bear that loves hugs?',
  'Would you rather ride a whale or ride a giant turtle?',
  'Would you rather see the northern lights every night or the midnight sun all year?',
  'Would you rather live in the forest with wolves or in the jungle with monkeys?',
  // Superkrefter og fantasi
  'Would you rather have super speed or super strength?',
  'Would you rather read minds or see one day into the future?',
  'Would you rather stop time or teleport anywhere?',
  'Would you rather breathe under water or walk through walls?',
  'Would you rather have a magic backpack that holds anything or magic shoes that take you anywhere?',
  'Would you rather make it rain sweets or make it snow ice cream?',
  'Would you rather shrink to the size of an ant or grow as tall as a tree?',
  'Would you rather be a wizard or a superhero?',
  'Would you rather have a robot that does your homework or a robot that cleans your room?',
  'Would you rather meet a friendly alien or a friendly dinosaur?',
  // Skole og hverdag
  'Would you rather have a longer summer holiday or a longer Christmas holiday?',
  'Would you rather go to school on the moon or under the sea?',
  'Would you rather have PE every day or art every day?',
  'Would you rather be the best singer in the world or the best dancer in the world?',
  'Would you rather live without your phone or without TV for a month?',
  'Would you rather build a snowman or have a snowball fight?',
  'Would you rather go skiing or go swimming?',
  'Would you rather be famous on YouTube or famous in the history books?',
  'Would you rather have a twin or be an only child?',
  'Would you rather visit London or New York?',
]

/**
 * Trekker `antall` dilemmaer fra banken. Tar helst dem som ikke står på hjulet nå, så
 * læreren får nye hver gang; er det for få igjen, fylles det opp med resten.
 */
export function nyttUtvalg(bank: readonly string[], naa: readonly string[], antall = 12, rng: Rng = Math.random): string[] {
  const vist = new Set(naa.map((s) => s.toLowerCase()))
  const unike = [...new Set(bank)]
  const stokk = (l: string[]) => {
    const a = [...l]
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  const nye = stokk(unike.filter((s) => !vist.has(s.toLowerCase())))
  const gamle = stokk(unike.filter((s) => vist.has(s.toLowerCase())))
  return [...nye, ...gamle].slice(0, Math.min(antall, MAKS_SPORSMAL))
}

type Sprak = 'en' | 'no'
const PREFIKS: Record<Sprak, RegExp> = { en: /^\s*would you rather\s*/i, no: /^\s*ville du heller\s*/i }
const SKILLE: Record<Sprak, string> = { en: ' or ', no: ' eller ' }

/**
 * Deler et «Would you rather …»-spørsmål (eller «Ville du heller …» med `sprak = 'no'`) i de to
 * valgene. Godtar både hele spørsmålet og bare «fly or be invisible». Deler på siste « or »
 * (« eller »); uten skilleord finnes ingen valg.
 */
export function delValg(s: string, sprak: Sprak = 'en'): [string, string] | null {
  const kjerne = s.replace(PREFIKS[sprak], '').replace(/[?.!\s]+$/, '')
  const skille = SKILLE[sprak]
  const i = kjerne.toLowerCase().lastIndexOf(skille)
  if (i <= 0) return null
  const a = kjerne.slice(0, i).replace(/,\s*$/, '').trim()
  const b = kjerne.slice(i + skille.length).trim()
  return a && b ? [a, b] : null
}

/** Teksten på hjulet: «Would you rather»/«Ville du heller» tar plass uten å si noe, så den fjernes. */
export function hjulTekst(s: string, sprak: Sprak = 'en'): string {
  const uten = s.replace(PREFIKS[sprak], '').replace(/\?\s*$/, '')
  return uten ? uten.charAt(0).toUpperCase() + uten.slice(1) : s
}

/**
 * Dilemmaet på valgt språk. På norsk brukes oversettelsen når den finnes; egne spørsmål uten
 * oversettelse vises på engelsk som de er skrevet. `sprak` sier hvilket språk teksten faktisk har.
 */
export function dilemmaPaa(s: string, onsket: Sprak): { tekst: string; sprak: Sprak } {
  const norsk = onsket === 'no' ? DILEMMAER_NORSK[s] : undefined
  return norsk ? { tekst: norsk, sprak: 'no' } : { tekst: s, sprak: 'en' }
}

/** Velger neste segment. Alle spørsmål kommer én gang før noen kommer igjen. */
export function velgSegment(antall: number, brukt: readonly number[], rng: Rng = Math.random): { indeks: number; brukt: number[] } {
  const alle = Array.from({ length: antall }, (_, i) => i)
  const { valgt, trukket } = trekk(alle, brukt.filter((i) => i < antall), rng)
  return { indeks: valgt ?? 0, brukt: trukket }
}

/**
 * Rotasjonen (grader, med klokka) hjulet skal animeres til for å stoppe på `indeks`.
 * Går alltid fremover fra `naa`, minst `runder` hele runder, og lander et tilfeldig sted
 * inne i segmentet (ikke på kanten), så det ser naturlig ut.
 */
export function rotasjonTil(naa: number, indeks: number, antall: number, runder = 5, rng: Rng = Math.random): number {
  const seg = 360 / antall
  const slingring = (rng() - 0.5) * seg * 0.7
  const maal = mod(-(indeks * seg + seg / 2 + slingring), 360)
  return naa + runder * 360 + mod(maal - mod(naa, 360), 360)
}

/** Hvilket segment pilen (kl. 12) peker på når hjulet er rotert `rotasjon` grader. */
export function segmentVed(rotasjon: number, antall: number): number {
  const seg = 360 / antall
  return Math.floor(mod(-rotasjon, 360) / seg) % antall
}

/** Kort tekst til selve hjulet; hele spørsmålet vises stort under. */
export function kortTekst(s: string, maks = 26): string {
  return s.length <= maks ? s : s.slice(0, maks - 1).trimEnd() + '…'
}

function mod(a: number, b: number): number {
  return ((a % b) + b) % b
}
