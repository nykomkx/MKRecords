// Titres et succès (catalogue validé par Nicolas le 2026-12-03 dans l'Atelier).
// Tout est recalculé à partir de l'historique du joueur : rien ne se perd, sauf les titres de classement
// (Empereur, Seigneur…) qui passent au nouveau n°1.
import { COURSES, CUPS, NEW_GROUP, RECORD_TITLES, SNES_GROUP, COURSE_BY_ID } from './courses'
import { MEDALS, isRecord, medalFor, type MedalId } from './medals'
import { BANNERS, BANNER_BY_ID, DEFAULT_BANNER } from './banners'
import type { CourseEntry } from './types'
import type { GeneralRow, RankingKind } from './rankings'

export type Rarity = 'commun' | 'rare' | 'epique' | 'legendaire' | 'mythique'
export const RARITY_ORDER: Rarity[] = ['commun', 'rare', 'epique', 'legendaire', 'mythique']
export const RARITY_NAME: Record<Rarity, string> = { commun: 'Commun', rare: 'Rare', epique: 'Épique', legendaire: 'Légendaire', mythique: 'Mythique' }

/** Ce que la base renvoie pour un joueur (en plus de ses temps validés, déjà publics). */
export interface PlayerProgress {
  /** Tous les temps validés du joueur, du plus ancien au plus récent. */
  times: { courseId: string; timeMs: number; createdAt: string; video: boolean }[]
  purchases: { bannerId: string; boughtAt: string }[]
  visitDays: number
  bestStreak: number
  /** Plus longue suite de semaines avec au moins une visite. */
  bestWeekStreak: number
  /** Plus grand nombre de pièces eues en même temps. */
  maxCoins: number
  /** Compteurs des petits secrets (profils regardés, boutique ouverte…). */
  events: Record<string, number>
  /** Secrets trouvés en cliquant (Boo, logo…). */
  secrets: string[]
  titleId: string | null
  showcase: string[]
  /** Titres de circuit achetés en boutique (identifiants des circuits). */
  titles?: string[]
  /** Titres de classement perdus, gardés en souvenir (« détenu du … au … »), du plus récent au plus ancien. */
  lostTitles?: { title: string; since: string; until: string }[]
}

export interface TitleDef { id: string; name: string; rar: Rarity; how: string; group: string; temp?: boolean }
export interface SuccessDef { id: string; name: string; icon: string; rar: Rarity; cat: string; how: string; secret?: boolean }

// ---------------------------------------------------------------- Titres
const T = (group: string, list: [string, Rarity, string][], temp = false): TitleDef[] =>
  list.map(([name, rar, how]) => ({ id: 't:' + name, name, rar, how, group, temp }))

export const TITLE_GROUPS = ['Classement', 'Progression', 'Maîtres de coupe', 'Coupes', 'Circuits'] as const

const RANK_TITLES = T('Classement', [
  // Mythiques = un seul porteur à la fois (Nicolas, 2026-12-04)
  ['Souverain', 'mythique', 'Être n°1 des trois classements en même temps (temps total, records et médailles)'],
  ['Empereur', 'mythique', 'Être n°1 du classement temps total'],
  ['Seigneur', 'mythique', 'Être n°1 du classement des records'],
  ['Monarque', 'mythique', 'Être n°1 du classement des médailles'],
  ['Némésis', 'legendaire', 'Être 2e du classement temps total'],
  ['Divin', 'legendaire', 'Détenir 5 records en même temps'],
  ['Intouchable', 'legendaire', 'Détenir un record depuis plus de 100 jours'],
  ['Champion', 'legendaire', 'Détenir au moins un record'],
], true)

const PROGRESS_TITLES = T('Progression', [
  ['Rookie', 'commun', 'Poster ton premier temps'],
  ['Pilote du dimanche', 'commun', 'Poster un temps sur 10 circuits'],
  ['Touche-à-tout', 'commun', 'Poster un temps sur les 48 circuits'],
  ['Habitué', 'commun', 'Venir sur le site 30 jours (pas forcément d’affilée)'],
  ['Gratteur de millièmes', 'commun', 'Améliorer 10 fois un temps de moins de 0,050 s'],
  ['Couteau suisse', 'rare', 'Médaille Bronze sur les 48 circuits'],
  ['Roi du drift', 'rare', 'Médaille Argent sur 24 circuits'],
  ['Rétro-gamer', 'rare', 'Médaille Argent sur les 10 circuits SNES'],
  ['Pilote confirmé', 'rare', 'Poster 100 temps validés (améliorations comprises)'],
  ['Outsider', 'rare', 'Entrer dans le top 10 d’un circuit, avec au moins une médaille Bronze'],
  ['Le Régulier', 'rare', 'Poster au moins un temps par semaine, 8 semaines de suite'],
  ['Expert', 'epique', 'Poster 500 temps validés (améliorations comprises)'],
  ['Le Métronome', 'epique', 'Médaille Or sur 24 circuits'],
  ['Virtuose', 'epique', 'Médaille Or sur les 48 circuits'],
  ['Diamant brut', 'epique', 'Ta première médaille Diamant'],
  ['Increvable', 'epique', 'Venir sur le site 100 jours'],
])

const MASTER_TITLES = T('Maîtres de coupe', [
  ['Roi Champignon', 'epique', 'Diamant sur les 4 circuits de la coupe Champignon'],
  ['Mirage du désert', 'epique', 'Diamant sur les 4 circuits de la coupe Fleur'],
  ['Étoile filante', 'epique', 'Diamant sur les 4 circuits de la coupe Étoile'],
  ['Carapace bleue', 'epique', 'Diamant sur les 4 circuits de la coupe Carapace'],
  ['Peau de banane', 'epique', 'Diamant sur les 4 circuits de la coupe Banane'],
  ['Esprit de la forêt', 'epique', 'Diamant sur les 4 circuits de la coupe Feuille'],
  ['Foudre de Bowser', 'epique', 'Diamant sur les 4 circuits de la coupe Éclair'],
  ['Arc-en-ciel vivant', 'epique', 'Diamant sur les 4 circuits de la coupe Spéciale'],
  ['Légende 16 bits', 'epique', 'Diamant sur les 10 circuits SNES'],
  ['Double impact', 'epique', 'Diamant sur les 8 circuits « 2 »'],
])

// Titres rares de coupe : version facile des Maîtres, médaille Bronze sur toute la coupe (Nicolas, 2026-12-04).
const CUP_TITLES = T('Coupes', [
  ['Prince Champignon', 'rare', 'Bronze (ou mieux) sur les 4 circuits de la coupe Champignon'],
  ['Nomade du désert', 'rare', 'Bronze (ou mieux) sur les 4 circuits de la coupe Fleur'],
  ['Poussière d’étoile', 'rare', 'Bronze (ou mieux) sur les 4 circuits de la coupe Étoile'],
  ['Carapace verte', 'rare', 'Bronze (ou mieux) sur les 4 circuits de la coupe Carapace'],
  ['Pelure de banane', 'rare', 'Bronze (ou mieux) sur les 4 circuits de la coupe Banane'],
  ['Feuille d’automne', 'rare', 'Bronze (ou mieux) sur les 4 circuits de la coupe Feuille'],
  ['Étincelle de Bowser', 'rare', 'Bronze (ou mieux) sur les 4 circuits de la coupe Éclair'],
  ['Reflet arc-en-ciel', 'rare', 'Bronze (ou mieux) sur les 4 circuits de la coupe Spéciale'],
  ['Cartouche dorée', 'rare', 'Bronze (ou mieux) sur les 10 circuits SNES'],
  ['Double tour', 'rare', 'Bronze (ou mieux) sur les 8 circuits « 2 »'],
])

const COURSE_TITLES: TitleDef[] = COURSES.map((c) => ({
  id: 'c:' + c.id, name: RECORD_TITLES[c.id], rar: 'commun', how: 'Poster un temps sur ' + c.name + ', puis l’acheter en boutique', group: 'Circuits',
}))

export const TITLES: TitleDef[] = [...RANK_TITLES, ...PROGRESS_TITLES, ...MASTER_TITLES, ...CUP_TITLES, ...COURSE_TITLES]
export const TITLE_BY_ID: Record<string, TitleDef> = Object.fromEntries(TITLES.map((t) => [t.id, t]))

// ---------------------------------------------------------------- Succès
export const SUCCESS_CATS = ['Performances', 'Fidélité', 'Circuits', 'Secrets'] as const
const S = (cat: string, list: [string, string, string, Rarity, string][], secret = false): SuccessDef[] =>
  list.map(([id, name, icon, rar, how]) => ({ id, name, icon, rar, cat, how, secret }))

export const SUCCESSES: SuccessDef[] = [
  ...S('Performances', [
    ['premier-pas', 'Premier pas', 'flag', 'commun', 'Poster ton tout premier temps'],
    ['premier-bronze', 'Premier bronze', 'medal', 'commun', 'Ta première médaille Bronze (ou mieux)'],
    ['premier-argent', 'Premier argent', 'medal', 'commun', 'Ta première médaille Argent (ou mieux)'],
    ['preuve', 'Preuve en image', 'camera', 'commun', 'Envoyer ta première vidéo'],
    ['premier-achat', 'Premier achat', 'coin', 'commun', 'Acheter ta première bannière à la boutique'],
    ['presentable', 'Présentable', 'check', 'commun', 'Porter une bannière de la boutique et un titre'],
    ['exposition', 'Exposition', 'trophy', 'commun', 'Remplir les 3 places de ta vitrine'],
    ['premier-or', 'Premier or', 'trophy', 'rare', 'Ta première médaille Or (ou mieux)'],
    ['centurion', 'Demi-centurion', 'target', 'rare', 'Poster 50 temps au total'],
    ['serie', 'Série en or', 'bolt', 'rare', 'Poster 10 temps dans la même semaine'],
    ['triple', 'Triplé', 'medal', 'rare', 'Gagner une médaille sur 3 circuits le même jour'],
    ['acharne', 'Acharné', 'sword', 'rare', 'Améliorer 5 fois le même circuit'],
    ['realisateur', 'Réalisateur', 'camera', 'rare', 'Envoyer 10 vidéos'],
    ['tirelire', 'Tirelire', 'coin', 'rare', 'Avoir 500 pièces en même temps'],
    ['shopping', 'Accro du shopping', 'heart', 'rare', 'Acheter 10 bannières'],
    ['tour-complet', 'Tour complet', 'map', 'epique', 'Poster un temps sur les 48 circuits'],
    // Collection de médailles (Nicolas, 2026-12-04) : une marche proche et une lointaine pour chaque niveau.
    ['bronze-10', 'Bronzé', 'medal', 'commun', 'Médaille Bronze (ou mieux) sur 10 circuits'],
    ['bronze-25', 'Âge du bronze', 'medal', 'rare', 'Médaille Bronze (ou mieux) sur 25 circuits'],
    ['bronze-48', 'Statue de bronze', 'medal', 'epique', 'Médaille Bronze (ou mieux) sur les 48 circuits'],
    ['argent-10', 'Pièce d’argent', 'medal', 'rare', 'Médaille Argent (ou mieux) sur 10 circuits'],
    ['argent-25', 'Argenterie', 'medal', 'epique', 'Médaille Argent (ou mieux) sur 25 circuits'],
    ['argent-48', 'Vif-argent', 'medal', 'epique', 'Médaille Argent (ou mieux) sur les 48 circuits'],
    ['or-10', 'Chercheur d’or', 'trophy', 'epique', 'Médaille Or (ou mieux) sur 10 circuits'],
    ['or-25', 'Ruée vers l’or', 'trophy', 'epique', 'Médaille Or (ou mieux) sur 25 circuits'],
    ['diamant-brut', 'Diamant brut', 'gem', 'epique', 'Ta première médaille Diamant'],
    ['coupe-doree', 'Coupe dorée', 'crown', 'epique', 'Médaille Or sur les 4 circuits d’une coupe'],
    ['retro-champion', 'Rétro-champion', 'pad', 'epique', 'Médaille Or sur les 10 circuits SNES'],
    ['mille', 'Cent limite', 'infinity', 'epique', 'Poster 100 temps au total'],
    ['inarretable', 'Inarrêtable', 'flame', 'epique', 'Médaille Or (ou mieux) sur 5 circuits en 24 h'],
    ['luxe', 'Goût du luxe', 'gem', 'epique', 'Acheter une bannière légendaire'],
    ['collectionneur', 'Collectionneur', 'star', 'epique', 'Débloquer 25 exploits'],
    ['joaillier', 'Coupe de cristal', 'gem', 'legendaire', 'Médaille Diamant sur les 4 circuits d’une coupe'],
    ['grand-chelem', 'Grand Chelem', 'crown', 'legendaire', 'Médaille Or (ou mieux) sur les 48 circuits'],
    ['mecene', 'Mécène', 'gem', 'legendaire', 'Posséder toutes les bannières de la boutique'],
    ['perfection', 'Perfection', 'star', 'mythique', 'Médaille Diamant sur les 48 circuits'],
    ['regne-absolu', 'Règne absolu', 'crown', 'mythique', 'Détenir les 48 records en même temps'],
  ]),
  ...S('Fidélité', [
    ['semaine', 'Semaine parfaite', 'check', 'commun', 'Passer sur le site 7 jours de suite'],
    ['quinzaine', 'Quinzaine parfaite', 'calendar', 'rare', 'Passer sur le site 14 jours de suite'],
    ['mois', 'Mois parfait', 'calendar', 'epique', 'Passer sur le site 30 jours de suite'],
    ['bimestre', 'Deux mois parfaits', 'star', 'legendaire', 'Passer sur le site 60 jours de suite'],
    ['annee', 'Année parfaite', 'crown', 'mythique', 'Passer sur le site au moins une fois par semaine, 52 semaines de suite'],
  ]),
  ...S('Circuits', [
    ['main-verte', 'Main verte', 'leaf', 'commun', 'Médaille Bronze sur Prairie Meuh Meuh, Chemin du chêne et Gouffre Pissenlit'],
    ['archeologue', 'Archéologue', 'key', 'commun', 'Médaille Bronze sur Bloc ? antique et Jungle Dino Dino'],
    ['mecano', 'Mécano', 'bolt', 'commun', 'Médaille Bronze sur Usine Toad, Spatioport DK et Mont Tchou Tchou'],
    ['citadin', 'Citadin', 'map', 'commun', 'Médaille Bronze sur Trophéopolis et les 2 Cité Fleur-de-sel'],
    ['tribune', 'Tribune', 'podium', 'commun', 'Médaille Bronze sur les 2 Stade Wario et Stade Peach'],
    ['plongeur', 'Plongeur', 'wave', 'commun', 'Médaille Bronze sur Chutes Cheep Cheep et Galion de Wario'],
    ['bazar', 'Marchand de tapis', 'coin', 'commun', 'Médaille Bronze sur les 2 Souk Maskass'],
    ['pique-nique', 'Pique-nique', 'cake', 'commun', 'Médaille Bronze sur Circuit Mario, Prairie Meuh Meuh et Plage Peach'],
    ['insolation', 'Insolation', 'sun', 'rare', 'Médaille Argent sur les 2 Désert du Soleil et Savane sauvage'],
    ['givre', 'Givré', 'snow', 'rare', 'Médaille Argent sur les 2 Alpes DK, SNES Lac Vanille 1 et Cité Sorbet'],
    ['pyromane', 'Pyromane', 'flame', 'rare', 'Médaille Argent sur Château de Bowser et Fournaise osseuse'],
    ['pirate', 'Pirate des airs', 'rocket', 'rare', 'Médaille Argent sur les 2 Bateau volant'],
    ['chocolatier', 'Chocolatier', 'cake', 'rare', 'Médaille Argent sur Montagne Choco et les 2 SNES Île Choco'],
    ['plombier', 'Plombier rétro', 'pad', 'rare', 'Médaille Argent sur les 3 SNES Circuit Mario'],
    ['bananes', 'Bananes à volonté', 'banana', 'rare', 'Médaille Argent sur Spatioport DK et les 2 Alpes DK'],
    ['princesse', 'Princesse', 'flower', 'rare', 'Médaille Argent sur Stade Peach et Plage Peach'],
    ['fantome', 'Fantôme', 'ghost', 'epique', 'Médaille Or sur les 3 SNES Vallée fantôme'],
    ['plagiste', 'Plagiste', 'wave', 'epique', 'Médaille Or sur les 4 plages (les 2 Plage Koopa, Plage Peach, SNES Plage Koopa 1)'],
    ['grain-de-sel', 'Grain de sel', 'shell', 'epique', 'Médaille Or sur les 2 Cité Fleur-de-sel'],
    ['freres', 'Frères Mario', 'mushroom', 'epique', 'Médaille Or sur les 2 Circuit Mario Bros.'],
    ['wario', 'Wario ou rien', 'coin', 'epique', 'Médaille Or sur les 2 Stade Wario et Galion de Wario'],
    ['nuages', 'Tête dans les nuages', 'star', 'epique', 'Médaille Or sur Route Arc-en-ciel, Pic de l’observatoire et Cité Sorbet'],
    ['boss-final', 'Boss final', 'flame', 'epique', 'Médaille Or sur Château de Bowser et Route Arc-en-ciel'],
    ['deuxieme-service', 'Deuxième service', 'swap', 'epique', 'Médaille Or sur les 8 versions « 2 »'],
    ['arc', 'Au bout de l’arc-en-ciel', 'star', 'epique', 'Médaille Diamant sur Route Arc-en-ciel'],
    ['spectre', 'Spectre', 'ghost', 'legendaire', 'Médaille Diamant sur les 3 SNES Vallée fantôme'],
    ['roi-plage', 'Roi de la plage', 'wave', 'legendaire', 'Médaille Diamant sur les 4 plages'],
    ['double-diamant', 'Double diamant', 'gem', 'epique', 'Médaille Diamant sur un circuit et sa version « 2 »'],
    ['legende-retro', 'Légende rétro', 'pad', 'legendaire', 'Médaille Diamant sur les 10 circuits SNES'],
    ['moustache', 'Moustache d’or', 'mushroom', 'legendaire', 'Médaille Diamant sur Circuit Mario, les 2 Circuit Mario Bros. et les 3 SNES Circuit Mario'],
  ]),
  ...S('Secrets', [
    ['chez-nyko', 'Chez Nyko', 'heart', 'commun', 'Visiter le profil de Nyko, le créateur du site'],
    ['clic', 'Clic clic clic', 'question', 'commun', 'Cliquer 10 fois de suite sur le logo MK Records'],
    ['egare', 'Égaré', 'map', 'commun', 'Tomber sur une page qui n’existe pas'],
    ['narcisse', 'Narcisse', 'eye', 'commun', 'Ouvrir ton propre profil 50 fois'],
    ['curieux', 'Curieux', 'users', 'commun', 'Regarder le profil de 10 joueurs'],
    ['fan', 'Fan n°1', 'crown', 'commun', 'Ouvrir le profil de l’Empereur'],
    ['brelan', 'Brelan', 'dice', 'rare', 'Un temps qui finit par trois chiffres identiques (.111, .222…)'],
    ['coucou', 'Coucou !', 'ghost', 'rare', 'Trouver le Boo caché quelque part sur le site'],
    ['vitrine', 'Lèche-vitrine', 'coin', 'rare', 'Ouvrir la boutique 7 jours différents'],
    ['indecis', 'Indécis', 'swap', 'rare', 'Changer 10 fois de bannière'],
    ['supporter', 'Supporter', 'camera', 'rare', 'Regarder 10 vidéos d’autres joueurs'],
    ['pile-poil', 'Pile-poil', 'dice', 'epique', 'Un temps qui finit par .000'],
    ['jumeaux', 'Jumeaux', 'eye', 'epique', 'Faire exactement le même temps qu’un autre joueur'],
    ['millieme', 'Au millième', 'clock', 'epique', 'Améliorer ton propre temps d’un seul millième'],
    ['champis', 'Chasse aux champis', 'mushroom', 'epique', 'Trouver les 3 champignons cachés sur le site (les cachettes changent chaque jour)'],
    ['photo-finish', 'Photo finish', 'clock', 'epique', 'Passer devant un joueur d’un seul millième'],
    ['agent', 'Agent 007', 'dice', 'epique', 'Un temps qui finit par .007'],
    ['jackpot', 'Jackpot', 'coin', 'epique', 'Un temps qui finit par .777'],
    ['initie', 'Initié', 'key', 'legendaire', 'Débloquer 10 exploits secrets'],
  ], true),
]
export const SUCCESS_BY_ID: Record<string, SuccessDef> = Object.fromEntries(SUCCESSES.map((s) => [s.id, s]))

/** Secrets qu'on débloque en cliquant quelque part (la base accepte seulement ceux-là). */
export const CLICK_SECRETS = ['chez-nyko', 'clic', 'egare', 'fan', 'coucou'] as const

// ---------------------------------------------------------------- Calcul
const TIER: Record<MedalId, number> = { fer: 0, bronze: 1, argent: 2, or: 3, diamant: 4 }
const SNES = COURSES.filter((c) => c.cup === SNES_GROUP).map((c) => c.id)
const TWOS = COURSES.filter((c) => c.cup === NEW_GROUP).map((c) => c.id)
const BEACHES = ['koopa-troopa-beach', 'koopa-troopa-beach-2', 'peach-beach', 'snes-koopa-beach-1']
const GHOSTS = ['snes-ghost-valley-1', 'snes-ghost-valley-2', 'snes-ghost-valley-3']
const MASTER_CUPS: [string, string[]][] = [
  ...CUPS.map((c, i): [string, string[]] => [MASTER_TITLES[i].id, c.courses]),
  [MASTER_TITLES[8].id, SNES],
  [MASTER_TITLES[9].id, TWOS],
]
const GROUP_SUCCESS: [string, number, string[]][] = [
  ['main-verte', 1, ['moo-moo-meadows', 'acorn-heights', 'dandelion-depths']],
  ['archeologue', 1, ['great-block-ruins', 'dino-dino-jungle']],
  ['mecano', 1, ['toads-factory', 'dk-spaceport', 'whistlestop-summit']],
  ['citadin', 1, ['crown-city', 'salty-salty-speedway', 'salty-salty-speedway-2']],
  ['tribune', 1, ['wario-stadium', 'wario-stadium-2', 'peach-stadium']],
  ['plongeur', 1, ['cheep-cheep-falls', 'wario-shipyard']],
  ['bazar', 1, ['shy-guy-bazaar', 'shy-guy-bazaar-2']],
  ['pique-nique', 1, ['mario-circuit', 'moo-moo-meadows', 'peach-beach']],
  ['insolation', 2, ['desert-hills', 'desert-hills-2', 'faraway-oasis']],
  ['givre', 2, ['dk-pass', 'dk-pass-2', 'snes-vanilla-lake-1', 'sky-high-sundae']],
  ['pyromane', 2, ['bowsers-castle', 'dry-bones-burnout']],
  ['pirate', 2, ['airship-fortress', 'airship-fortress-2']],
  ['chocolatier', 2, ['choco-mountain', 'snes-choco-island-1', 'snes-choco-island-2']],
  ['plombier', 2, ['snes-mario-circuit-1', 'snes-mario-circuit-2', 'snes-mario-circuit-3']],
  ['bananes', 2, ['dk-spaceport', 'dk-pass', 'dk-pass-2']],
  ['princesse', 2, ['peach-stadium', 'peach-beach']],
  ['fantome', 3, GHOSTS],
  ['plagiste', 3, BEACHES],
  ['grain-de-sel', 3, ['salty-salty-speedway', 'salty-salty-speedway-2']],
  ['freres', 3, ['mario-bros-circuit', 'mario-bros-circuit-2']],
  ['wario', 3, ['wario-stadium', 'wario-stadium-2', 'wario-shipyard']],
  ['nuages', 3, ['rainbow-road', 'starview-peak', 'sky-high-sundae']],
  ['boss-final', 3, ['bowsers-castle', 'rainbow-road']],
  ['deuxieme-service', 3, TWOS],
  ['retro-champion', 3, SNES],
  ['arc', 4, ['rainbow-road']],
  ['spectre', 4, GHOSTS],
  ['roi-plage', 4, BEACHES],
  ['legende-retro', 4, SNES],
  ['moustache', 4, ['mario-circuit', 'mario-bros-circuit', 'mario-bros-circuit-2', 'snes-mario-circuit-1', 'snes-mario-circuit-2', 'snes-mario-circuit-3']],
]

const parisDay = (iso: string) => new Date(iso).toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' })
/** Numéro de semaine (lundi → dimanche, heure de Paris). */
const weekNo = (iso: string) => Math.floor((Date.parse(parisDay(iso)) / 86400000 + 3) / 7)

export interface Unlocks {
  titles: Set<string>
  successes: Set<string>
}

export interface UnlockContext {
  playerId: string
  progress: PlayerProgress
  /** Meilleurs temps du joueur avec leur place. */
  entries: CourseEntry[]
  /** Tous les meilleurs temps du site (pour Jumeaux et Photo finish). */
  allEntries?: CourseEntry[]
  rankings?: Record<RankingKind, GeneralRow[]> | null
  now?: number
}

export function computeUnlocks(ctx: UnlockContext): Unlocks {
  const { progress: p, entries } = ctx
  const now = ctx.now ?? Date.now()
  const titles = new Set<string>()
  const ok = new Set<string>()
  const times = [...p.times].sort((a, b) => a.createdAt.localeCompare(b.createdAt))

  // Historique : améliorations et médailles gagnées
  const best = new Map<string, number>()
  const improvements = new Map<string, number>()
  let tinyImprovements = 0
  const medalGains: { courseId: string; tier: number; at: string }[] = []
  for (const t of times) {
    const prev = best.get(t.courseId)
    if (prev !== undefined && t.timeMs < prev) {
      improvements.set(t.courseId, (improvements.get(t.courseId) ?? 0) + 1)
      if (prev - t.timeMs < 50) tinyImprovements++
      if (prev - t.timeMs === 1) ok.add('millieme')
    }
    if (prev === undefined || t.timeMs < prev) {
      const before = prev === undefined ? -1 : TIER[medalFor(t.courseId, prev).id]
      const after = TIER[medalFor(t.courseId, t.timeMs).id]
      if (after > before && after >= 1) medalGains.push({ courseId: t.courseId, tier: after, at: t.createdAt })
      best.set(t.courseId, t.timeMs)
    }
  }
  const tierOf = (id: string) => (best.has(id) ? TIER[medalFor(id, best.get(id)!).id] : -1)
  const countAt = (tier: number) => COURSES.filter((c) => tierOf(c.id) >= tier).length
  const all = (ids: string[], tier: number) => ids.every((id) => tierOf(id) >= tier)
  const played = best.size
  const maxTier = Math.max(-1, ...COURSES.map((c) => tierOf(c.id)))

  // Titres de progression
  const add = (name: string, cond: boolean) => cond && titles.add('t:' + name)
  add('Rookie', times.length >= 1)
  add('Pilote du dimanche', played >= 10)
  add('Touche-à-tout', played >= COURSES.length)
  add('Habitué', p.visitDays >= 30)
  add('Gratteur de millièmes', tinyImprovements >= 10)
  add('Couteau suisse', countAt(1) >= COURSES.length)
  add('Roi du drift', countAt(2) >= 24)
  add('Rétro-gamer', all(SNES, 2))
  const weeks = [...new Set(times.map((t) => weekNo(t.createdAt)))].sort((a, b) => a - b)
  let run = 0, bestRun = 0
  weeks.forEach((w, i) => { run = i > 0 && w === weeks[i - 1] + 1 ? run + 1 : 1; bestRun = Math.max(bestRun, run) })
  add('Le Régulier', bestRun >= 8)
  add('Le Métronome', countAt(3) >= 24)
  add('Virtuose', countAt(3) >= COURSES.length)
  add('Diamant brut', maxTier >= 4)
  add('Increvable', p.visitDays >= 100)
  for (const [id, ids] of MASTER_CUPS) if (all(ids, 4)) titles.add(id)
  MASTER_CUPS.forEach(([, ids], i) => { if (all(ids, 1)) titles.add(CUP_TITLES[i].id) })
  add('Pilote confirmé', times.length >= 100)
  add('Expert', times.length >= 500)
  add('Outsider', entries.some((e) => e.rank <= 10 && TIER[medalFor(e.courseId, e.timeMs).id] >= 1))
  // Titres de circuit : achetés en boutique après un temps sur le circuit (Nicolas, 2026-12-04)
  for (const id of p.titles ?? []) if (COURSE_BY_ID[id]) titles.add('c:' + id)

  // Titres de classement (temporaires)
  const pos = (k: RankingKind) => ctx.rankings?.[k].find((r) => r.playerId === ctx.playerId)?.position
  const records = entries.filter(isRecord)
  add('Empereur', pos('temps') === 1)
  add('Seigneur', pos('records') === 1)
  add('Monarque', pos('medailles') === 1)
  add('Souverain', pos('temps') === 1 && pos('records') === 1 && pos('medailles') === 1)
  add('Némésis', pos('temps') === 2)
  add('Champion', records.length >= 1)
  add('Divin', records.length >= 5)
  add('Intouchable', records.some((e) => now - Date.parse(e.createdAt) > 100 * 86400000))

  // Succès : exploits
  const yes = (id: string, cond: boolean) => cond && ok.add(id)
  yes('premier-pas', times.length >= 1)
  yes('premier-bronze', maxTier >= 1)
  yes('premier-argent', maxTier >= 2)
  yes('premier-or', maxTier >= 3)
  yes('diamant-brut', maxTier >= 4)
  const videos = times.filter((t) => t.video).length
  yes('preuve', videos >= 1)
  yes('realisateur', videos >= 10)
  yes('premier-achat', p.purchases.length >= 1)
  yes('shopping', p.purchases.length >= 10)
  yes('luxe', p.purchases.some((b) => BANNER_BY_ID[b.bannerId]?.rar === 'legendaire'))
  const owned = new Set(p.purchases.map((b) => b.bannerId))
  yes('mecene', BANNERS.every((b) => b.id === DEFAULT_BANNER || owned.has(b.id)))
  yes('tirelire', p.maxCoins >= 500)
  yes('centurion', times.length >= 50)
  yes('mille', times.length >= 100)
  const perWeek = new Map<number, number>()
  for (const t of times) perWeek.set(weekNo(t.createdAt), (perWeek.get(weekNo(t.createdAt)) ?? 0) + 1)
  yes('serie', [...perWeek.values()].some((n) => n >= 10))
  const perDay = new Map<string, Set<string>>()
  for (const g of medalGains) {
    const d = parisDay(g.at)
    if (!perDay.has(d)) perDay.set(d, new Set())
    perDay.get(d)!.add(g.courseId)
  }
  yes('triple', [...perDay.values()].some((s) => s.size >= 3))
  const golds = medalGains.filter((g) => g.tier >= 3).map((g) => ({ c: g.courseId, at: Date.parse(g.at) }))
  yes('inarretable', golds.some((g) => new Set(golds.filter((h) => h.at >= g.at && h.at - g.at <= 86400000).map((h) => h.c)).size >= 5))
  yes('acharne', [...improvements.values()].some((n) => n >= 5))
  yes('tour-complet', played >= COURSES.length)
  yes('coupe-doree', CUPS.some((c) => all(c.courses, 3)))
  yes('joaillier', CUPS.some((c) => all(c.courses, 4)))
  yes('grand-chelem', countAt(3) >= COURSES.length)
  for (const [tier, name] of [[1, 'bronze'], [2, 'argent'], [3, 'or']] as const)
    for (const n of [10, 25, 48]) if (SUCCESS_BY_ID[`${name}-${n}`]) yes(`${name}-${n}`, countAt(tier) >= Math.min(n, COURSES.length))
  yes('perfection', countAt(4) >= COURSES.length)
  yes('regne-absolu', records.length >= COURSES.length)

  // Fidélité
  yes('semaine', p.bestStreak >= 7)
  yes('quinzaine', p.bestStreak >= 14)
  yes('mois', p.bestStreak >= 30)
  yes('bimestre', p.bestStreak >= 60)
  yes('annee', p.bestWeekStreak >= 52)

  // Circuits
  for (const [id, tier, ids] of GROUP_SUCCESS) yes(id, all(ids, tier))
  yes('double-diamant', TWOS.some((id) => all([id, id.replace(/-2$/, '')], 4)))

  // Secrets
  for (const s of p.secrets) if (SUCCESS_BY_ID[s]) ok.add(s)
  const ends = times.map((t) => t.timeMs % 1000)
  yes('brelan', ends.some((m) => m % 111 === 0))
  yes('pile-poil', ends.includes(0))
  yes('jackpot', ends.includes(777))
  yes('agent', ends.includes(7))
  yes('narcisse', (p.events.self_view ?? 0) >= 50)
  yes('curieux', (p.events.profile ?? 0) >= 10)
  yes('vitrine', (p.events.shop_day ?? 0) >= 7)
  yes('indecis', (p.events.banner_change ?? 0) >= 10)
  yes('supporter', (p.events.video_watch ?? 0) >= 10)
  yes('champis', (p.events.champi ?? 0) >= 3)
  if (ctx.allEntries) {
    const others = new Map<string, number[]>()
    for (const e of ctx.allEntries) if (e.playerId !== ctx.playerId) {
      if (!others.has(e.courseId)) others.set(e.courseId, [])
      others.get(e.courseId)!.push(e.timeMs)
    }
    yes('jumeaux', times.some((t) => others.get(t.courseId)?.includes(t.timeMs)))
    yes('photo-finish', entries.some((e) => others.get(e.courseId)?.includes(e.timeMs + 1)))
  }

  // Ceux qui dépendent du profil et des autres succès
  yes('presentable', !!p.titleId && titles.has(p.titleId) && p.purchases.length > 0)
  yes('exposition', p.showcase.filter((id) => ok.has(id)).length >= 3)
  const secretCount = SUCCESSES.filter((s) => s.secret && s.id !== 'initie' && ok.has(s.id)).length
  yes('initie', secretCount >= 10)
  yes('collectionneur', [...ok].filter((id) => id !== 'collectionneur').length >= 25)

  return { titles, successes: ok }
}

/** Le titre choisi n'est montré que s'il est vraiment débloqué. */
export function shownTitle(p: PlayerProgress, u: Unlocks): TitleDef | null {
  return p.titleId && u.titles.has(p.titleId) ? TITLE_BY_ID[p.titleId] ?? null : null
}
export function shownShowcase(p: PlayerProgress, u: Unlocks): SuccessDef[] {
  return p.showcase.filter((id) => u.successes.has(id)).slice(0, 3).map((id) => SUCCESS_BY_ID[id]).filter(Boolean)
}

/** Médailles d'un circuit, pour les petits rappels. */
export const MEDAL_NAMES = MEDALS.map((m) => m.name)
export const courseName = (id: string) => COURSE_BY_ID[id]?.name ?? id

/** Succès qu'un seul joueur peut avoir à la fois : ils comptent seulement dans le bonus au-delà de 100 % (Nicolas, 2026-12-04). */
export const BONUS_ONLY = new Set(['regne-absolu'])

/** Pièces gagnées une seule fois par succès débloqué (Nicolas, 2026-12-04) : peu pour les communs et rares, beaucoup en haut. */
export const SUCCESS_COINS: Record<Rarity, number> = { commun: 10, rare: 30, epique: 75, legendaire: 250, mythique: 1000 }

/** Complétion du profil (règle de Nicolas, 2026-12-04) : toutes les bannières de la boutique
 *  (la Classique offerte ne compte pas) + les 48 titres de circuit + tous les succès non cachés = 100 %.
 *  Les succès cachés font monter jusqu'à 120 %. Arrondi vers le bas : 100 % seulement quand tout y est. */
export function completion(p: PlayerProgress, u: Unlocks): number {
  const shop = BANNERS.filter((b) => b.id !== DEFAULT_BANNER)
  const owned = new Set(p.purchases.map((b) => b.bannerId))
  const normal = SUCCESSES.filter((s) => !s.secret && !BONUS_ONLY.has(s.id))
  const hidden = SUCCESSES.filter((s) => s.secret || BONUS_ONLY.has(s.id))
  const circuitTitles = new Set((p.titles ?? []).filter((id) => COURSE_BY_ID[id]))
  const base = shop.filter((b) => owned.has(b.id)).length + circuitTitles.size + normal.filter((s) => u.successes.has(s.id)).length
  const bonus = hidden.length ? (hidden.filter((s) => u.successes.has(s.id)).length / hidden.length) * 20 : 0
  return Math.floor((base / (shop.length + COURSES.length + normal.length)) * 100 + bonus + 1e-9)
}
