import type { PlayerProgress } from './achievements'

export type TimeStatus = 'approved' | 'pending' | 'rejected'

export interface PlayerPublic {
  id: string
  pseudo: string
  country: string
  score: number
  peakXp: number
  createdAt: string
  youtubeUrl: string | null
  twitchUrl: string | null
  mkcUrl: string | null
  /** Bannière affichée sur le profil. */
  bannerId?: string | null
  /** Photo Discord (sinon on montre l'initiale du pseudo). */
  avatarUrl?: string | null
}

export interface RankedPlayer extends PlayerPublic {
  position: number
  coursesPlayed: number
  records: number
  top10s: number
}

export interface CourseEntry {
  timeId: number
  courseId: string
  rank: number
  points: number
  timeMs: number
  playerId: string
  pseudo: string
  country: string
  peakXp: number
  videoUrl: string | null
  proofUrl: string | null
  createdAt: string
}

export interface MyTime {
  id: number
  courseId: string
  timeMs: number
  status: TimeStatus
  createdAt: string
  reviewNote: string | null
}

export interface PlayerDetail {
  player: PlayerPublic
  position: number | null
  entries: CourseEntry[]
  badges: { id: string; earnedAt: string }[]
  myTimes: MyTime[] | null // seulement pour le joueur lui-même
}

export interface MyProfile extends PlayerPublic {
  friendCode: string
  isAdmin: boolean
  /** Modérateur nommé par l'admin : accès à la page Modération (sauf retours des testeurs). */
  isModerator?: boolean
  /** Dernier changement de pseudo (null = jamais changé depuis l'inscription). */
  pseudoChangedAt?: string | null
  /** La modération a jugé le pseudo inapproprié : le joueur doit en choisir un autre. */
  pseudoMustChange?: boolean
}

export interface Session {
  userId: string
  email: string | null
  profile: MyProfile | null
}

export interface ProfileInput {
  pseudo: string
  country: string
  friendCode: string
  youtubeUrl: string | null
  twitchUrl: string | null
  mkcUrl: string | null
}

export interface SubmitInput {
  courseId: string
  timeMs: number
  photo: Blob | null
  videoUrl: string | null
}

export interface SubmitResult {
  status: 'approved' | 'pending'
  rank: number
}

export interface PendingTime {
  id: number
  courseId: string
  timeMs: number
  playerId: string
  pseudo: string
  country: string
  proofUrl: string | null
  videoUrl: string | null
  createdAt: string
}

/** Retour d'un testeur (bouton « Un souci ? »). */
export type FeedbackKind = 'bug' | 'idee' | 'autre'
export interface Feedback {
  id: number
  kind: FeedbackKind
  message: string
  page: string
  pseudo: string | null
  createdAt: string
}

export interface PendingVideo {
  id: number
  courseId: string
  timeMs: number
  playerId: string
  pseudo: string
  country: string
  videoUrl: string
  createdAt: string
}

export interface SiteStats {
  players: number
  times: number
  records: number
}

export interface Api {
  mode: 'demo' | 'live'
  getStats(): Promise<SiteStats>
  getGlobalRanking(limit?: number): Promise<RankedPlayer[]>
  getCourseLeaderboard(courseId: string): Promise<CourseEntry[]>
  /** Tous les meilleurs temps de tous les circuits (pour les classements généraux). */
  getAllEntries(): Promise<CourseEntry[]>
  getRecentRecords(limit?: number): Promise<CourseEntry[]>
  getPlayer(id: string): Promise<PlayerDetail | null>
  /** Place qu'aurait ce temps (pour savoir si une photo est obligatoire). */
  previewRank(courseId: string, timeMs: number): Promise<number>

  getSession(): Promise<Session | null>
  onAuthChange(cb: () => void): () => void
  signInWithDiscord(): Promise<void>
  signInWithEmail(email: string): Promise<void>
  signOut(): Promise<void>
  saveProfile(input: ProfileInput): Promise<void>
  submitTime(input: SubmitInput): Promise<SubmitResult>

  getWallet(): Promise<Wallet | null>
  /** Jetons du jour (10, + 50 tous les 7 jours de suite). Sans effet si déjà prises aujourd'hui. */
  claimDaily(): Promise<DailyResult>
  /** Où en est le joueur dans sa fidélité (coffre du jour). */
  getLoyalty(): Promise<Loyalty | null>
  /** Encaisser les jetons des succès débloqués (une seule fois chacun). Renvoie les jetons gagnées maintenant. */
  claimSuccesses(ids: string[]): Promise<number>
  buyBanner(id: string): Promise<void>
  /** Acheter le titre d'un circuit (il faut un temps validé dessus). */
  buyTitle(courseId: string): Promise<void>
  equipBanner(id: string): Promise<void>
  /** Couleur de pseudo ou cadre de photo (même règles que les bannières, prix moitié). */
  buyCosmetic(id: string): Promise<void>
  /** Équiper une couleur / un cadre (null = retirer). */
  equipCosmetic(kind: 'pseudo' | 'cadre', id: string | null): Promise<void>
  /** Couleur de pseudo et cadre de tous les joueurs qui en ont équipé un. */
  getStyles(): Promise<Record<string, PlayerStyle>>

  /** Historique nécessaire au calcul des titres et succès d'un joueur. */
  getProgress(playerId: string): Promise<PlayerProgress | null>
  setTitle(id: string | null): Promise<void>
  setShowcase(ids: string[]): Promise<void>
  /** Petits compteurs pour les succès secrets (sans effet si pas connecté). */
  trackEvent(kind: string, key?: string): Promise<void>

  listPending(): Promise<PendingTime[]>
  /** Liens vidéo qui attendent la vérification du staff. */
  listVideos(): Promise<PendingVideo[]>
  reviewVideo(id: number, ok: boolean): Promise<void>
  reviewTime(id: number, approve: boolean, note: string | null): Promise<void>

  /** Retours des testeurs : envoi (tout le monde), lecture et classement (staff). */
  sendFeedback(kind: FeedbackKind, message: string, page: string): Promise<void>
  listFeedback(): Promise<Feedback[]>
  closeFeedback(id: number): Promise<void>
  /** Modération : remplace un pseudo inapproprié par « Pilote-XXXXXX » et oblige le joueur à en choisir un autre. */
  forceRename(playerId: string): Promise<void>
  /** Bannir (temps cachés, plus d'envoi ni d'achat). Par un modérateur : provisoire, l'admin décide ensuite. */
  banPlayer(playerId: string, reason: string): Promise<void>
  /** Admin : garder le bannissement (définitif) ou l'annuler (débannir). */
  decideBan(playerId: string, keep: boolean): Promise<void>
  listBans(): Promise<Ban[]>
  /** Admin : nommer ou retirer un modérateur. */
  setModerator(playerId: string, on: boolean): Promise<void>
  listModerators(): Promise<{ id: string; pseudo: string }[]>
}

export interface Ban {
  id: string
  pseudo: string
  reason: string | null
  byPseudo: string | null
  bannedAt: string | null
  /** true = décidé par l'admin (définitif) ; false = en attente de sa décision. */
  confirmed: boolean
}

/** Porte-monnaie et collection du joueur connecté. */
export interface Wallet {
  coins: number
  owned: string[]
  equipped: string
  /** Circuits avec au moins un temps validé (conditions d'achat). */
  coursesPlayed: number
  /** Jours de suite où le joueur est venu (le jour en cours compris). */
  streak: number
  /** Jetons en attente : vidéos pas encore vérifiées par le staff. */
  pendingVideos: number
  /** Circuits où le joueur a un temps validé (pour acheter les titres de circuit). */
  played?: string[]
  /** Améliorations déjà payées aujourd'hui (5 au maximum). */
  paidToday?: number
  /** Titres de circuit achetés (id du circuit). */
  titles?: string[]
  /** Couleurs de pseudo et cadres achetés. */
  cosmetics?: string[]
  nameStyle?: string | null
  frameStyle?: string | null
}

/** n = couleur de pseudo, f = cadre de photo. */
export interface PlayerStyle {
  n?: string | null
  f?: string | null
}

export type { Loyalty } from './loyalty'
import type { Loyalty } from './loyalty'

export interface DailyResult {
  /** 0 si les jetons du jour étaient déjà prises. */
  coins: number
  streak: number
}

export class ApiError extends Error {}
