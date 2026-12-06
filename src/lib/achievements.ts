// Titres et succès (catalogue validé par Nicolas le 2026-12-03 dans l'Atelier).
// Tout est recalculé à partir de l'historique du joueur : rien ne se perd, sauf les titres de classement
// (Empereur, Seigneur…) qui passent au nouveau n°1.
import { COURSES, CUPS, NEW_GROUP, RECORD_TITLES, SNES_GROUP, COURSE_BY_ID } from './courses'
import { MEDALS, isRecord, medalFor, type MedalId } from './medals'
import { BANNERS, BANNER_BY_ID, DEFAULT_BANNER } from './banners'
import type { CourseEntry } from './types'
import type { GeneralRow, RankingKind } from './rankings'

// Céleste : au-dessus de Mythique, pour les exploits quasi impossibles (Nicolas, 2026-12-06).
export type Rarity = 'commun' | 'rare' | 'epique' | 'legendaire' | 'mythique' | 'celeste'
export const RARITY_ORDER: Rarity[] = ['commun', 'rare', 'epique', 'legendaire', 'mythique', 'celeste']
export const RARITY_NAME: Record<Rarity, string> = { commun: 'Commun', rare: 'Rare', epique: 'Épique', legendaire: 'Légendaire', mythique: 'Mythique', celeste: 'Céleste' }

/** Ce que la base renvoie pour un joueur (en plus de ses temps validés, déjà publics). */
export interface PlayerProgress {
  /** Tous les temps validés du joueur, du plus ancien au plus récent. */
  times: { courseId: string; timeMs: number; createdAt: string; video: boolean }[]
  purchases: { bannerId: string; boughtAt: string }[]
  visitDays: number
  bestStreak: number
  /** Plus longue suite de semaines avec au moins une visite. */
  bestWeekStreak: number
  /** Plus grand nombre de jetons eues en même temps. */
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
  ['G.O.A.T', 'mythique', 'Être n°1 des trois classements en même temps (temps total, records et rangs)'],
  ['Empereur', 'mythique', 'Être n°1 du classement temps total'],
  ['Seigneur', 'mythique', 'Être n°1 du classement des records'],
  ['Monarque', 'mythique', 'Être n°1 du classement des rangs'],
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
  ['Couteau suisse', 'rare', 'Rang Bronze sur les 48 circuits'],
  ['Roi du drift', 'rare', 'Rang Émeraude sur 24 circuits'],
  ['Rétro-gamer', 'rare', 'Rang Émeraude sur les 10 circuits SNES'],
  ['Outsider', 'rare', 'Entrer dans le top 10 d’un circuit, avec au moins un rang Bronze'],
  ['Le Régulier', 'rare', 'Poster au moins un temps par semaine, 8 semaines de suite'],
  ['Le Métronome', 'epique', 'Rang Saphir sur 24 circuits'],
  ['Virtuose', 'epique', 'Rang Saphir sur les 48 circuits'],
  ['Diamant brut', 'legendaire', 'Ton premier rang Diamant'],
  ['Increvable', 'epique', 'Venir sur le site 100 jours'],
])

const MASTER_TITLES = T('Maîtres de coupe', [
  ['Roi Champignon', 'epique', 'Rubis sur les 4 circuits de la coupe Champignon'],
  ['Mirage du désert', 'epique', 'Rubis sur les 4 circuits de la coupe Fleur'],
  ['Étoile filante', 'epique', 'Rubis sur les 4 circuits de la coupe Étoile'],
  ['Carapace bleue', 'epique', 'Rubis sur les 4 circuits de la coupe Carapace'],
  ['Peau de banane', 'epique', 'Rubis sur les 4 circuits de la coupe Banane'],
  ['Esprit de la forêt', 'epique', 'Rubis sur les 4 circuits de la coupe Feuille'],
  ['Foudre de Bowser', 'epique', 'Rubis sur les 4 circuits de la coupe Éclair'],
  ['Arc-en-ciel vivant', 'epique', 'Rubis sur les 4 circuits de la coupe Spéciale'],
  ['Légende 16 bits', 'epique', 'Rubis sur les 10 circuits SNES'],
  ['Double impact', 'epique', 'Rubis sur les 8 circuits « 2 »'],
])

// Titres rares de coupe : version facile des Maîtres, rang Or sur toute la coupe (l'ancien Bronze, même temps).
// Maîtres de coupe : Rubis (l'ancien Diamant, même temps). 8 rangs : Nicolas, 2026-12-06.
const CUP_TITLES = T('Coupes', [
  ['Prince Champignon', 'rare', 'Or (ou mieux) sur les 4 circuits de la coupe Champignon'],
  ['Nomade du désert', 'rare', 'Or (ou mieux) sur les 4 circuits de la coupe Fleur'],
  ['Poussière d’étoile', 'rare', 'Or (ou mieux) sur les 4 circuits de la coupe Étoile'],
  ['Carapace verte', 'rare', 'Or (ou mieux) sur les 4 circuits de la coupe Carapace'],
  ['Pelure de banane', 'rare', 'Or (ou mieux) sur les 4 circuits de la coupe Banane'],
  ['Feuille d’automne', 'rare', 'Or (ou mieux) sur les 4 circuits de la coupe Feuille'],
  ['Étincelle de Bowser', 'rare', 'Or (ou mieux) sur les 4 circuits de la coupe Éclair'],
  ['Reflet arc-en-ciel', 'rare', 'Or (ou mieux) sur les 4 circuits de la coupe Spéciale'],
  ['Cartouche dorée', 'rare', 'Or (ou mieux) sur les 10 circuits SNES'],
  ['Double tour', 'rare', 'Or (ou mieux) sur les 8 circuits « 2 »'],
])

const COURSE_TITLES: TitleDef[] = COURSES.map((c) => ({
  id: 'c:' + c.id, name: RECORD_TITLES[c.id], rar: 'commun', how: 'Poster un temps sur ' + c.name + ', puis l’acheter en boutique', group: 'Circuits',
}))

export const TITLES: TitleDef[] = [...RANK_TITLES, ...PROGRESS_TITLES, ...MASTER_TITLES, ...CUP_TITLES, ...COURSE_TITLES]
export const TITLE_BY_ID: Record<string, TitleDef> = Object.fromEntries(TITLES.map((t) => [t.id, t]))

// ---------------------------------------------------------------- Succès
export const SUCCESS_CATS = ['Performances', 'Collection', 'Fidélité', 'Circuits', 'Secrets'] as const
const S = (cat: string, list: [string, string, string, Rarity, string][], secret = false): SuccessDef[] =>
  list.map(([id, name, icon, rar, how]) => ({ id, name, icon, rar, cat, how, secret }))

export const SUCCESSES: SuccessDef[] = [
  ...S('Performances', [
    ['premier-pas', 'Premier pas', 'flag', 'commun', 'Poster ton tout premier temps'],
    ['premier-bronze', 'Premier bronze', 'medal', 'commun', 'Ton premier rang Bronze (ou mieux)'],
    ['premier-argent', 'Premier argent', 'medal', 'commun', 'Ton premier rang Argent (ou mieux)'],
    ['premier-or', 'Premier or', 'trophy', 'rare', 'Ton premier rang Or (ou mieux)'],
    ['premiere-emeraude', 'Première émeraude', 'gem', 'rare', 'Ton premier rang Émeraude (ou mieux)'],
    ['premier-saphir', 'Premier saphir', 'gem', 'epique', 'Ton premier rang Saphir (ou mieux)'],
    ['premier-rubis', 'Premier rubis', 'gem', 'epique', 'Ton premier rang Rubis (ou mieux)'],
    // Exploit renommé « Premier diamant » (Nicolas le cherchait) ; le TITRE « Diamant brut » garde son nom.
    ['diamant-brut', 'Premier diamant', 'gem', 'legendaire', 'Ton premier rang Diamant'],
    ['podium', 'Podium', 'podium', 'rare', 'Être dans le top 3 du classement d’un circuit'],
    ['polyvalent', 'Polyvalent', 'star', 'rare', 'Rang Or (ou mieux) sur au moins un circuit de chaque coupe'],
    ['triple', 'Triplé', 'medal', 'rare', 'Gagner un rang Bronze (ou mieux) sur 3 circuits le même jour'],
    ['saut-geant', 'Saut de géant', 'arrow', 'rare', 'Monter de 2 rangs d’un coup sur un circuit en une seule amélioration (ex : Bronze → Or)'],
    ['tour-complet', 'Tour complet', 'map', 'epique', 'Poster un temps sur les 48 circuits'],
    // Collection de rangs (Nicolas, 2026-12-04, 8 rangs le 2026-12-06) : 10, 25 et 48 circuits pour chaque rang.
    ['bronze-10', 'Bronzé', 'medal', 'commun', 'Rang Bronze (ou mieux) sur 10 circuits'],
    ['bronze-25', 'Âge du bronze', 'medal', 'commun', 'Rang Bronze (ou mieux) sur 25 circuits'],
    ['bronze-48', 'Statue de bronze', 'medal', 'rare', 'Rang Bronze (ou mieux) sur les 48 circuits'],
    ['argent-10', 'Pièce d’argent', 'medal', 'commun', 'Rang Argent (ou mieux) sur 10 circuits'],
    ['argent-25', 'Argenterie', 'medal', 'rare', 'Rang Argent (ou mieux) sur 25 circuits'],
    ['argent-48', 'Vif-argent', 'medal', 'rare', 'Rang Argent (ou mieux) sur les 48 circuits'],
    ['or-10', 'Chercheur d’or', 'trophy', 'rare', 'Rang Or (ou mieux) sur 10 circuits'],
    ['or-25', 'Ruée vers l’or', 'trophy', 'rare', 'Rang Or (ou mieux) sur 25 circuits'],
    ['or-48', 'Âge d’or', 'trophy', 'epique', 'Rang Or (ou mieux) sur les 48 circuits'],
    ['emeraude-10', 'Éclat d’émeraude', 'gem', 'rare', 'Rang Émeraude (ou mieux) sur 10 circuits'],
    ['emeraude-25', 'Trésor d’émeraudes', 'gem', 'epique', 'Rang Émeraude (ou mieux) sur 25 circuits'],
    ['emeraude-48', 'Couronne d’émeraudes', 'crown', 'epique', 'Rang Émeraude (ou mieux) sur les 48 circuits'],
    ['saphir-10', 'Éclat de saphir', 'gem', 'epique', 'Rang Saphir (ou mieux) sur 10 circuits'],
    ['saphir-25', 'Trésor de saphirs', 'gem', 'epique', 'Rang Saphir (ou mieux) sur 25 circuits'],
    ['rubis-10', 'Éclat de rubis', 'gem', 'legendaire', 'Rang Rubis (ou mieux) sur 10 circuits'],
    ['rubis-25', 'Trésor de rubis', 'gem', 'legendaire', 'Rang Rubis (ou mieux) sur 25 circuits'],
    ['rubis-48', 'Couronne de rubis', 'crown', 'mythique', 'Rang Rubis (ou mieux) sur les 48 circuits'],
    // Gamme Diamant (Nicolas, 2026-12-06) : des marches entre 1 et 10 circuits.
    ['diamant-3', 'Trio de diamants', 'gem', 'legendaire', 'Rang Diamant sur 3 circuits'],
    ['diamant-5', 'Rivière de diamants', 'gem', 'mythique', 'Rang Diamant sur 5 circuits'],
    ['diamant-10', 'Éclat de diamant', 'gem', 'mythique', 'Rang Diamant sur 10 circuits'],
    ['diamant-25', 'Trésor de diamants', 'gem', 'mythique', 'Rang Diamant sur 25 circuits'],
    ['coupe-doree', 'Coupe de saphir', 'crown', 'epique', 'Rang Saphir (ou mieux) sur les 4 circuits d’une coupe'],
    ['retro-champion', 'Rétro-champion', 'pad', 'epique', 'Rang Saphir (ou mieux) sur les 10 circuits SNES'],
    ['podium-10', 'Habitué du podium', 'podium', 'epique', 'Être dans le top 3 du classement sur 10 circuits'],
    ['inarretable', 'Inarrêtable', 'flame', 'epique', 'Rang Saphir (ou mieux) sur 5 circuits en 24 h'],
    ['joaillier', 'Coupe de rubis', 'gem', 'legendaire', 'Rang Rubis (ou mieux) sur les 4 circuits d’une coupe'],
    ['coupe-cristal', 'Coupe de cristal', 'gem', 'mythique', 'Rang Diamant sur les 4 circuits d’une coupe'],
    ['grand-chelem', 'Grand Chelem', 'crown', 'legendaire', 'Rang Saphir (ou mieux) sur les 48 circuits'],
    ['perfection', 'Perfection', 'star', 'celeste', 'Rang Diamant sur les 48 circuits'],
    ['regne-absolu', 'Règne absolu', 'crown', 'celeste', 'Détenir les 48 records en même temps'],
  ]),
  // Boutique, bannière et vidéos à part des courses (Nicolas, 2026-12-06).
  ...S('Collection', [
    ['preuve', 'Preuve en image', 'camera', 'commun', 'Envoyer ta première vidéo'],
    ['premier-achat', 'Premier achat', 'coin', 'commun', 'Acheter ta première bannière à la boutique'],
    ['presentable', 'Présentable', 'check', 'commun', 'Équiper une bannière de la boutique et un titre'],
    ['exposition', 'Exposition', 'trophy', 'commun', 'Équiper 3 exploits sur ta bannière'],
    ['realisateur', 'Réalisateur', 'camera', 'rare', 'Envoyer 10 vidéos'],
    ['tirelire', 'Tirelire', 'coin', 'rare', 'Avoir 500 jetons en même temps'],
    ['shopping', 'Accro du shopping', 'heart', 'rare', 'Acheter 10 bannières'],
    ['luxe', 'Goût du luxe', 'gem', 'epique', 'Acheter une bannière légendaire'],
    ['collectionneur', 'Collectionneur', 'star', 'epique', 'Débloquer 25 exploits'],
    ['mecene', 'Mécène', 'gem', 'legendaire', 'Posséder toutes les bannières de la boutique'],
  ]),
  ...S('Fidélité', [
    ['semaine', 'Semaine parfaite', 'check', 'commun', 'Passer sur le site 7 jours de suite'],
    ['quinzaine', 'Quinzaine parfaite', 'calendar', 'rare', 'Passer sur le site 14 jours de suite'],
    ['mois', 'Mois parfait', 'calendar', 'epique', 'Passer sur le site 30 jours de suite'],
    ['bimestre', 'Deux mois parfaits', 'star', 'legendaire', 'Passer sur le site 60 jours de suite'],
    ['annee', 'Année parfaite', 'crown', 'mythique', 'Passer sur le site au moins une fois par semaine, 52 semaines de suite'],
  ]),
  ...S('Circuits', [
    ['main-verte', 'Main verte', 'leaf', 'commun', 'Rang Bronze sur Prairie Meuh Meuh, Chemin du chêne et Gouffre Pissenlit'],
    ['archeologue', 'Archéologue', 'key', 'commun', 'Rang Bronze sur Bloc ? antique et Jungle Dino Dino'],
    ['mecano', 'Mécano', 'bolt', 'commun', 'Rang Bronze sur Usine Toad, Spatioport DK et Mont Tchou Tchou'],
    ['citadin', 'Citadin', 'map', 'commun', 'Rang Bronze sur Trophéopolis et les 2 Cité Fleur-de-sel'],
    ['tribune', 'Tribune', 'podium', 'commun', 'Rang Bronze sur les 2 Stade Wario et Stade Peach'],
    ['plongeur', 'Plongeur', 'wave', 'commun', 'Rang Bronze sur Chutes Cheep Cheep et Galion de Wario'],
    ['bazar', 'Marchand de tapis', 'coin', 'commun', 'Rang Bronze sur les 2 Souk Maskass'],
    ['pique-nique', 'Pique-nique', 'cake', 'commun', 'Rang Bronze sur Circuit Mario, Prairie Meuh Meuh et Plage Peach'],
    // Argent et Or (Nicolas, 2026-12-06) : des objectifs pour les joueurs du milieu.
    ['astronaute', 'Astronaute', 'rocket', 'commun', 'Rang Argent sur Spatioport DK et Pic de l’observatoire'],
    ['frissons', 'Frissons', 'ghost', 'commun', 'Rang Argent sur Cinéma Boo, Fournaise osseuse et SNES Vallée fantôme 1'],
    ['safari', 'Safari', 'leaf', 'commun', 'Rang Argent sur Savane sauvage et Jungle Dino Dino'],
    ['gourmand', 'Gourmand', 'cake', 'commun', 'Rang Argent sur Cité Sorbet et Montagne Choco'],
    ['speleologue', 'Spéléologue', 'key', 'commun', 'Rang Argent sur Gouffre Pissenlit et Bloc ? antique'],
    ['cheminot', 'Cheminot', 'map', 'commun', 'Rang Argent sur Mont Tchou Tchou et Trophéopolis'],
    ['surfeur', 'Surfeur', 'wave', 'commun', 'Rang Argent sur Plage Koopa et Plage Peach'],
    ['cartouche', 'Souffle dans la cartouche', 'pad', 'commun', 'Rang Argent sur SNES Circuit Mario 1, SNES Lac Vanille 1 et SNES Plage Koopa 1'],
    ['altitude', 'Mal de l’altitude', 'snow', 'rare', 'Rang Or sur Alpes DK, Pic de l’observatoire et Mont Tchou Tchou'],
    ['aventurier', 'Aventurier', 'map', 'rare', 'Rang Or sur Jungle Dino Dino, Bloc ? antique et Savane sauvage'],
    ['marin', 'Marin d’eau douce', 'wave', 'rare', 'Rang Or sur Chutes Cheep Cheep, Plage Koopa 2 et Galion de Wario'],
    ['visite-royale', 'Visite royale', 'crown', 'rare', 'Rang Or sur Stade Peach, Château de Bowser et Circuit Mario'],
    ['bitume', 'Roi du bitume', 'podium', 'rare', 'Rang Or sur Trophéopolis, Cité Fleur-de-sel et Souk Maskass'],
    ['dent-sucree', 'Dent sucrée', 'cake', 'rare', 'Rang Or sur Cité Sorbet, Montagne Choco et SNES Île Choco 1'],
    ['precision', 'Mécanique de précision', 'bolt', 'rare', 'Rang Or sur Usine Toad, Spatioport DK et Stade Wario'],
    ['insolation', 'Insolation', 'sun', 'rare', 'Rang Émeraude sur les 2 Désert du Soleil et Savane sauvage'],
    ['givre', 'Givré', 'snow', 'rare', 'Rang Émeraude sur les 2 Alpes DK, SNES Lac Vanille 1 et Cité Sorbet'],
    ['pyromane', 'Pyromane', 'flame', 'rare', 'Rang Émeraude sur Château de Bowser et Fournaise osseuse'],
    ['pirate', 'Pirate des airs', 'rocket', 'rare', 'Rang Émeraude sur les 2 Bateau volant'],
    ['chocolatier', 'Chocolatier', 'cake', 'rare', 'Rang Émeraude sur Montagne Choco et les 2 SNES Île Choco'],
    ['plombier', 'Plombier rétro', 'pad', 'rare', 'Rang Émeraude sur les 3 SNES Circuit Mario'],
    ['bananes', 'Bananes à volonté', 'banana', 'rare', 'Rang Émeraude sur Spatioport DK et les 2 Alpes DK'],
    ['princesse', 'Princesse', 'flower', 'rare', 'Rang Émeraude sur Stade Peach et Plage Peach'],
    ['fantome', 'Fantôme', 'ghost', 'epique', 'Rang Saphir sur les 3 SNES Vallée fantôme'],
    ['plagiste', 'Plagiste', 'wave', 'epique', 'Rang Saphir sur les 4 plages (les 2 Plage Koopa, Plage Peach, SNES Plage Koopa 1)'],
    ['grain-de-sel', 'Grain de sel', 'shell', 'epique', 'Rang Saphir sur les 2 Cité Fleur-de-sel'],
    ['freres', 'Frères Mario', 'mushroom', 'epique', 'Rang Saphir sur les 2 Circuit Mario Bros.'],
    ['wario', 'Wario ou rien', 'coin', 'epique', 'Rang Saphir sur les 2 Stade Wario et Galion de Wario'],
    ['nuages', 'Tête dans les nuages', 'star', 'epique', 'Rang Saphir sur Route Arc-en-ciel, Pic de l’observatoire et Cité Sorbet'],
    ['boss-final', 'Boss final', 'flame', 'epique', 'Rang Saphir sur Château de Bowser et Route Arc-en-ciel'],
    ['deuxieme-service', 'Deuxième service', 'swap', 'epique', 'Rang Saphir sur les 8 versions « 2 »'],
    ['arc', 'Au bout de l’arc-en-ciel', 'star', 'epique', 'Rang Rubis sur Route Arc-en-ciel'],
    ['spectre', 'Spectre', 'ghost', 'legendaire', 'Rang Rubis sur les 3 SNES Vallée fantôme'],
    ['roi-plage', 'Roi de la plage', 'wave', 'legendaire', 'Rang Rubis sur les 4 plages'],
    ['double-diamant', 'Double rubis', 'gem', 'epique', 'Rang Rubis sur un circuit et sa version « 2 »'],
    ['legende-retro', 'Légende rétro', 'pad', 'legendaire', 'Rang Rubis sur les 10 circuits SNES'],
    ['moustache', 'Moustache rouge', 'mushroom', 'legendaire', 'Rang Rubis sur Circuit Mario, les 2 Circuit Mario Bros. et les 3 SNES Circuit Mario'],
    // Diamant sur des circuits précis (Nicolas, 2026-12-06) : des duos, chaque Diamant étant déjà un exploit.
    ['diamant-eternel', 'Diamant éternel', 'gem', 'legendaire', 'Rang Diamant sur un circuit et sa version « 2 »'],
    ['diamant-retro', 'Diamant rétro', 'pad', 'legendaire', 'Rang Diamant sur 3 circuits SNES'],
    ['hantise', 'Hantise', 'ghost', 'legendaire', 'Rang Diamant sur 2 SNES Vallée fantôme'],
    ['arc-cristal', 'Arc-en-ciel de cristal', 'star', 'legendaire', 'Rang Diamant sur Route Arc-en-ciel'],
    ['forteresse-cristal', 'Forteresse de cristal', 'flame', 'legendaire', 'Rang Diamant sur Château de Bowser et Fournaise osseuse'],
    ['glace-eternelle', 'Glace éternelle', 'snow', 'legendaire', 'Rang Diamant sur les 2 Alpes DK'],
    ['mirage', 'Mirage', 'sun', 'legendaire', 'Rang Diamant sur les 2 Désert du Soleil'],
    ['heritage', 'Héritage', 'mushroom', 'legendaire', 'Rang Diamant sur Circuit Mario et un des 3 SNES Circuit Mario'],
  ]),
  ...S('Secrets', [
    ['chez-nyko', 'Chez Nyko', 'heart', 'commun', 'Visiter le profil de Nyko, le créateur du site'],
    ['clic', 'Clic clic clic', 'question', 'commun', 'Cliquer 10 fois de suite sur le logo MK Records'],
    ['egare', 'URLbug', 'map', 'commun', 'Aller à l’adresse secrète /urlbug'],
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
    ['millieme', 'Au dixième', 'clock', 'epique', 'Battre ton propre temps de moins d’un dixième'],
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
// Marches des rangs : 0 = Cuivre … 7 = Diamant.
const TIER: Record<MedalId, number> = { cuivre: 0, bronze: 1, argent: 2, or: 3, emeraude: 4, saphir: 5, rubis: 6, diamant: 7 }
const BRONZE = 1, ARGENT = 2, OR = 3, EMERAUDE = 4, SAPHIR = 5, RUBIS = 6, DIAMANT = 7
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
  ['main-verte', BRONZE, ['moo-moo-meadows', 'acorn-heights', 'dandelion-depths']],
  ['archeologue', BRONZE, ['great-block-ruins', 'dino-dino-jungle']],
  ['mecano', BRONZE, ['toads-factory', 'dk-spaceport', 'whistlestop-summit']],
  ['citadin', BRONZE, ['crown-city', 'salty-salty-speedway', 'salty-salty-speedway-2']],
  ['tribune', BRONZE, ['wario-stadium', 'wario-stadium-2', 'peach-stadium']],
  ['plongeur', BRONZE, ['cheep-cheep-falls', 'wario-shipyard']],
  ['bazar', BRONZE, ['shy-guy-bazaar', 'shy-guy-bazaar-2']],
  ['pique-nique', BRONZE, ['mario-circuit', 'moo-moo-meadows', 'peach-beach']],
  ['astronaute', ARGENT, ['dk-spaceport', 'starview-peak']],
  ['frissons', ARGENT, ['boo-cinema', 'dry-bones-burnout', 'snes-ghost-valley-1']],
  ['safari', ARGENT, ['faraway-oasis', 'dino-dino-jungle']],
  ['gourmand', ARGENT, ['sky-high-sundae', 'choco-mountain']],
  ['speleologue', ARGENT, ['dandelion-depths', 'great-block-ruins']],
  ['cheminot', ARGENT, ['whistlestop-summit', 'crown-city']],
  ['surfeur', ARGENT, ['koopa-troopa-beach', 'peach-beach']],
  ['cartouche', ARGENT, ['snes-mario-circuit-1', 'snes-vanilla-lake-1', 'snes-koopa-beach-1']],
  ['altitude', OR, ['dk-pass', 'starview-peak', 'whistlestop-summit']],
  ['aventurier', OR, ['dino-dino-jungle', 'great-block-ruins', 'faraway-oasis']],
  ['marin', OR, ['cheep-cheep-falls', 'koopa-troopa-beach-2', 'wario-shipyard']],
  ['visite-royale', OR, ['peach-stadium', 'bowsers-castle', 'mario-circuit']],
  ['bitume', OR, ['crown-city', 'salty-salty-speedway', 'shy-guy-bazaar']],
  ['dent-sucree', OR, ['sky-high-sundae', 'choco-mountain', 'snes-choco-island-1']],
  ['precision', OR, ['toads-factory', 'dk-spaceport', 'wario-stadium']],
  ['insolation', EMERAUDE, ['desert-hills', 'desert-hills-2', 'faraway-oasis']],
  ['givre', EMERAUDE, ['dk-pass', 'dk-pass-2', 'snes-vanilla-lake-1', 'sky-high-sundae']],
  ['pyromane', EMERAUDE, ['bowsers-castle', 'dry-bones-burnout']],
  ['pirate', EMERAUDE, ['airship-fortress', 'airship-fortress-2']],
  ['chocolatier', EMERAUDE, ['choco-mountain', 'snes-choco-island-1', 'snes-choco-island-2']],
  ['plombier', EMERAUDE, ['snes-mario-circuit-1', 'snes-mario-circuit-2', 'snes-mario-circuit-3']],
  ['bananes', EMERAUDE, ['dk-spaceport', 'dk-pass', 'dk-pass-2']],
  ['princesse', EMERAUDE, ['peach-stadium', 'peach-beach']],
  ['fantome', SAPHIR, GHOSTS],
  ['plagiste', SAPHIR, BEACHES],
  ['grain-de-sel', SAPHIR, ['salty-salty-speedway', 'salty-salty-speedway-2']],
  ['freres', SAPHIR, ['mario-bros-circuit', 'mario-bros-circuit-2']],
  ['wario', SAPHIR, ['wario-stadium', 'wario-stadium-2', 'wario-shipyard']],
  ['nuages', SAPHIR, ['rainbow-road', 'starview-peak', 'sky-high-sundae']],
  ['boss-final', SAPHIR, ['bowsers-castle', 'rainbow-road']],
  ['deuxieme-service', SAPHIR, TWOS],
  ['retro-champion', SAPHIR, SNES],
  ['arc', RUBIS, ['rainbow-road']],
  ['spectre', RUBIS, GHOSTS],
  ['roi-plage', RUBIS, BEACHES],
  ['legende-retro', RUBIS, SNES],
  ['moustache', RUBIS, ['mario-circuit', 'mario-bros-circuit', 'mario-bros-circuit-2', 'snes-mario-circuit-1', 'snes-mario-circuit-2', 'snes-mario-circuit-3']],
  ['arc-cristal', DIAMANT, ['rainbow-road']],
  ['forteresse-cristal', DIAMANT, ['bowsers-castle', 'dry-bones-burnout']],
  ['glace-eternelle', DIAMANT, ['dk-pass', 'dk-pass-2']],
  ['mirage', DIAMANT, ['desert-hills', 'desert-hills-2']],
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

  // Historique : améliorations et rangs gagnés
  const best = new Map<string, number>()
  const improvements = new Map<string, number>()
  let tinyImprovements = 0
  let bigJump = false
  const medalGains: { courseId: string; tier: number; at: string }[] = []
  for (const t of times) {
    const prev = best.get(t.courseId)
    if (prev !== undefined && t.timeMs < prev) {
      improvements.set(t.courseId, (improvements.get(t.courseId) ?? 0) + 1)
      if (prev - t.timeMs < 50) tinyImprovements++
      if (prev - t.timeMs < 100) ok.add('millieme') // « Au dixième » (Nicolas, 2026-12-05)
    }
    if (prev === undefined || t.timeMs < prev) {
      const before = prev === undefined ? -1 : TIER[medalFor(t.courseId, prev).id]
      const after = TIER[medalFor(t.courseId, t.timeMs).id]
      if (before >= 0 && after - before >= 2) bigJump = true
      if (after > before && after >= BRONZE) medalGains.push({ courseId: t.courseId, tier: after, at: t.createdAt })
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
  add('Couteau suisse', countAt(BRONZE) >= COURSES.length)
  add('Roi du drift', countAt(EMERAUDE) >= 24)
  add('Rétro-gamer', all(SNES, EMERAUDE))
  const weeks = [...new Set(times.map((t) => weekNo(t.createdAt)))].sort((a, b) => a - b)
  let run = 0, bestRun = 0
  weeks.forEach((w, i) => { run = i > 0 && w === weeks[i - 1] + 1 ? run + 1 : 1; bestRun = Math.max(bestRun, run) })
  add('Le Régulier', bestRun >= 8)
  add('Le Métronome', countAt(SAPHIR) >= 24)
  add('Virtuose', countAt(SAPHIR) >= COURSES.length)
  add('Diamant brut', maxTier >= DIAMANT)
  add('Increvable', p.visitDays >= 100)
  for (const [id, ids] of MASTER_CUPS) if (all(ids, RUBIS)) titles.add(id)
  MASTER_CUPS.forEach(([, ids], i) => { if (all(ids, OR)) titles.add(CUP_TITLES[i].id) })
  add('Outsider', entries.some((e) => e.rank <= 10 && TIER[medalFor(e.courseId, e.timeMs).id] >= BRONZE))
  // Titres de circuit : achetés en boutique après un temps sur le circuit (Nicolas, 2026-12-04)
  for (const id of p.titles ?? []) if (COURSE_BY_ID[id]) titles.add('c:' + id)

  // Titres de classement (temporaires)
  const pos = (k: RankingKind) => ctx.rankings?.[k].find((r) => r.playerId === ctx.playerId)?.position
  const records = entries.filter(isRecord)
  add('Empereur', pos('temps') === 1)
  add('Seigneur', pos('records') === 1)
  add('Monarque', pos('medailles') === 1)
  add('G.O.A.T', pos('temps') === 1 && pos('records') === 1 && pos('medailles') === 1)
  add('Némésis', pos('temps') === 2)
  add('Champion', records.length >= 1)
  add('Divin', records.length >= 5)
  add('Intouchable', records.some((e) => now - Date.parse(e.createdAt) > 100 * 86400000))

  // Succès : exploits
  const yes = (id: string, cond: boolean) => cond && ok.add(id)
  yes('premier-pas', times.length >= 1)
  yes('premier-bronze', maxTier >= BRONZE)
  yes('premier-argent', maxTier >= ARGENT)
  yes('premier-or', maxTier >= OR)
  yes('premiere-emeraude', maxTier >= EMERAUDE)
  yes('premier-saphir', maxTier >= SAPHIR)
  yes('premier-rubis', maxTier >= RUBIS)
  yes('diamant-brut', maxTier >= DIAMANT)
  const videos = times.filter((t) => t.video).length
  yes('preuve', videos >= 1)
  yes('realisateur', videos >= 10)
  yes('premier-achat', p.purchases.length >= 1)
  yes('shopping', p.purchases.length >= 10)
  yes('luxe', p.purchases.some((b) => BANNER_BY_ID[b.bannerId]?.rar === 'legendaire'))
  const owned = new Set(p.purchases.map((b) => b.bannerId))
  yes('mecene', BANNERS.every((b) => b.id === DEFAULT_BANNER || owned.has(b.id)))
  yes('tirelire', p.maxCoins >= 500)
  // Plus d'exploits au nombre de temps postés (Nicolas, 2026-12-06) : place au classement et progrès à la place.
  const podiums = new Set(entries.filter((e) => e.rank <= 3).map((e) => e.courseId)).size
  yes('podium', podiums >= 1)
  yes('podium-10', podiums >= 10)
  yes('polyvalent', CUPS.every((c) => c.courses.some((id) => tierOf(id) >= OR)))
  yes('saut-geant', bigJump)
  const perDay = new Map<string, Set<string>>()
  for (const g of medalGains) {
    const d = parisDay(g.at)
    if (!perDay.has(d)) perDay.set(d, new Set())
    perDay.get(d)!.add(g.courseId)
  }
  yes('triple', [...perDay.values()].some((s) => s.size >= 3))
  const golds = medalGains.filter((g) => g.tier >= SAPHIR).map((g) => ({ c: g.courseId, at: Date.parse(g.at) }))
  yes('inarretable', golds.some((g) => new Set(golds.filter((h) => h.at >= g.at && h.at - g.at <= 86400000).map((h) => h.c)).size >= 5))
  yes('tour-complet', played >= COURSES.length)
  yes('coupe-doree', CUPS.some((c) => all(c.courses, SAPHIR)))
  yes('joaillier', CUPS.some((c) => all(c.courses, RUBIS)))
  yes('coupe-cristal', CUPS.some((c) => all(c.courses, DIAMANT)))
  yes('grand-chelem', countAt(SAPHIR) >= COURSES.length)
  for (const [id, tier] of Object.entries(TIER))
    for (const n of [3, 5, 10, 25, 48]) if (SUCCESS_BY_ID[`${id}-${n}`]) yes(`${id}-${n}`, countAt(tier) >= Math.min(n, COURSES.length))
  yes('perfection', countAt(DIAMANT) >= COURSES.length)
  yes('regne-absolu', records.length >= COURSES.length)

  // Fidélité
  yes('semaine', p.bestStreak >= 7)
  yes('quinzaine', p.bestStreak >= 14)
  yes('mois', p.bestStreak >= 30)
  yes('bimestre', p.bestStreak >= 60)
  yes('annee', p.bestWeekStreak >= 52)

  // Circuits
  for (const [id, tier, ids] of GROUP_SUCCESS) yes(id, all(ids, tier))
  yes('double-diamant', TWOS.some((id) => all([id, id.replace(/-2$/, '')], RUBIS)))
  yes('diamant-eternel', TWOS.some((id) => all([id, id.replace(/-2$/, '')], DIAMANT)))
  yes('diamant-retro', SNES.filter((id) => tierOf(id) >= DIAMANT).length >= 3)
  yes('hantise', GHOSTS.filter((id) => tierOf(id) >= DIAMANT).length >= 2)
  yes('heritage', tierOf('mario-circuit') >= DIAMANT && ['snes-mario-circuit-1', 'snes-mario-circuit-2', 'snes-mario-circuit-3'].some((id) => tierOf(id) >= DIAMANT))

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

/** Rangs d'un circuit, pour les petits rappels. */
export const MEDAL_NAMES = MEDALS.map((m) => m.name)
export const courseName = (id: string) => COURSE_BY_ID[id]?.name ?? id

/** Succès qu'un seul joueur peut avoir à la fois : ils comptent seulement dans le bonus au-delà de 100 % (Nicolas, 2026-12-04). */
// Les exploits Diamant (≈ top 10 mondial) aussi, pour que le 100 % reste possible (Nicolas, 2026-12-06).
export const BONUS_ONLY = new Set([
  'regne-absolu', 'diamant-brut', 'diamant-3', 'diamant-5', 'diamant-10', 'diamant-25', 'perfection', 'coupe-cristal',
  'diamant-eternel', 'diamant-retro', 'hantise', 'arc-cristal', 'forteresse-cristal', 'glace-eternelle', 'mirage', 'heritage',
])

/** Jetons gagnées une seule fois par succès débloqué (Nicolas, 2026-12-04) : peu pour les communs et rares, beaucoup en haut. */
export const SUCCESS_COINS: Record<Rarity, number> = { commun: 10, rare: 30, epique: 75, legendaire: 250, mythique: 1000, celeste: 2500 }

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
