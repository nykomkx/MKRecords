import { COURSES } from './courses'
// Bannières de profil : catalogue et boutique, repris de l'atelier validé par Nicolas (2026-12-03).
// La même boutique pour tout le monde : tirage au hasard « à graine », avec retour garanti.

export type Rarity = 'commun' | 'rare' | 'epique' | 'legendaire' | 'mythique'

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
    ['printemps', 'Nuit de printemps', 'spring night', '#000307|#041626|', 'rare', 'Saisons'],
    ['ete-nuit', 'Nuit d’été', 'summer', '#010208|#06081f|', 'rare', 'Saisons'],
    ['automne', 'Nuit d’automne', 'autumn night', '#050106|#170610|', 'rare', 'Saisons'],
    ['hiver', 'Nuit d’hiver', 'snow night', '#000208|#040a1c|', 'rare', 'Saisons'],
  ] as [string, string, string, string, Rarity, string][]
).map(([id, name, pat, cols, rar, cat]) => ({ id, name, pat, cols, rar, cat }))

export const BANNER_BY_ID: Record<string, BannerDef> = Object.fromEntries(BANNERS.map((b) => [b.id, b]))

export const RARITY_LABEL: Record<Rarity, string> = { commun: 'Commune', rare: 'Rare', epique: 'Épique', legendaire: 'Légendaire', mythique: 'Mythique' }
export const PRICE: Record<Rarity, number> = { commun: 50, rare: 120, epique: 300, legendaire: 600, mythique: 2000 }
/** Nombre de circuits joués (au moins un temps validé) pour pouvoir acheter. */
/** Prix d'un titre de circuit (Nicolas, 2026-12-04). */
export const TITLE_PRICE = 50
export const MIN_COURSES: Record<Rarity, number> = { commun: 0, rare: 0, epique: 10, legendaire: 24, mythique: 48 }
/** Bannière offerte à tout le monde. */
export const DEFAULT_BANNER = 'classique'

/** Les 3 mythiques (une seule en vente, certains jours). */
export const MYTHICS = BANNERS.filter((b) => b.rar === 'mythique')

/* ---------- Boutique : 2 vedettes par jour (8 h), 4 cases (8 h et 15 h), heure de Paris ---------- */
const SHOP_CATS = ['Sobres', 'Lignes', 'Carbone', 'Dégradés', 'Vitesse', 'Galaxies', 'Prestige', 'Aurores', 'Saisons']
const GUAR: Record<string, number> = { commun: 14, rare: 14, epique: 12, legendaire: 14 }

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

/** Décalage de l'heure de Paris (UTC+1 l'hiver, UTC+2 l'été) à un instant donné, en ms. */
function parisOffset(t: number): number {
  const d = new Date(t)
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' }).formatToParts(d)
  const h = Number(parts.find((p) => p.type === 'hour')?.value ?? d.getUTCHours())
  return ((((h - d.getUTCHours()) % 24) + 24) % 24) * 3600000
}

/** Deux boutiques par jour (Nicolas, 2026-12-04) : 8 h → 15 h (matin) et 15 h → 8 h le lendemain (après-midi, soir et nuit). */
const MORNING = 7 * 3600000
export function shopClock(now = Date.now()) {
  const local = now + parisOffset(now) - 8 * 3600000
  const day = Math.floor(local / 86400000)
  const inDay = local - day * 86400000
  const am = inDay < MORNING
  return {
    half: day * 2 + (am ? 0 : 1),
    day,
    leftHalf: am ? MORNING - inDay : 86400000 - inDay,
    leftDay: 86400000 - inDay,
  }
}

export interface ShopNow {
  featured: BannerDef[]
  slots: BannerDef[]
  /** Une seule mythique, certains jours seulement (sinon null). */
  mythic: BannerDef | null
}
const MYTHIC_CHANCE = 1 / 10 // avec les garanties : environ un jour par semaine
const MYTHIC_MAX_GAP = 12 // jamais plus de 12 jours sans mythique
const MYTHIC_GUAR = 30 // chaque mythique revient au plus tard en 30 jours

const cache = new Map<number, ShopNow>()
/** Ce qui est en vente en ce moment (identique pour tout le monde). */
export function shopItems(now = Date.now()): ShopNow {
  const { half } = shopClock(now)
  const hit = cache.get(half)
  if (hit) return hit
  const start = shopClock(Date.UTC(2026, 11, 1, 12)).half
  const last: Record<string, number> = {}
  POOL.commun.concat(POOL.rare).forEach((b) => (last[b.id] = start - 1))
  POOL.epique.concat(POOL.legendaire).forEach((b) => (last[b.id] = Math.floor(start / 2) - 1))
  let feat: BannerDef[] = []
  let featDay: number | null = null
  let mythic: BannerDef | null = null
  let lastMythicDay = Math.floor(start / 2) - 1
  MYTHICS.forEach((b) => (last[b.id] = Math.floor(start / 2) - 1))
  let items: ShopNow = { featured: feat, slots: [], mythic: null }
  for (let h = start; h <= half; h++) {
    const d = Math.floor(h / 2)
    if (d !== featDay) {
      featDay = d
      const r = rng(d * 104729 + 7)
      // Vedettes (Nicolas, 2026-12-04) : 2 épiques chaque jour, une légendaire un jour sur deux,
      // pour qu'une légendaire revienne moins souvent qu'une épique.
      const ep1 = pick(POOL.epique, last, d, GUAR.epique, [], r)
      const ep2 = pick(POOL.epique, last, d, GUAR.epique, [ep1], r)
      feat = d % 2 === 0 ? [pick(POOL.legendaire, last, d, GUAR.legendaire, [], r), ep1, ep2] : [ep1, ep2]
      const rm = rng(d * 31337 + 11)
      mythic = null
      const late = MYTHICS.some((b) => d - last[b.id] >= MYTHIC_GUAR)
      if (late || d - lastMythicDay >= MYTHIC_MAX_GAP || rm() < MYTHIC_CHANCE) {
        mythic = pick(MYTHICS, last, d, MYTHIC_GUAR, [], rm)
        lastMythicDay = d
      }
    }
    const r = rng(h * 7919 + 3)
    const taken: BannerDef[] = []
    for (let k = 0; k < 4; k++) {
      const rar = r() < 0.6 ? 'commun' : 'rare'
      taken.push(pick(POOL[rar], last, h, GUAR[rar], taken, r))
    }
    items = { featured: feat, slots: taken, mythic }
  }
  cache.set(half, items)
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

/* Titres de circuit en boutique (Nicolas, 2026-12-04) : 4 à la fois, les mêmes pour tous, qui changent à 8 h et 15 h.
   Les 48 passent chacun une fois par cycle de 6 jours (12 renouvellements), dans un ordre tiré au hasard à chaque cycle. */
export const TITLE_SLOTS = 4
const TITLE_CYCLE = Math.ceil(COURSES.length / TITLE_SLOTS)
export function titleSlots(now = Date.now()): string[] {
  const start = shopClock(Date.UTC(2026, 11, 1, 12)).half
  const h = shopClock(now).half - start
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
