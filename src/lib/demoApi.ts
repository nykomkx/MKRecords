// Mode démo : fausses données, rien n'est envoyé nulle part. Sert à l'aperçu tant que Supabase n'est pas branché.
import { COURSES } from './courses'
import { compute, type RawPlayer, type RawTime } from './engine'
import { PROOF_RANK } from './rules'
import { ApiError, type Api, type Session } from './types'
import { REF_TIMES } from './medals'

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

const PSEUDOS = [
  'Kaizo', 'LunaDrift', 'Mistral', 'Pistache', 'TurboTom', 'Zéphyr', 'Nébula', 'Clem_TT', 'Saphir', 'Oxygène',
  'Riko', 'Volt', 'Mirabelle', 'Fennec', 'Gaspard', 'Inès_MK', 'Jojo74', 'Kestrel', 'Lilou', 'Marlou',
  'Nox', 'Orphée', 'Pixel', 'Quentin_R', 'Rafale', 'Sora', 'Tempête', 'Ulysse', 'Vega', 'Wally',
  'Xéna', 'Yuzu', 'Zorro_TT', 'Ambre', 'Bastos', 'Cobalt', 'Dédé', 'Éclipse', 'Flocon', 'Grenat',
  'Hibou', 'Isis', 'Jade', 'Koda', 'Lynx',
]
const COUNTRIES = ['FR', 'FR', 'FR', 'FR', 'BE', 'CH', 'CA', 'FR', 'LU', 'FR', 'MA', 'FR', 'SN']

const ME = 'demo-me'

function makeData() {
  const r = rng(42)
  const start = Date.parse('2026-11-01T12:00:00Z')
  const players: RawPlayer[] = PSEUDOS.map((pseudo, i) => ({
    id: `p${i}`,
    pseudo,
    country: COUNTRIES[Math.floor(r() * COUNTRIES.length)],
    createdAt: new Date(start + i * 3600_000 * 7).toISOString(),
    youtubeUrl: i % 7 === 0 ? 'https://www.youtube.com/' : null,
    twitchUrl: i % 9 === 0 ? 'https://www.twitch.tv/' : null,
    mkcUrl: null,
    peakXp: 0,
    friendCode: `SW-0000-0000-${String(i).padStart(4, '0')}`,
    isAdmin: false,
    banned: false,
  }))
  const times: RawTime[] = []
  let id = 1
  COURSES.forEach((c, ci) => {
    const base = REF_TIMES[c.id] || 95_000 + ((ci * 7919) % 50_000)
    players.forEach((p, pi) => {
      const skill = pi / players.length // les premiers pseudos sont les plus rapides
      if (pi >= 12 && r() > 0.85 - skill * 0.5) return // les 12 premiers ont joué les 48 circuits
      const timeMs = Math.round(base * (1.002 + skill * 0.11 + r() * 0.02))
      times.push({
        id: id++,
        playerId: p.id,
        courseId: c.id,
        timeMs,
        status: 'approved',
        proofUrl: null,
        videoUrl: r() < 0.12 ? 'https://www.youtube.com/' : null,
        createdAt: new Date(start + r() * 30 * 86400_000).toISOString(),
        reviewNote: null,
      })
    })
  })
  return { players, times, nextId: id }
}

export function createDemoApi(): Api {
  const data = makeData()
  let session: Session | null = null
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((l) => l())
  const delay = <T,>(v: T) => new Promise<T>((res) => setTimeout(() => res(v), 120))

  const me = () => data.players.find((p) => p.id === ME)
  const state = () => compute(data.players, data.times)

  const api: Api = {
    mode: 'demo',
    async getStats() {
      const s = state()
      return delay({
        players: s.ranking.length,
        times: data.times.filter((t) => t.status === 'approved').length,
        records: COURSES.length,
      })
    },
    async getGlobalRanking(limit = 100) {
      return delay(state().ranking.slice(0, limit))
    },
    async getCourseLeaderboard(courseId) {
      return delay(state().byCourse.get(courseId) ?? [])
    },
    async getAllEntries() {
      return delay([...state().byCourse.values()].flat())
    },
    async getRecentRecords(limit = 6) {
      const firsts = [...state().byCourse.values()].map((l) => l[0]).filter(Boolean)
      return delay(firsts.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit))
    },
    async getPlayer(id) {
      const p = data.players.find((x) => x.id === id)
      if (!p) return delay(null)
      const s = state()
      const entries = [...s.byCourse.values()].flat().filter((e) => e.playerId === id)
      const ranked = s.ranking.find((x) => x.id === id)
      return delay({
        player: { ...p, score: s.scores.get(id)?.score ?? 0 },
        position: ranked?.position ?? null,
        entries,
        badges: [...(s.badges.get(id) ?? [])].map((b) => ({ id: b, earnedAt: p.createdAt })),
        myTimes:
          session?.userId === id
            ? data.times
                .filter((t) => t.playerId === id)
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .map((t) => ({ id: t.id, courseId: t.courseId, timeMs: t.timeMs, status: t.status, createdAt: t.createdAt, reviewNote: t.reviewNote }))
            : null,
      })
    },
    async previewRank(courseId, timeMs) {
      const list = (state().byCourse.get(courseId) ?? []).filter((e) => e.playerId !== session?.userId)
      return delay(list.filter((e) => e.timeMs < timeMs).length + 1)
    },

    async getSession() {
      if (session) {
        const p = me()
        session = {
          ...session,
          profile: p ? { ...p, score: state().scores.get(p.id)?.score ?? 0, friendCode: p.friendCode, isAdmin: true } : null,
        }
      }
      return delay(session)
    },
    onAuthChange(cb) {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    async signInWithDiscord() {
      session = { userId: ME, email: null, profile: null }
      notify()
    },
    async signInWithEmail(email) {
      session = { userId: ME, email, profile: null }
      notify()
    },
    async signOut() {
      session = null
      notify()
    },
    async saveProfile(input) {
      if (!session) throw new ApiError('Tu dois être connecté.')
      const taken = data.players.find((p) => p.id !== ME && p.pseudo.toLowerCase() === input.pseudo.toLowerCase())
      if (taken) throw new ApiError('Ce pseudo est déjà pris.')
      const fc = data.players.find((p) => p.id !== ME && p.friendCode === input.friendCode)
      if (fc) throw new ApiError('Ce code ami est déjà utilisé par un autre compte.')
      const existing = me()
      if (existing) Object.assign(existing, input)
      else
        data.players.push({
          id: ME,
          ...input,
          createdAt: new Date().toISOString(),
          peakXp: 0,
          isAdmin: true,
          banned: false,
        })
      notify()
    },
    async submitTime(input) {
      if (!me()) throw new ApiError('Termine ton inscription avant de poster un temps.')
      const rank = await api.previewRank(input.courseId, input.timeMs)
      const needsProof = rank <= PROOF_RANK
      if (needsProof && !input.photo) throw new ApiError('Une photo est obligatoire pour entrer dans le top 10.')
      data.times.push({
        id: data.nextId++,
        playerId: ME,
        courseId: input.courseId,
        timeMs: input.timeMs,
        status: needsProof ? 'pending' : 'approved',
        proofUrl: input.photo ? URL.createObjectURL(input.photo) : null,
        videoUrl: input.videoUrl,
        createdAt: new Date().toISOString(),
        reviewNote: null,
      })
      notify()
      return { status: needsProof ? 'pending' : 'approved', rank }
    },

    async listPending() {
      return delay(
        data.times
          .filter((t) => t.status === 'pending')
          .sort((a, b) => a.courseId.localeCompare(b.courseId) || a.timeMs - b.timeMs)
          .map((t) => {
            const p = data.players.find((x) => x.id === t.playerId)!
            return { id: t.id, courseId: t.courseId, timeMs: t.timeMs, playerId: p.id, pseudo: p.pseudo, country: p.country, proofUrl: t.proofUrl, videoUrl: t.videoUrl, createdAt: t.createdAt }
          }),
      )
    },
    async reviewTime(id, approve, note) {
      const t = data.times.find((x) => x.id === id)
      if (t && approve && data.times.some((o) => o.status === 'pending' && o.courseId === t.courseId && o.timeMs < t.timeMs))
        throw new ApiError("Un temps plus rapide attend sur ce circuit : vérifie-le d'abord.")
      if (t) {
        t.status = approve ? 'approved' : 'rejected'
        t.reviewNote = note
      }
      notify()
    },
  }
  return api
}
