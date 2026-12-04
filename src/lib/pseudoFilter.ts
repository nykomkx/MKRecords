// Filtre des pseudos insultants ou obscènes (Nicolas, 2026-12-04).
// La même liste est recopiée dans la base (migration 0014) : si tu changes
// la liste ici, lance `node scripts/build-pseudo-filter.mjs` pour régénérer le SQL.
// Le filtre arrête la plupart des cas ; le bouton « Renommer » de Modération rattrape le reste.

/** Mots refusés n'importe où dans le pseudo (même collés : « GrosConnard »). */
export const BANNED_ANYWHERE = [
  // français
  'connard', 'conard', 'connasse', 'salope', 'salaud', 'encule', 'batard', 'putain', 'petasse', 'pouffiasse', 'poufiasse',
  'merde', 'couille', 'niquer', 'niktamer', 'tamere', 'tagueule', 'fdp', 'filsdepute', 'enfoire', 'trouduc',
  'bougnoule', 'youpin', 'negre', 'gouine', 'tarlouze', 'tafiole', 'pedophile', 'sodomi', 'branlette', 'branleur',
  'fellation', 'suceur', 'suceuse', 'zgeg', 'teub', 'nichon', 'clito', 'porno', 'partouze', 'bukkake', 'ejacul', 'sperme',
  // anglais
  'fuck', 'bullshit', 'bitch', 'cunt', 'pussy', 'nigger', 'nigga', 'faggot', 'whore', 'slut', 'asshole', 'motherf', 'blowjob',
  'dildo', 'porn', 'penis', 'vagina', 'boobs', 'cumshot',
  // haine
  'hitler', 'siegheil', 'heilhit', 'kukluxklan',
]

/** Mots courts refusés seulement s'ils sont seuls (pour ne pas bloquer « Conrad », « Habite », « Culture »…). */
export const BANNED_WORDS = [
  'con', 'cons', 'pute', 'putes', 'pd', 'pede', 'tapette', 'bite', 'cul', 'anus', 'chatte', 'foutre', 'viol', 'violeur', 'pedo',
  'baise', 'baiser', 'suce', 'sexe', 'sex', 'ntm', 'tg', 'nazi', 'nazis', 'adolf', 'nique', 'shit', 'kkk', 'negro', 'fag', 'dick', 'cock', 'rape', 'cum', 'tits',
]

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '!': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '8': 'b' }

/** Minuscules, sans accents, chiffres-lettres remplacés (« c0nn4rd » → « connard »). */
export function normalizePseudo(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[0-9!@$]/g, (c) => LEET[c] ?? c)
}

// « connard » accepte aussi « connnnard » : chaque lettre peut être répétée.
const stretch = (w: string) => w.split('').map((c) => `${c}+`).join('')

export function pseudoIsClean(pseudo: string): boolean {
  const n = normalizePseudo(pseudo)
  const compact = n.replace(/[^a-z]/g, '')
  if (BANNED_ANYWHERE.some((w) => new RegExp(stretch(w)).test(compact))) return false
  const pieces = [...n.split(/[^a-z]+/).filter(Boolean), compact]
  return !pieces.some((p) => BANNED_WORDS.some((w) => new RegExp(`^${stretch(w)}$`).test(p)))
}
