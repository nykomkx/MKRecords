// Règles du jeu MK Records : points par rang, niveaux, rangs nommés, badges, format des temps.
// La base de données applique les mêmes règles (supabase/migrations) : garder les deux en accord.

/** Points selon la place actuelle du meilleur temps sur un circuit. */
export function pointsForRank(rank: number): number {
  if (rank <= 0) return 0
  if (rank === 1) return 2000
  if (rank === 2) return 800
  if (rank === 3) return 650
  if (rank <= 5) return 500
  if (rank <= 10) return 350
  if (rank <= 25) return 150
  if (rank <= 50) return 75
  return 25
}

/** Le bonus vidéo (+20 % des points du circuit) compte pour le niveau, pas pour le classement. */
export const VIDEO_BONUS = 0.2

/** Place à partir de laquelle une photo est obligatoire. */
export const PROOF_RANK = 10

/**
 * INTERRUPTEUR « photo obligatoire dans le top 10 ».
 * false pendant la phase de test (Nicolas, 2026-12-06) : photo facultative partout, temps publiés tout de suite.
 * AU LANCEMENT : remettre true ICI et dans la base (fonction public.proof_required, voir migration 0022).
 */
export const PROOF_REQUIRED = false

export interface RankTier {
  name: string
  from: number
  to: number
  xp: number
  color: string
}

export const TIERS: RankTier[] = [
  { name: 'Débutant', from: 1, to: 4, xp: 0, color: '#9aa7b8' },
  { name: 'Pilote', from: 5, to: 9, xp: 500, color: '#5cc8ff' },
  { name: 'Confirmé', from: 10, to: 19, xp: 1500, color: '#4ade80' },
  { name: 'Expert', from: 20, to: 29, xp: 4000, color: '#facc15' },
  { name: 'Élite', from: 30, to: 39, xp: 10000, color: '#fb923c' },
  { name: 'Maître', from: 40, to: 49, xp: 20000, color: '#f43f5e' },
  { name: 'Légende', from: 50, to: 50, xp: 30000, color: '#c084fc' },
]

export const MAX_LEVEL = 50

/** XP nécessaire pour atteindre un niveau (progression régulière à l'intérieur de chaque rang). */
export function xpForLevel(level: number): number {
  const lvl = Math.max(1, Math.min(MAX_LEVEL, level))
  const i = TIERS.findIndex((t) => lvl >= t.from && lvl <= t.to)
  const tier = TIERS[i]
  const next = TIERS[i + 1]
  if (!next) return tier.xp
  const steps = tier.to - tier.from + 1
  return Math.round(tier.xp + ((lvl - tier.from) * (next.xp - tier.xp)) / steps)
}

export function levelFromXp(xp: number): number {
  let level = 1
  for (let l = 1; l <= MAX_LEVEL; l++) if (xpForLevel(l) <= xp) level = l
  return level
}

export function tierForLevel(level: number): RankTier {
  return TIERS.find((t) => level >= t.from && level <= t.to) ?? TIERS[0]
}

export interface LevelInfo {
  level: number
  tier: RankTier
  xp: number
  currentLevelXp: number
  nextLevelXp: number | null
  progress: number // 0..1 vers le niveau suivant
}

export function levelInfo(xp: number): LevelInfo {
  const level = levelFromXp(xp)
  const currentLevelXp = xpForLevel(level)
  const nextLevelXp = level >= MAX_LEVEL ? null : xpForLevel(level + 1)
  const progress = nextLevelXp === null ? 1 : (xp - currentLevelXp) / (nextLevelXp - currentLevelXp)
  return { level, tier: tierForLevel(level), xp, currentLevelXp, nextLevelXp, progress: Math.max(0, Math.min(1, progress)) }
}

export interface BadgeDef {
  id: string
  name: string
  icon: string
  how: string
}

export const BADGES: BadgeDef[] = [
  { id: 'premier_tour', name: 'Premier tour', icon: '🏁', how: 'Poster son premier temps' },
  { id: 'touriste', name: 'Touriste', icon: '🧭', how: 'Poster un temps sur 10 circuits différents' },
  { id: 'grand_tour', name: 'Grand Tour', icon: '🌍', how: 'Poster un temps sur tous les circuits' },
  { id: 'top50', name: 'Top 50', icon: '🎯', how: "Entrer dans le top 50 d'un circuit" },
  { id: 'top10', name: 'Top 10', icon: '🔥', how: "Entrer dans le top 10 d'un circuit" },
  { id: 'podium', name: 'Podium', icon: '🥉', how: "Entrer dans le top 3 d'un circuit" },
  { id: 'record', name: 'Record !', icon: '🏆', how: 'Être n°1 sur un circuit' },
  { id: 'collectionneur', name: 'Collectionneur', icon: '💎', how: 'Avoir 10 temps dans le top 10' },
  { id: 'roi_coupe', name: 'Roi de la coupe', icon: '👑', how: "Être dans le top 10 sur tous les circuits d'une même coupe" },
  { id: 'cameraman', name: 'Caméraman', icon: '🎥', how: 'Poster 5 temps avec une vidéo' },
  { id: 'pionnier', name: 'Pionnier', icon: '🚀', how: 'Faire partie des 100 premiers inscrits' },
  { id: 'sentinelle', name: 'Sentinelle', icon: '🛡️', how: "Signaler un temps qui s'avère faux (bientôt)" },
]

export const BADGE_BY_ID: Record<string, BadgeDef> = Object.fromEntries(BADGES.map((b) => [b.id, b]))

/** 83456 -> "1:23.456" */
export function formatTime(ms: number): string {
  const m = Math.floor(ms / 60000)
  const s = Math.floor((ms % 60000) / 1000)
  const mil = ms % 1000
  return `${m}:${String(s).padStart(2, '0')}.${String(mil).padStart(3, '0')}`
}

/** Accepte 1:23.456, 1'23"456, 1.23.456, 1 23 456... Renvoie null si illisible. */
export function parseTime(input: string): number | null {
  const m = input.trim().match(/^(\d{1,2})\s*[:'.,\s]\s*(\d{2})\s*[.,"\s]\s*(\d{3})$/)
  if (!m) return null
  const min = Number(m[1])
  const sec = Number(m[2])
  const mil = Number(m[3])
  if (sec >= 60) return null
  const ms = min * 60000 + sec * 1000 + mil
  if (ms < 30000 || ms > 600000) return null
  return ms
}

export function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('fr-FR')
}

/** Date courte sur une ligne : « 25 nov. », et l'année seulement si ce n'est pas l'année en cours. */
export function formatShortDate(iso: string): string {
  const d = new Date(iso)
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: '2-digit' }), timeZone: 'Europe/Paris' })
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Code ami Switch : SW-1234-5678-9012 */
export function normalizeFriendCode(input: string): string | null {
  const digits = input.replace(/\D/g, '')
  if (digits.length !== 12) return null
  return `SW-${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8, 12)}`
}

/** Met les traits d'union tout seuls pendant la saisie : 123456789012 -> SW-1234-5678-9012 */
export function formatFriendCodeInput(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 12)
  if (!digits) return ''
  return 'SW-' + [digits.slice(0, 4), digits.slice(4, 8), digits.slice(8, 12)].filter(Boolean).join('-')
}

export function flag(country: string): string {
  if (!/^[A-Z]{2}$/.test(country)) return '🏳️'
  return String.fromCodePoint(...[...country].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
}

/** Tape seulement des chiffres : « 152384 » devient « 1:52.384 » (les : et le . se mettent tout seuls). */
export function formatTimeInput(input: string): string {
  const d = input.replace(/\D/g, '').slice(0, 6)
  if (d.length <= 1) return d
  if (d.length <= 3) return `${d[0]}:${d.slice(1)}`
  return `${d[0]}:${d.slice(1, 3)}.${d.slice(3)}`
}

/** Longueur maximale d'un pseudo (Nicolas, 2026-12-05) : au-delà, ça déborde sur téléphone. */
export const PSEUDO_MAX = 14

/** Changement de pseudo : une fois tous les 3 mois (la base fait la même vérification). */
export function nextPseudoChange(changedAt: string | null | undefined): Date | null {
  if (!changedAt) return null
  const d = new Date(changedAt)
  d.setMonth(d.getMonth() + 3)
  return d.getTime() > Date.now() ? d : null
}
