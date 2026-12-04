// Les trois classements généraux, calculés à partir des classements par circuit.
import { COURSES } from './courses'
import { isRecord, medalFor } from './medals'
import type { CourseEntry } from './types'

export type RankingKind = 'temps' | 'records' | 'medailles'

export const RANKING_KINDS: { id: RankingKind; label: string; help: string }[] = [
  {
    id: 'temps',
    label: 'Temps total',
    help: "La somme de tes meilleurs temps sur les 48 circuits. Pour y apparaître, il faut avoir posté un temps sur chacun des 48 circuits.",
  },
  {
    id: 'records',
    label: 'Records',
    help: "Le nombre de records de France que tu détiens : être n°1 d’un circuit avec un temps Diamant. À égalité, on regarde les 2e places, puis les 3e places. Il suffit d’une place sur un podium (1re, 2e ou 3e) pour y apparaître.",
  },
  {
    id: 'medailles',
    label: 'Médailles',
    help: 'Ta meilleure médaille sur chaque circuit : Diamant vaut 5, Or 3, Argent 2, Bronze 1. À égalité, on regarde le nombre de Diamant, puis d’Or.',
  },
]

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
    if (isRecord(e)) r.firsts++
    if (e.rank === 2) r.seconds++
    if (e.rank === 3) r.thirds++
    if (e.rank <= 10) r.top10s++
  }
  for (const r of rows.values()) {
    let total = 0
    for (const t of r.times.values()) total += t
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

  // Temps total : seulement les pilotes qui ont un temps sur tous les circuits.
  const byTime = all.filter((r) => r.coursesPlayed >= COURSES.length).sort((a, b) => a.totalMs - b.totalMs)
  const byRecords = all
    .filter((r) => r.firsts + r.seconds + r.thirds > 0)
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
