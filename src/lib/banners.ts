import { COURSES } from './courses'
// Bannières de profil : catalogue et boutique, repris de l'atelier validé par Nicolas (2026-12-03).
// La même boutique pour tout le monde : tirage au hasard « à graine », avec retour garanti.

export type Rarity = 'commun' | 'rare' | 'epique' | 'legendaire' | 'mythique' | 'celeste'

export interface BannerDef {
  id: string
  name: string
  /** Motif (classe CSS p-…), parfois suivi d'une variante. */
  pat: string
  /** Couleurs a|b|c (certaines vides). */
  cols: string
  rar: Rarity
  cat: string
}

export const BANNERS: BannerDef[] = (
  [
    ['neige', 'Neige pure', 'halo', '#ffffff|#bcd4ff|#ffc9e6', 'commun', 'Sobres'],
    ['classique', 'Classique', 'halo', '#1238d6|#4f86ff|#00d9ff', 'commun', 'Sobres'],
    ['rayures-noires', 'Bordeaux', 'halo', '#160206|#8a0f2a|#ff3d5a', 'commun', 'Sobres'],
    ['onyx', 'Onyx', 'halo', '#030305|#2a2a3a|#6b6bff', 'commun', 'Sobres'],
    ['arrivee', 'Ligne d’arrivée', 'laser', '#ffffff|#eef2fb|#2457ff', 'commun', 'Lignes'],
    ['ligne-verte', 'Ligne verte', 'laser', '#030806|#0b1a12|#39ff14', 'commun', 'Lignes'],
    ['ligne-violette', 'Ligne violette', 'laser', '#08021a|#1a0838|#b45bff', 'commun', 'Lignes'],
    ['ligne-or', 'Ligne dorée', 'laser', '#0a0703|#1c1408|#ffc41f', 'commun', 'Lignes'],
    ['vitesse', 'Pleine vitesse', 'speed', '#2457ff|#00c2ff|#ffffff', 'epique', 'Vitesse'],
    ['turbo', 'Turbo', 'speed', '#ff3d00|#ffb300|#fff6c2', 'epique', 'Vitesse'],
    ['ultra-turbo', 'Ultra turbo', 'speed', '#5b16d6|#ff2e7e|#ffffff', 'epique', 'Vitesse'],
    ['vitesse-or', 'Turbo doré', 'speed', '#3d2600|#ffbf1f|#fff3b0', 'epique', 'Vitesse'],
    ['carbone', 'Carbone', 'fibre', '||#ff2e2e', 'rare', 'Carbone'],
    ['carbone-blanc', 'Carbone blanc', 'fibre', '||#ffffff', 'rare', 'Carbone'],
    ['carbone-bleu', 'Carbone bleu', 'fibre', '||#2fa8ff', 'rare', 'Carbone'],
    ['carbone-vert', 'Carbone vert', 'fibre', '||#39ff14', 'rare', 'Carbone'],
    ['acide', 'Acide', 'gradient', '#39ff14|#eaff00|#00f0ff', 'rare', 'Dégradés'],
    ['degrade-ocean', 'Océan', 'gradient', '#0077ff|#00d4ff|#7c3aed', 'rare', 'Dégradés'],
    ['degrade-sunset', 'Crépuscule', 'gradient', '#ff2e7e|#ff7a1a|#ffc41f', 'rare', 'Dégradés'],
    ['degrade-aube', 'Aube', 'gradient', '#fbcfe8|#c4b5fd|#93c5fd', 'rare', 'Dégradés'],
    ['aurore-menthe', 'Aurore acide', 'aurora fluo', '#000d06|#39ff14|#00ffd0', 'epique', 'Aurores'],
    ['aurore-glace', 'Aurore glaciale', 'aurora', '#001018|#00f0ff|#ffffff', 'epique', 'Aurores'],
    ['aurore-feu', 'Aurore de feu', 'aurora fluo', '#140003|#ff1744|#ffea00', 'epique', 'Aurores'],
    ['aurore-rose', 'Aurore rose', 'aurora', '#12001f|#ff2bd6|#00d4ff', 'epique', 'Aurores'],
    ['galaxie-verte', 'Galaxie verte', 'stars', '#000d06|#00c96b|#39ff14', 'epique', 'Galaxies'],
    ['galaxie', 'Galaxie', 'stars', '#0a0014|#b000ff|#ff4dff', 'epique', 'Galaxies'],
    ['galaxie-rouge', 'Galaxie rouge', 'stars', '#120002|#ff1a3c|#ff9a3c', 'epique', 'Galaxies'],
    ['galaxie-bleue', 'Galaxie bleue', 'stars', '#000814|#0066ff|#00e5ff', 'epique', 'Galaxies'],
    ['glace', 'Glace', 'luxe', '#0b3a5a|#7cc9f0|#ffffff', 'legendaire', 'Prestige'],
    ['lingot', 'Or liquide', 'luxe', '#4a2c00|#ffbf1f|#fff3b0', 'legendaire', 'Prestige'],
    ['arc', 'Arc-en-ciel', 'rainbow deco', '||', 'legendaire', 'Prestige'],
    ['rubis-royal', 'Rubis', 'luxe', '#3d0008|#e11d2e|#ffd0d5', 'legendaire', 'Prestige'],
    ['supernova', 'Supernova', 'nova', '#05010d||', 'mythique', 'Mythiques'],
    ['supernova-azur', 'Supernova azur', 'nova azur', '#05010d||', 'mythique', 'Mythiques'],
    ['supernova-solaire', 'Supernova solaire', 'nova solaire', '#05010d||', 'mythique', 'Mythiques'],
    // Célestes (Nicolas, 2026-12-06) : au-dessus de Mythique, la famille « Gloire » (on fonce vers la lumière).
    ['gloire-or', 'Gloire d’or', 'gloire or', '#03071a||', 'celeste', 'Célestes'],
    ['gloire-celeste', 'Gloire céleste', 'gloire ciel', '#020719||', 'celeste', 'Célestes'],
    ['gloire-blanche', 'Gloire blanche', 'gloire blanche', '#f5ecda||', 'celeste', 'Célestes'],
    ['printemps', 'Nuit de printemps', 'spring night', '#000307|#041626|', 'rare', 'Saisons'],
    ['ete-nuit', 'Nuit d’été', 'summer', '#010208|#06081f|', 'rare', 'Saisons'],
    ['automne', 'Nuit d’automne', 'autumn night', '#050106|#170610|', 'rare', 'Saisons'],
    ['hiver', 'Nuit d’hiver', 'snow night', '#000208|#040a1c|', 'rare', 'Saisons'],
  ] as [string, string, string, string, Rarity, string][]
).map(([id, name, pat, cols, rar, cat]) => ({ id, name, pat, cols, rar, cat }))

export const BANNER_BY_ID: Record<string, BannerDef> = Object.fromEntries(BANNERS.map((b) => [b.id, b]))

export const RARITY_LABEL: Record<Rarity, string> = { commun: 'Commune', rare: 'Rare', epique: 'Épique', legendaire: 'Légendaire', mythique: 'Mythique', celeste: 'Céleste' }
export const PRICE: Record<Rarity, number> = { commun: 50, rare: 120, epique: 300, legendaire: 600, mythique: 2000, celeste: 5000 }
/** Nombre de circuits joués (au moins un temps validé) pour pouvoir acheter. */
/** Prix d'un titre de circuit (Nicolas, 2026-12-04). */
export const TITLE_PRICE = 50
export const MIN_COURSES: Record<Rarity, number> = { commun: 0, rare: 0, epique: 10, legendaire: 24, mythique: 48, celeste: 48 }
/** Bannière offerte à tout le monde. */
export const DEFAULT_BANNER = 'classique'

/** Les 3 mythiques (une seule en vente, certains jours). */
export const MYTHICS = BANNERS.filter((b) => b.rar === 'mythique')
/** Les 3 célestes (une seule en vente, certaines heures). */
export const CELESTES = BANNERS.filter((b) => b.rar === 'celeste')

/* ---------- Boutique : tout se renouvelle toutes les heures pile (Nicolas, 2026-12-05) ---------- */
const SHOP_CATS = ['Sobres', 'Lignes', 'Carbone', 'Dégradés', 'Vitesse', 'Galaxies', 'Prestige', 'Aurores', 'Saisons']
/** Retour garanti, en heures : chaque bannière revient au plus tard après ce délai. */
const GUAR: Record<string, number> = { commun: 14, rare: 14, epique: 12, legendaire: 36 }

function mixOrder(list: BannerDef[]): BannerDef[] {
  const by: Record<string, BannerDef[]> = {}
  list.forEach((b) => (by[b.cat] = by[b.cat] || []).push(b))
  const cats = Object.keys(by)
  const out: BannerDef[] = []
  for (let i = 0; out.length < list.length; i++) for (const c of cats) if (by[c][i]) out.push(by[c][i])
  return out
}
const POOL: Record<string, BannerDef[]> = {}
for (const r of ['commun', 'rare', 'epique', 'legendaire'] as const) POOL[r] = mixOrder(BANNERS.filter((b) => b.rar === r && SHOP_CATS.includes(b.cat) && b.id !== DEFAULT_BANNER)) // Classique est offerte à tous : jamais en boutique

function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function pick(pool: BannerDef[], last: Record<string, number>, now: number, limit: number, taken: BannerDef[], r: () => number) {
  const free = pool.filter((b) => !taken.includes(b))
  const late = free.filter((b) => now - last[b.id] >= limit).sort((x, y) => last[x.id] - last[y.id])
  const b = late.length ? late[0] : free[Math.floor(r() * free.length)]
  last[b.id] = now
  return b
}

const HOUR = 3600000
/** Numéro de l'heure en cours et temps restant avant la prochaine heure pile (même chose pour tout le monde). */
export function shopClock(now = Date.now()) {
  const hour = Math.floor(now / HOUR)
  return { hour, left: (hour + 1) * HOUR - now }
}

export interface ShopNow {
  featured: BannerDef[]
  slots: BannerDef[]
  /** Une seule mythique, certaines heures seulement (sinon null). */
  mythic: BannerDef | null
  /** Une seule céleste, certaines heures seulement (sinon null). */
  celeste: BannerDef | null
}
// Plus de hautes raretés pour donner envie (Nicolas, 2026-12-06) :
// épiques = 2 à chaque heure ; légendaire = environ 1 heure sur 2 ; mythique = environ 1 heure sur 6 ; céleste = environ 1 heure sur 12.
const LEGEND_CHANCE = 1 / 2
const LEGEND_MAX_GAP = 4 // jamais plus de 4 heures sans légendaire
const MYTHIC_CHANCE = 1 / 6
const MYTHIC_MAX_GAP = 12 // jamais plus de 12 heures sans mythique
const MYTHIC_GUAR = 24 * 3 // chaque mythique revient au plus tard en 3 jours
const CELESTE_CHANCE = 1 / 12
const CELESTE_MAX_GAP = 24 // jamais plus d'une journée sans céleste
const CELESTE_GUAR = 24 * 3 // chaque céleste revient au plus tard en 3 jours
const SHOP_START = Math.floor(Date.UTC(2026, 11, 1, 12) / HOUR)

let cacheHour = -1
let cacheItems: ShopNow = { featured: [], slots: [], mythic: null, celeste: null }
/** Ce qui est en vente en ce moment (identique pour tout le monde). */
export function shopItems(now = Date.now()): ShopNow {
  const { hour } = shopClock(now)
  if (hour === cacheHour) return cacheItems
  const last: Record<string, number> = {}
  BANNERS.forEach((b) => (last[b.id] = SHOP_START - 1))
  let lastLegend = SHOP_START - 1
  let lastMythic = SHOP_START - 1
  let lastCeleste = SHOP_START - 1
  let items: ShopNow = { featured: [], slots: [], mythic: null, celeste: null }
  for (let h = SHOP_START; h <= hour; h++) {
    const r = rng(h * 104729 + 7)
    const ep1 = pick(POOL.epique, last, h, GUAR.epique, [], r)
    const ep2 = pick(POOL.epique, last, h, GUAR.epique, [ep1], r)
    const featured = [ep1, ep2]
    const legLate = POOL.legendaire.some((b) => h - last[b.id] >= GUAR.legendaire)
    if (legLate || h - lastLegend >= LEGEND_MAX_GAP || r() < LEGEND_CHANCE) {
      featured.unshift(pick(POOL.legendaire, last, h, GUAR.legendaire, [], r))
      lastLegend = h
    }
    const rm = rng(h * 31337 + 11)
    let mythic: BannerDef | null = null
    const late = MYTHICS.some((b) => h - last[b.id] >= MYTHIC_GUAR)
    if (late || h - lastMythic >= MYTHIC_MAX_GAP || rm() < MYTHIC_CHANCE) {
      mythic = pick(MYTHICS, last, h, MYTHIC_GUAR, [], rm)
      lastMythic = h
    }
    const rc = rng(h * 65537 + 23)
    let celeste: BannerDef | null = null
    const cLate = CELESTES.some((b) => h - last[b.id] >= CELESTE_GUAR)
    if (cLate || h - lastCeleste >= CELESTE_MAX_GAP || rc() < CELESTE_CHANCE) {
      celeste = pick(CELESTES, last, h, CELESTE_GUAR, [], rc)
      lastCeleste = h
    }
    const rs = rng(h * 7919 + 3)
    const slots: BannerDef[] = []
    for (let k = 0; k < 4; k++) {
      const rar = rs() < 0.6 ? 'commun' : 'rare'
      slots.push(pick(POOL[rar], last, h, GUAR[rar], slots, rs))
    }
    items = { featured, slots, mythic, celeste }
  }
  cacheHour = hour
  cacheItems = items
  return items
}

/** Minuteur court des boutiques (Nicolas, 2026-12-05) : « 6 h 33 », « 45 min ». */
export function formatShort(ms: number): string {
  const m = Math.ceil(ms / 60000)
  const h = Math.floor(m / 60)
  return h ? `${h} h ${String(m % 60).padStart(2, '0')}` : `${m} min`
}

export function formatLeft(ms: number): string {
  const m = Math.ceil(ms / 60000)
  const h = Math.floor(m / 60)
  return (h ? h + ' h ' : '') + String(m % 60).padStart(h ? 2 : 1, '0') + ' min'
}

/* Titres de circuit en boutique : 4 à la fois, les mêmes pour tous, qui changent à chaque heure pile (Nicolas, 2026-12-05).
   Les 48 passent chacun une fois par cycle de 12 heures, dans un ordre tiré au hasard à chaque cycle. */
export const TITLE_SLOTS = 4
const TITLE_CYCLE = Math.ceil(COURSES.length / TITLE_SLOTS)
export function titleSlots(now = Date.now()): string[] {
  const h = shopClock(now).hour - SHOP_START
  const cycle = Math.floor(h / TITLE_CYCLE)
  const r = rng(cycle * 92821 + 17)
  const ids = COURSES.map((c) => c.id)
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  const k = ((h % TITLE_CYCLE) + TITLE_CYCLE) % TITLE_CYCLE
  return ids.slice(k * TITLE_SLOTS, k * TITLE_SLOTS + TITLE_SLOTS)
}
