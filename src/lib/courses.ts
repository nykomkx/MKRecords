// Circuits de Mario Kart World jouables en contre-la-montre (150cc).
// 30 circuits au lancement + 10 circuits rétro SNES (mise à jour 1.8.0, 9 septembre 2026)
// + 8 circuits "2" (mise à jour 1.9.0, 24 novembre 2026) = 48.
// Pour ajouter un circuit : l'ajouter ici ET dans supabase/migrations (table courses).

export interface Course {
  id: string
  name: string
  /** Petit dessin de la vignette (aucune image du jeu). */
  emoji: string
  cup: string
}

export interface Cup {
  name: string
  emoji: string
  courses: string[] // ids, dans l'ordre de la coupe
}

export const CUPS: Cup[] = [
  { name: 'Coupe Champignon', emoji: '🍄', courses: ['mario-bros-circuit', 'crown-city', 'whistlestop-summit', 'dk-spaceport'] },
  { name: 'Coupe Fleur', emoji: '🌸', courses: ['desert-hills', 'shy-guy-bazaar', 'wario-stadium', 'airship-fortress'] },
  { name: 'Coupe Étoile', emoji: '⭐', courses: ['dk-pass', 'starview-peak', 'sky-high-sundae', 'wario-shipyard'] },
  { name: 'Coupe Carapace', emoji: '🐢', courses: ['koopa-troopa-beach', 'faraway-oasis', 'crown-city', 'peach-stadium'] },
  { name: 'Coupe Banane', emoji: '🍌', courses: ['peach-beach', 'salty-salty-speedway', 'dino-dino-jungle', 'great-block-ruins'] },
  { name: 'Coupe Feuille', emoji: '🍃', courses: ['cheep-cheep-falls', 'dandelion-depths', 'boo-cinema', 'dry-bones-burnout'] },
  { name: 'Coupe Éclair', emoji: '⚡', courses: ['moo-moo-meadows', 'choco-mountain', 'toads-factory', 'bowsers-castle'] },
  { name: 'Coupe Spéciale', emoji: '👑', courses: ['acorn-heights', 'mario-circuit', 'peach-stadium', 'rainbow-road'] },
]

// Groupes d'affichage des circuits ajoutés par mise à jour (pas comptés pour « Roi de la coupe »).
export const SNES_GROUP = 'Rétro SNES'
export const NEW_GROUP = 'Versions « 2 »'

export const COURSES: Course[] = [
  { id: 'mario-bros-circuit', name: 'Circuit Mario Bros.', emoji: '🍄', cup: 'Coupe Champignon' },
  { id: 'crown-city', name: 'Trophéopolis', emoji: '🏙️', cup: 'Coupe Champignon' },
  { id: 'whistlestop-summit', name: 'Mont Tchou Tchou', emoji: '🚂', cup: 'Coupe Champignon' },
  { id: 'dk-spaceport', name: 'Spatioport DK', emoji: '🚀', cup: 'Coupe Champignon' },
  { id: 'desert-hills', name: 'Désert du Soleil', emoji: '🏜️', cup: 'Coupe Fleur' },
  { id: 'shy-guy-bazaar', name: 'Souk Maskass', emoji: '🎪', cup: 'Coupe Fleur' },
  { id: 'wario-stadium', name: 'Stade Wario', emoji: '🏟️', cup: 'Coupe Fleur' },
  { id: 'airship-fortress', name: 'Bateau volant', emoji: '⛵', cup: 'Coupe Fleur' },
  { id: 'dk-pass', name: 'Alpes DK', emoji: '🏔️', cup: 'Coupe Étoile' },
  { id: 'starview-peak', name: 'Pic de l’observatoire', emoji: '🔭', cup: 'Coupe Étoile' },
  { id: 'sky-high-sundae', name: 'Cité Sorbet', emoji: '🍨', cup: 'Coupe Étoile' },
  { id: 'wario-shipyard', name: 'Galion de Wario', emoji: '🏴‍☠️', cup: 'Coupe Étoile' },
  { id: 'koopa-troopa-beach', name: 'Plage Koopa', emoji: '🏖️', cup: 'Coupe Carapace' },
  { id: 'faraway-oasis', name: 'Savane sauvage', emoji: '🦁', cup: 'Coupe Carapace' },
  { id: 'peach-stadium', name: 'Stade Peach', emoji: '🏰', cup: 'Coupe Carapace' },
  { id: 'peach-beach', name: 'Plage Peach', emoji: '🌴', cup: 'Coupe Banane' },
  { id: 'salty-salty-speedway', name: 'Cité Fleur-de-sel', emoji: '🧂', cup: 'Coupe Banane' },
  { id: 'dino-dino-jungle', name: 'Jungle Dino Dino', emoji: '🦖', cup: 'Coupe Banane' },
  { id: 'great-block-ruins', name: 'Bloc ? antique', emoji: '❓', cup: 'Coupe Banane' },
  { id: 'cheep-cheep-falls', name: 'Chutes Cheep Cheep', emoji: '🐟', cup: 'Coupe Feuille' },
  { id: 'dandelion-depths', name: 'Gouffre Pissenlit', emoji: '🌼', cup: 'Coupe Feuille' },
  { id: 'boo-cinema', name: 'Cinéma Boo', emoji: '🎬', cup: 'Coupe Feuille' },
  { id: 'dry-bones-burnout', name: 'Fournaise osseuse', emoji: '🔥', cup: 'Coupe Feuille' },
  { id: 'moo-moo-meadows', name: 'Prairie Meuh Meuh', emoji: '🐄', cup: 'Coupe Éclair' },
  { id: 'choco-mountain', name: 'Montagne Choco', emoji: '🍫', cup: 'Coupe Éclair' },
  { id: 'toads-factory', name: 'Usine Toad', emoji: '🏭', cup: 'Coupe Éclair' },
  { id: 'bowsers-castle', name: 'Château de Bowser', emoji: '🌋', cup: 'Coupe Éclair' },
  { id: 'acorn-heights', name: 'Chemin du chêne', emoji: '🌳', cup: 'Coupe Spéciale' },
  { id: 'mario-circuit', name: 'Circuit Mario', emoji: '🏁', cup: 'Coupe Spéciale' },
  { id: 'rainbow-road', name: 'Route Arc-en-ciel', emoji: '🌈', cup: 'Coupe Spéciale' },
  { id: 'snes-mario-circuit-1', name: 'SNES Circuit Mario 1', emoji: '🏁', cup: SNES_GROUP },
  { id: 'snes-mario-circuit-2', name: 'SNES Circuit Mario 2', emoji: '🏁', cup: SNES_GROUP },
  { id: 'snes-mario-circuit-3', name: 'SNES Circuit Mario 3', emoji: '🏁', cup: SNES_GROUP },
  { id: 'snes-ghost-valley-1', name: 'SNES Vallée fantôme 1', emoji: '👻', cup: SNES_GROUP },
  { id: 'snes-ghost-valley-2', name: 'SNES Vallée fantôme 2', emoji: '👻', cup: SNES_GROUP },
  { id: 'snes-ghost-valley-3', name: 'SNES Vallée fantôme 3', emoji: '👻', cup: SNES_GROUP },
  { id: 'snes-choco-island-1', name: 'SNES Île Choco 1', emoji: '🍫', cup: SNES_GROUP },
  { id: 'snes-choco-island-2', name: 'SNES Île Choco 2', emoji: '🍫', cup: SNES_GROUP },
  { id: 'snes-vanilla-lake-1', name: 'SNES Lac Vanille 1', emoji: '🧊', cup: SNES_GROUP },
  { id: 'snes-koopa-beach-1', name: 'SNES Plage Koopa 1', emoji: '🏖️', cup: SNES_GROUP },
  { id: 'mario-bros-circuit-2', name: 'Circuit Mario Bros. 2', emoji: '🍄', cup: NEW_GROUP },
  { id: 'desert-hills-2', name: 'Désert du Soleil 2', emoji: '🏜️', cup: NEW_GROUP },
  { id: 'shy-guy-bazaar-2', name: 'Souk Maskass 2', emoji: '🎪', cup: NEW_GROUP },
  { id: 'wario-stadium-2', name: 'Stade Wario 2', emoji: '🏟️', cup: NEW_GROUP },
  { id: 'airship-fortress-2', name: 'Bateau volant 2', emoji: '⛵', cup: NEW_GROUP },
  { id: 'dk-pass-2', name: 'Alpes DK 2', emoji: '🏔️', cup: NEW_GROUP },
  { id: 'koopa-troopa-beach-2', name: 'Plage Koopa 2', emoji: '🏖️', cup: NEW_GROUP },
  { id: 'salty-salty-speedway-2', name: 'Cité Fleur-de-sel 2', emoji: '🧂', cup: NEW_GROUP },
]

export const COURSE_BY_ID: Record<string, Course> = Object.fromEntries(COURSES.map((c) => [c.id, c]))

/** Groupes pour l'affichage : chaque circuit n'apparaît qu'une fois. */
export function courseGroups(): { name: string; emoji: string; courses: Course[] }[] {
  const emojiOf = Object.fromEntries(CUPS.map((c) => [c.name, c.emoji]))
  const names = [...CUPS.map((c) => c.name), SNES_GROUP, NEW_GROUP]
  return names.map((name) => ({
    name,
    emoji: emojiOf[name] ?? (name === SNES_GROUP ? '🕹️' : '✨'),
    courses: COURSES.filter((c) => c.cup === name),
  }))
}

/** Couleurs des coupes (vignettes et boutons de « Poster un temps »). */
export const GROUP_COLORS: Record<string, [string, string]> = {
  'Coupe Champignon': ['#ff3b3b', '#ff8a3d'],
  'Coupe Fleur': ['#ff7a1a', '#ffc41f'],
  'Coupe Étoile': ['#2457ff', '#00b8ff'],
  'Coupe Carapace': ['#10b981', '#7be495'],
  'Coupe Banane': ['#e0a800', '#ffe14d'],
  'Coupe Feuille': ['#16a34a', '#a3e635'],
  'Coupe Éclair': ['#8b5cf6', '#d946ef'],
  'Coupe Spéciale': ['#ff2e7e', '#ff9ad5'],
  [SNES_GROUP]: ['#4f5bd5', '#8f9cff'],
  [NEW_GROUP]: ['#0891b2', '#22d3ee'],
}

/** Groupes pour choisir un circuit : les vraies coupes du jeu (un circuit peut être dans deux coupes), puis SNES et « 2 ». */
export function pickerGroups(): { name: string; short: string; emoji: string; colors: [string, string]; courses: Course[] }[] {
  const groups = courseGroups()
  return [
    ...CUPS.map((c) => ({ name: c.name, emoji: c.emoji, courses: c.courses.map((id) => COURSE_BY_ID[id]) })),
    ...groups.filter((g) => g.name === SNES_GROUP || g.name === NEW_GROUP),
  ].map((g) => ({ ...g, short: g.name.replace(/^Coupe /, ''), colors: GROUP_COLORS[g.name] }))
}

/** Petite couleur stable par circuit, pour les vignettes (pas d'images Nintendo). */
export function courseHue(id: string): number {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 360
  return h
}

// Titre temporaire porté par le détenteur du record de France de chaque circuit (choisis par Nicolas le 2026-12-03).
// Quand le record tombe, le titre passe au nouveau n°1 et l'ancien garde un souvenir sur son profil.
export const RECORD_TITLES: Record<string, string> = {
  'mario-bros-circuit': 'Le Plombier',
  'crown-city': 'Le Maire',
  'whistlestop-summit': 'Le Chef de gare',
  'dk-spaceport': "L'Astronaute",
  'desert-hills': 'Le Roi des dunes',
  'shy-guy-bazaar': 'Le Marchand de tapis',
  'wario-stadium': 'Fanboy de Valer',
  'airship-fortress': 'Le Capitaine',
  'dk-pass': 'Le Moniteur de ski',
  'starview-peak': 'La Tête dans les étoiles',
  'sky-high-sundae': 'Le Maître glacier',
  'wario-shipyard': 'La Piraterie',
  'koopa-troopa-beach': 'La Crème solaire indice 50',
  'faraway-oasis': 'Le Mirage',
  'peach-stadium': 'Le Chouchou de la princesse',
  'peach-beach': "Adorateur d'intermissions",
  'salty-salty-speedway': 'Le Grain de sel',
  'dino-dino-jungle': 'Le Rider de Dino',
  'great-block-ruins': "L'Archéologue",
  'cheep-cheep-falls': 'Tarzan Enthusiast',
  'dandelion-depths': 'Le Roi du gouffre',
  'boo-cinema': 'Absolute Boo Cinéma',
  'dry-bones-burnout': 'El Piment Picante',
  'moo-moo-meadows': 'La Vache qui rit',
  'choco-mountain': 'Chocopops',
  'toads-factory': "L'Employé du mois",
  'bowsers-castle': 'Adorateur de NISC',
  'acorn-heights': 'Le Casse-noisette',
  'mario-circuit': 'Né en 1992',
  'rainbow-road': 'Parti en hiver, arrivé au printemps',
  'snes-mario-circuit-1': 'Adorateur de Parc Baby',
  'snes-mario-circuit-2': 'Le Nostalgique',
  'snes-mario-circuit-3': 'Adorateur de pixels',
  'snes-ghost-valley-1': 'Le Chasseur de fantômes',
  'snes-ghost-valley-2': 'Le Casseur de planches',
  'snes-ghost-valley-3': 'Le Roi des Edgetricks',
  'snes-choco-island-1': 'Le Gourmand',
  'snes-choco-island-2': 'Le Fondant',
  'snes-vanilla-lake-1': 'Le Seigneur des glaces',
  'snes-koopa-beach-1': 'Le Dompteur de geysers',
  'mario-bros-circuit-2': 'Le Plombier en chef',
  'desert-hills-2': 'Le Sable dans les chaussures',
  'shy-guy-bazaar-2': 'Le Prince du palais',
  'wario-stadium-2': 'No Valer, no fun',
  'airship-fortress-2': "Le Mal de l'air",
  'dk-pass-2': 'Out Of Bounds Warrior',
  'koopa-troopa-beach-2': 'Le Coup de soleil',
  'salty-salty-speedway-2': "Le Marin d'eau douce",
}
