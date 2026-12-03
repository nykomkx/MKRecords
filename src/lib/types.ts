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

  listPending(): Promise<PendingTime[]>
  reviewTime(id: number, approve: boolean, note: string | null): Promise<void>
}

export class ApiError extends Error {}
