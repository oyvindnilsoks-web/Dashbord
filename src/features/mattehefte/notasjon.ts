// Mini-notasjonen i heftet (`[3|4]`, `25%*80`, `x*2 + 1`) til visning (HTML) og til tale.
// Samme regler som i generatoren (mattelib.disp), så skjermen ser ut som papiret.

const NB = ' '

function ops(e: string, ligning: boolean): string {
  let s = e.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  s = s.replace(/(\d)%/g, `$1${NB}%`)
  s = s.replace(/\*\*(\d+)/g, (_, d: string) => `\x01${d}\x02`)
  if (ligning) s = s.replace(/(\d)\s*\*\s*(?=[x(])/g, '$1')
  s = s.replace(/\*/g, '·').replace(/\//g, ':')
  s = s.replace(/(?<=\d)\.(?=\d)/g, ',')
  s = s.replace(/-/g, '−').replace(/&lt;=/g, '≤').replace(/&gt;=/g, '≥').replace(/==/g, '=')
  return s.replace(/\x01/g, '<sup>').replace(/\x02/g, '</sup>')
}

export const brokHtml = (a: string, b: string) => `<span class="fr"><i>${a}</i><b>${b}</b></span>`

/** Mini-notasjon til HTML. `ligning`: skriv `4*x` som `4x`. */
export function vis(e: string, ligning = false): string {
  const deler = e.split(/\[([^|\]]+)\|([^\]]+)\]/)
  let ut = ''
  for (let i = 0; i < deler.length; i += 3) {
    ut += ops(deler[i], ligning)
    if (i + 2 < deler.length) ut += brokHtml(ops(deler[i + 1], false), ops(deler[i + 2], false))
  }
  return ut
}

/** «17/2» eller «2 1/2» i ferdig formatert svar til stablet brøk. */
export function brokerIHtml(s: string): string {
  return s
    .replace(/(?<![\d/])(\d+) (\d+)\/(\d+)/g, (_, h: string, a: string, b: string) => `${h}${brokHtml(a, b)}`)
    .replace(/(?<![\d/ ])(\d+)\/(\d+)(?![\d/])/g, (_, a: string, b: string) => brokHtml(a, b))
}

/** HTML fra heftet til ren tekst (for aria-etiketter og tale). Brøker blir «3 over 5». */
export function htmlTilTekst(html: string): string {
  return html
    .replace(/<span class="fr"><i>(.*?)<\/i><b>(.*?)<\/b><\/span>/g, ' $1 over $2 ')
    .replace(/<sup>(.*?)<\/sup>/g, ' i $1. potens ')
    .replace(/<br\s*\/?>/g, '. ')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/ /g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
