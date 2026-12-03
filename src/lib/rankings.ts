// Les trois classements généraux, calculés à partir des classements par circuit.
import { COURSES } from './courses'
import { medalFor } from './medals'
import type { CourseEntry } from './types'

export type RankingKind = 'temps' | 'records' | 'medailles'

export const RANKING_KINDS: { id: RankingKind; label: string; help: string }[] = [
  {
    id: 'temps',
    label: 'Temps total',
    help: "La somme de tes meilleurs temps sur tous les circuits. Un circuit pas encore joué compte comme le temps le plus lent posté dessus, plus 5 secondes.",
  },
  {
    id: 'records',
    label: 'Records',
    help: "Le nombre de circuits où tu es n°1. À égalité, on regarde les 2e places, puis les 3e places.",
  },
  {
    id: 'medailles',
    label: 'Médailles',
    help: 'Ta meilleure médaille sur chaque circuit : Diamant vaut 5, Or 3, Argent 2, Bronze 1. À égalité, on regarde le nombre de Diamant, puis d’Or.',
  },
]

/** Pénalité pour un circuit pas joué : temps le plus lent posté dessus + 5 secondes. */
export const PENALTY_MS = 5000

export interface GeneralRow {
  playerId: string
  pseudo: string
  country: string
  peakXp: number
  position: number
  coursesPlayed: number
  totalMs: number
  firsts: number
  seconds: number
  thirds: number
  top10s: number
  diamants: number
  ors: number
  argents: number
  bronzes: number
  medalScore: number
}

export function computeRankings(entries: CourseEntry[]): Record<RankingKind, GeneralRow[]> {
  const slowest = new Map<string, number>()
  for (const e of entries) slowest.set(e.courseId, Math.max(slowest.get(e.courseId) ?? 0, e.timeMs))

  const rows = new Map<string, GeneralRow & { times: Map<string, number> }>()
  for (const e of entries) {
    let r = rows.get(e.playerId)
    if (!r) {
      r = { playerId: e.playerId, pseudo: e.pseudo, country: e.country, peakXp: e.peakXp, position: 0, coursesPlayed: 0, totalMs: 0, firsts: 0, seconds: 0, thirds: 0, top10s: 0, diamants: 0, ors: 0, argents: 0, bronzes: 0, medalScore: 0, times: new Map() }
      rows.set(e.playerId, r)
    }
    r.times.set(e.courseId, e.timeMs)
    r.coursesPlayed++
    const medal = medalFor(e.courseId, e.timeMs)
    r.medalScore += medal.value
    if (medal.id === 'diamant') r.diamants++
    if (medal.id === 'or') r.ors++
    if (medal.id === 'argent') r.argents++
    if (medal.id === 'bronze') r.bronzes++
    if (e.rank === 1) r.firsts++
    if (e.rank === 2) r.seconds++
    if (e.rank === 3) r.thirds++
    if (e.rank <= 10) r.top10s++
  }
  for (const r of rows.values()) {
    let total = 0
    for (const c of COURSES) {
      const worst = slowest.get(c.id)
      if (worst === undefined) continue // personne n'a joué ce circuit : même pénalité pour tous, on l'ignore
      total += r.times.get(c.id) ?? worst + PENALTY_MS
    }
    r.totalMs = total
  }
  const all: GeneralRow[] = [...rows.values()].map(({ times: _t, ...rest }) => rest)

  const rank = (list: GeneralRow[], same: (a: GeneralRow, b: GeneralRow) => boolean) =>
    list.map((r, i) => ({ ...r, position: i > 0 && same(list[i - 1], r) ? -1 : i + 1 })).map((r, i, arr) => {
      if (r.position === -1) {
        let j = i
        while (arr[j].position === -1) j--
        r.position = arr[j].position
      }
      return r
    })

  const byTime = [...all].sort((a, b) => a.totalMs - b.totalMs || b.coursesPlayed - a.coursesPlayed)
  const byRecords = all
    .filter((r) => r.firsts > 0)
    .sort((a, b) => b.firsts - a.firsts || b.seconds - a.seconds || b.thirds - a.thirds)
  const byMedals = all
    .filter((r) => r.medalScore > 0)
    .sort((a, b) => b.medalScore - a.medalScore || b.diamants - a.diamants || b.ors - a.ors || b.argents - a.argents)

  return {
    temps: rank(byTime, (a, b) => a.totalMs === b.totalMs),
    records: rank(byRecords, (a, b) => a.firsts === b.firsts && a.seconds === b.seconds && a.thirds === b.thirds),
    medailles: rank(byMedals, (a, b) => a.medalScore === b.medalScore && a.diamants === b.diamants && a.ors === b.ors && a.argents === b.argents),
  }
}

/** 7_512_345 ms -> "2:05:12.345" */
export function formatTotal(ms: number): string {
  const h = Math.floor(ms / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  const s = Math.floor((ms % 60000) / 1000)
  const mil = ms % 1000
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(mil).padStart(3, '0')}`
}
