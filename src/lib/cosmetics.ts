import type { Rarity } from './banners'
// Couleurs de pseudo et cadres de photo (Nicolas, 2026-12-06) : achetés en boutique, équipés sur le profil.
// Prix = la moitié des bannières (plus petits éléments) ; mêmes conditions de circuits que les bannières.

export type CosKind = 'pseudo' | 'cadre'

export interface CosDef {
  id: string
  kind: CosKind
  name: string
  rar: Rarity
}

const P: [string, string, Rarity][] = [
  ['ps-rouge', 'Rouge course', 'commun'],
  ['ps-bleu', 'Bleu turbo', 'commun'],
  ['ps-vert', 'Vert fluo', 'commun'],
  ['ps-violet', 'Violet', 'commun'],
  ['ps-orange', 'Orange', 'commun'],
  ['ps-sunset', 'Coucher de soleil', 'rare'],
  ['ps-ocean', 'Océan', 'rare'],
  ['ps-acide', 'Acide', 'rare'],
  ['ps-bonbon', 'Bonbon', 'rare'],
  ['ps-turbo', 'Turbo', 'epique'],
  ['ps-aurore', 'Aurore', 'epique'],
  ['ps-neon', 'Néon rose', 'epique'],
  ['ps-or', 'Or liquide', 'legendaire'],
  ['ps-rubis', 'Rubis', 'legendaire'],
  ['ps-arc', 'Arc-en-ciel', 'mythique'],
  ['ps-prisme', 'Prisme', 'mythique'],
  ['ps-gloire', 'Gloire', 'celeste'],
]
const C: [string, string, Rarity][] = [
  ['cd-rouge', 'Rouge', 'commun'],
  ['cd-bleu', 'Bleu', 'commun'],
  ['cd-noir', 'Noir', 'commun'],
  ['cd-sunset', 'Coucher de soleil', 'rare'],
  ['cd-ocean', 'Océan', 'rare'],
  ['cd-double', 'Double anneau', 'rare'],
  ['cd-turbo', 'Turbo', 'epique'],
  ['cd-aurore', 'Aurore', 'epique'],
  ['cd-neon', 'Néon rose', 'epique'],
  ['cd-or', 'Anneau d’or', 'legendaire'],
  ['cd-laurier', 'Lauriers d’or', 'legendaire'],
  ['cd-arc', 'Arc-en-ciel', 'mythique'],
  ['cd-orbite', 'Orbite', 'mythique'],
  ['cd-gloire', 'Gloire', 'celeste'],
]

export const NAME_STYLES: CosDef[] = P.map(([id, name, rar]) => ({ id, kind: 'pseudo', name, rar }))
export const FRAMES: CosDef[] = C.map(([id, name, rar]) => ({ id, kind: 'cadre', name, rar }))
export const COSMETICS: CosDef[] = [...NAME_STYLES, ...FRAMES]
export const COS_BY_ID: Record<string, CosDef> = Object.fromEntries(COSMETICS.map((c) => [c.id, c]))
export const COS_PRICE: Record<Rarity, number> = { commun: 25, rare: 60, epique: 150, legendaire: 300, mythique: 1000, celeste: 1500 }
export const COS_LABEL: Record<CosKind, { one: string; many: string }> = {
  pseudo: { one: 'Couleur de pseudo', many: 'Couleurs de pseudo' },
  cadre: { one: 'Cadre de photo', many: 'Cadres de photo' },
}
