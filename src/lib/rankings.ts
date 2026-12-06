// Les trois classements généraux, calculés à partir des classements par circuit.
import { COURSES } from './courses'
import { MEDALS, medalFor } from './medals'
import type { CourseEntry } from './types'

export type RankingKind = 'temps' | 'records' | 'medailles'

export const RANKING_KINDS: { id: RankingKind; label: string; help: string }[] = [
  // Ordre voulu par Nicolas (2026-12-06) : Rangs, Records, Temps total.
  {
    id: 'medailles',
    label: 'Rangs',
    help: 'Ton meilleur rang sur chaque circuit rapporte des points : Diamant 10, Rubis 8, Saphir 6, Émeraude 5, Or 4, Argent 3, Bronze 2, Cuivre 1. À égalité, on regarde le nombre de Diamant, puis de Rubis, et ainsi de suite.',
  },
  {
    id: 'records',
    label: 'Records',
    help: "Le nombre de circuits où tu es n°1. À égalité, on compare les 2e puis les 3e places.",
  },
  {
    id: 'temps',
    label: 'Temps total',
    help: "La somme de tes meilleurs temps sur les 48 circuits. Pour y apparaître, il faut avoir posté un temps sur chacun des 48 circuits.",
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
  /** Nombre de rangs de chaque sorte, dans l'ordre de MEDALS (Diamant d'abord). */
  medalCounts: number[]
  medalScore: number
}

export function computeRankings(entries: CourseEntry[]): Record<RankingKind, GeneralRow[]> {
  const rows = new Map<string, GeneralRow & { times: Map<string, number> }>()
  for (const e of entries) {
    let r = rows.get(e.playerId)
    if (!r) {
      r = { playerId: e.playerId, pseudo: e.pseudo, country: e.country, peakXp: e.peakXp, position: 0, coursesPlayed: 0, totalMs: 0, firsts: 0, seconds: 0, thirds: 0, top10s: 0, medalCounts: MEDALS.map(() => 0), medalScore: 0, times: new Map() }
      rows.set(e.playerId, r)
    }
    r.times.set(e.courseId, e.timeMs)
    r.coursesPlayed++
    const medal = medalFor(e.courseId, e.timeMs)
    r.medalScore += medal.value
    r.medalCounts[MEDALS.indexOf(medal)]++
    if (e.rank === 1) r.firsts++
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
    .sort((a, b) => b.medalScore - a.medalScore || cmpCounts(a, b))

  return {
    temps: rank(byTime, (a, b) => a.totalMs === b.totalMs),
    records: rank(byRecords, (a, b) => a.firsts === b.firsts && a.seconds === b.seconds && a.thirds === b.thirds),
    medailles: rank(byMedals, (a, b) => a.medalScore === b.medalScore && cmpCounts(a, b) === 0),
  }
}

/** Égalité au classement des rangs : le plus de Diamant, puis de Rubis, et ainsi de suite. */
function cmpCounts(a: GeneralRow, b: GeneralRow): number {
  for (let i = 0; i < MEDALS.length; i++) if (a.medalCounts[i] !== b.medalCounts[i]) return b.medalCounts[i] - a.medalCounts[i]
  return 0
}

/** 7_512_345 ms -> "2:05:12.345" */
export function formatTotal(ms: number): string {
  const h = Math.floor(ms / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  const s = Math.floor((ms % 60000) / 1000)
  const mil = ms % 1000
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(mil).padStart(3, '0')}`
}
