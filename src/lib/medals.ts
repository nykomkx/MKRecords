// Rangs de circuit : comparés au temps de référence (record de France fixé par NYKOMKX).
// 8 rangs (Nicolas, 2026-12-06) : 4 métaux puis les 4 pierres précieuses.
// Diamant ≤ RECORD DU MONDE + 0,5 % (≈ top 10 mondial), Rubis + 1,25 % (l'ancien Diamant), Saphir + 2,5 % (l'ancien Or),
// Émeraude + 3,75 % (l'ancien Argent), Or + 5 % (l'ancien Bronze), Argent + 7,5 %, Bronze + 10 %, Cuivre = n'importe quel temps.
import { parseTime } from './rules'

export type MedalId = 'diamant' | 'rubis' | 'saphir' | 'emeraude' | 'or' | 'argent' | 'bronze' | 'cuivre'

export interface Medal {
  id: MedalId
  name: string
  /** Écart maximal avec le temps de référence, en %. */
  pct: number
  /** Valeur pour le classement des rangs. */
  value: number
  /** Jetons gagnées la première fois (un rang compte aussi pour ceux en dessous). */
  coins: number
  color: string
}

export const MEDALS: Medal[] = [
  // Diamant : pct compté à partir du RECORD DU MONDE (≈ top 10 mondial), les autres à partir du record de France.
  { id: 'diamant', name: 'Diamant', pct: 0.5, value: 10, coins: 150, color: '#5ccfff' },
  { id: 'rubis', name: 'Rubis', pct: 1.25, value: 8, coins: 100, color: '#e8164f' },
  { id: 'saphir', name: 'Saphir', pct: 2.5, value: 6, coins: 75, color: '#2f62ff' },
  { id: 'emeraude', name: 'Émeraude', pct: 3.75, value: 5, coins: 50, color: '#1fcf7e' },
  { id: 'or', name: 'Or', pct: 5, value: 4, coins: 30, color: '#ffc41f' },
  { id: 'argent', name: 'Argent', pct: 7.5, value: 3, coins: 20, color: '#a9b6cf' },
  { id: 'bronze', name: 'Bronze', pct: 10, value: 2, coins: 10, color: '#ff9a52' },
  { id: 'cuivre', name: 'Cuivre', pct: Infinity, value: 1, coins: 5, color: '#c9532e' },
]

/** Temps de référence par circuit (records de France confirmés par NYKOMKX le 2026-12-03). */
const REF_TEXT: Record<string, string> = {
  'mario-bros-circuit': '1:48.043',
  'crown-city': '2:04.537',
  'whistlestop-summit': '1:44.706',
  'dk-spaceport': '1:29.703',
  'desert-hills': '1:31.978',
  'shy-guy-bazaar': '1:50.559',
  'wario-stadium': '2:00.327',
  'airship-fortress': '1:54.903',
  'dk-pass': '1:59.185',
  'starview-peak': '2:09.543',
  'sky-high-sundae': '1:53.053',
  'wario-shipyard': '2:15.904',
  'koopa-troopa-beach': '1:26.531',
  'faraway-oasis': '1:56.290',
  'peach-stadium': '2:15.953',
  'peach-beach': '1:40.527',
  'salty-salty-speedway': '1:55.452',
  'dino-dino-jungle': '1:44.853',
  'great-block-ruins': '2:03.596',
  'cheep-cheep-falls': '1:54.941',
  'dandelion-depths': '2:18.670',
  'boo-cinema': '2:04.253',
  'dry-bones-burnout': '2:06.063',
  'moo-moo-meadows': '1:54.329',
  'choco-mountain': '2:00.711',
  'toads-factory': '1:51.585',
  'bowsers-castle': '2:10.978',
  'acorn-heights': '1:57.600',
  'mario-circuit': '1:02.978',
  'rainbow-road': '3:55.522',
  'snes-choco-island-1': '1:29.122',
  'snes-choco-island-2': '2:05.129',
  'snes-koopa-beach-1': '1:14.602',
  'snes-vanilla-lake-1': '1:22.959',
  'snes-mario-circuit-1': '1:15.727',
  'snes-mario-circuit-2': '1:40.809',
  'snes-mario-circuit-3': '1:54.109',
  'snes-ghost-valley-1': '1:43.167',
  'snes-ghost-valley-2': '1:36.086',
  'snes-ghost-valley-3': '2:14.718',
  'mario-bros-circuit-2': '2:42.654',
  'desert-hills-2': '1:29.972',
  'shy-guy-bazaar-2': '1:49.982',
  'wario-stadium-2': '2:04.678',
  'airship-fortress-2': '1:44.259',
  'dk-pass-2': '1:57.956',
  'koopa-troopa-beach-2': '1:27.115',
  'salty-salty-speedway-2': '2:15.596',
}

/** Records du monde (mkwrs.com/mkworld, relevés le 2026-12-06). Le Diamant se calcule à partir d'eux (Nicolas, 2026-12-06). */
const WR_TEXT: Record<string, string> = {
  'mario-bros-circuit': '1:47.342',
  'crown-city': '2:03.313',
  'whistlestop-summit': '1:43.390',
  'dk-spaceport': '1:28.227',
  'desert-hills': '1:30.249',
  'shy-guy-bazaar': '1:50.218',
  'wario-stadium': '1:59.598',
  'airship-fortress': '1:53.991',
  'dk-pass': '1:57.726',
  'starview-peak': '2:09.187',
  'sky-high-sundae': '1:52.514',
  'wario-shipyard': '2:15.904',
  'koopa-troopa-beach': '1:25.947',
  'faraway-oasis': '1:54.682',
  'peach-stadium': '2:13.613',
  'peach-beach': '1:39.804',
  'salty-salty-speedway': '1:54.094',
  'dino-dino-jungle': '1:44.105',
  'great-block-ruins': '2:01.530',
  'cheep-cheep-falls': '1:53.881',
  'dandelion-depths': '2:16.997',
  'boo-cinema': '2:03.689',
  'dry-bones-burnout': '2:05.288',
  'moo-moo-meadows': '1:53.159',
  'choco-mountain': '2:00.412',
  'toads-factory': '1:51.172',
  'bowsers-castle': '2:08.499',
  'acorn-heights': '1:56.808',
  'mario-circuit': '1:02.770',
  'rainbow-road': '3:52.710',
  'snes-choco-island-1': '1:29.122',
  'snes-choco-island-2': '2:02.453',
  'snes-koopa-beach-1': '1:13.891',
  'snes-vanilla-lake-1': '1:21.828',
  'snes-mario-circuit-1': '1:15.289',
  'snes-mario-circuit-2': '1:40.195',
  'snes-mario-circuit-3': '1:50.687',
  'snes-ghost-valley-1': '1:39.238',
  'snes-ghost-valley-2': '1:35.357',
  'snes-ghost-valley-3': '2:13.521',
  'mario-bros-circuit-2': '2:40.245',
  'desert-hills-2': '1:29.555',
  'shy-guy-bazaar-2': '1:49.318',
  'wario-stadium-2': '2:04.235',
  'airship-fortress-2': '1:43.697',
  'dk-pass-2': '1:56.960',
  'koopa-troopa-beach-2': '1:26.187',
  'salty-salty-speedway-2': '2:15.053',
}

export const WR_TIMES: Record<string, number> = Object.fromEntries(
  Object.entries(WR_TEXT).map(([id, t]) => [id, parseTime(t) ?? 0]),
)

/** Historique des records du monde (table wr_history) : pour chaque circuit, [date de début en ms, record]. */
const WR_HISTORY: Record<string, [number, number][]> = {}

/** Records du monde lus dans la base (mis à jour chaque nuit depuis mkwrs.com) : remplacent ceux écrits ci-dessus.
 *  Un record vide ou bizarre est ignoré : on garde l'ancien. */
export function setWorldRecords(rows: { id: string; wr_ms: number | null }[], history: { course_id: string; wr_ms: number; valid_from: string }[] = []): void {
  for (const r of rows) if (r.wr_ms && r.wr_ms > 30_000) WR_TIMES[r.id] = r.wr_ms
  for (const h of history) {
    if (!(h.wr_ms > 30_000)) continue
    const from = /infinity/i.test(h.valid_from) ? -Infinity : Date.parse(h.valid_from)
    ;(WR_HISTORY[h.course_id] ??= []).push([from, h.wr_ms])
  }
  for (const list of Object.values(WR_HISTORY)) list.sort((a, b) => a[0] - b[0])
}

/** Record du monde en vigueur à une date (sans date : le record actuel). */
export function wrAt(courseId: string, at?: string): number | undefined {
  const list = at ? WR_HISTORY[courseId] : undefined
  if (list?.length) {
    const t = Date.parse(at!)
    let wr: number | undefined
    for (const [from, ms] of list) if (from <= t) wr = ms
    if (wr) return wr
  }
  return WR_TIMES[courseId]
}

export const REF_TIMES: Record<string, number> = Object.fromEntries(
  Object.entries(REF_TEXT).map(([id, t]) => [id, parseTime(t) ?? 0]),
)

/** Temps le plus lent qui donne encore ce rang sur ce circuit (null pour le Cuivre).
 *  `at` : juger avec le record du monde en vigueur ce jour-là (jetons et exploits acquis pour toujours) ;
 *  sans `at` : le record actuel (rang affiché, qui peut redescendre quand un record du monde tombe). */
export function medalLimit(courseId: string, m: Medal, at?: string): number | null {
  const ref = m.id === 'diamant' ? wrAt(courseId, at) : REF_TIMES[courseId]
  if (!ref || m.pct === Infinity) return null
  return Math.floor(ref * (1 + m.pct / 100))
}

export function medalFor(courseId: string, timeMs: number, at?: string): Medal {
  if (!REF_TIMES[courseId]) return MEDALS[MEDALS.length - 1]
  return MEDALS.find((m) => { const lim = medalLimit(courseId, m, at); return lim === null || timeMs <= lim }) ?? MEDALS[MEDALS.length - 1]
}

/** Pour les EXPLOITS et les titres Champion/Divin/Intouchable, un n°1 ne compte comme record de France que s'il est
 *  au niveau de l'ancien Diamant (Nicolas, 2026-12-04), soit Rubis ou mieux depuis les 8 rangs (même temps).
 *  Les classements, eux, comptent tous les n°1. */
export const RECORD_PCT = 1.25
export function isRecord(e: { rank: number; courseId: string; timeMs: number }): boolean {
  return e.rank === 1 && medalFor(e.courseId, e.timeMs).pct <= RECORD_PCT
}

/** Jetons d'un temps : le 1er temps sur un circuit paie toujours ; les améliorations paient seulement 5 fois par jour,
 *  tous circuits confondus (Nicolas, 2026-12-04 : contre la triche au millième, sans limiter les temps postés). */
export const TIME_COINS = 15
export const PAID_IMPROVEMENTS = 5
/** Bonus de preuve (Nicolas, 2026-12-04), seulement sur un temps qui rapporte déjà (1er temps ou amélioration payée) :
 *  vidéo validée par le staff = 10 (elle remplace la photo), sinon photo = 5. */
export const VIDEO_COINS = 10
export const PHOTO_COINS = 5

/** Rangs nouvellement gagnés en passant de `before` (ou rien) à `after` : un rang compte aussi pour ceux en dessous. */
export function newMedals(after: Medal, before: Medal | null): Medal[] {
  return MEDALS.filter((m) => m.coins > 0 && m.pct >= after.pct && (!before || m.pct < before.pct)).reverse()
}

/** Détail des jetons gagnées pour un temps validé. */
export function coinLines(after: Medal, before: Medal | null, paidToday = 0, photo = false): [string, number][] {
  const time: [string, number] = !before
    ? ['Premier temps sur ce circuit', TIME_COINS]
    : paidToday < PAID_IMPROVEMENTS
      ? [`Amélioration (${paidToday + 1}/${PAID_IMPROVEMENTS} aujourd’hui)`, TIME_COINS]
      : [`Amélioration : les ${PAID_IMPROVEMENTS} du jour sont déjà payées`, 0]
  const proof: [string, number][] = photo && time[1] > 0 ? [['Photo de preuve', PHOTO_COINS]] : []
  return [time, ...proof, ...newMedals(after, before).map((m): [string, number] => [`Rang ${m.name}`, m.coins])]
}

/** Couleurs en relief de chaque rang (clair, milieu, sombre). */
export const MEDAL_SHADES: Record<MedalId, [string, string, string]> = {
  diamant: ['#ffffff', '#bff4ff', '#5ccfff'],
  rubis: ['#ffd0dc', '#e8164f', '#8a0026'],
  saphir: ['#cfdcff', '#2f62ff', '#0f2a99'],
  emeraude: ['#c9ffe4', '#1fcf7e', '#08754a'],
  or: ['#fff6c2', '#ffc41f', '#d99100'],
  argent: ['#ffffff', '#c8d2e6', '#8e9bb8'],
  bronze: ['#ffe0c4', '#ff9a52', '#c2611d'],
  cuivre: ['#ffc7b0', '#c9532e', '#7a2410'],
}

/** Jour (heure de Paris) d'un instant, pour compter les améliorations payées. */
export function parisDay(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' })
}

/** Jetons des temps validés : 1er temps par circuit (15), améliorations (15, 5 par jour), puis les rangs (une fois par circuit, en cascade).
 *  Même calcul que la fonction coin_balance de la base. */
export function timeCoins(times: { courseId: string; timeMs: number; createdAt: string; proofUrl?: string | null; videoUrl?: string | null; videoOk?: boolean; status?: string }[]): { coins: number; paidToday: number; pendingVideos: number } {
  const best = new Map<string, number>()
  const perDay = new Map<string, number>()
  let coins = 0
  let pendingVideos = 0
  for (const t of [...times].sort((x, y) => x.createdAt.localeCompare(y.createdAt))) {
    const prev = best.get(t.courseId)
    let paid = false
    if (prev === undefined) paid = true
    else if (t.timeMs < prev) {
      const d = parisDay(t.createdAt)
      const n = perDay.get(d) ?? 0
      if (n < PAID_IMPROVEMENTS) paid = true
      perDay.set(d, n + 1)
    }
    if (paid) {
      coins += TIME_COINS
      if (t.videoUrl && t.videoOk) coins += VIDEO_COINS
      else if (t.proofUrl) coins += PHOTO_COINS
      if (t.videoUrl && !t.videoOk && t.status !== 'rejected') pendingVideos += VIDEO_COINS
    }
    if (prev === undefined || t.timeMs < prev) best.set(t.courseId, t.timeMs)
  }
  for (const [courseId, ms] of best) coins += newMedals(medalFor(courseId, ms), null).reduce((a, m) => a + m.coins, 0)
  return { coins, pendingVideos, paidToday: Math.min(PAID_IMPROVEMENTS, perDay.get(parisDay(new Date().toISOString())) ?? 0) }
}

/** Jetons du jour : 10, et 50 de plus le 7e, 14e, 21e… jour de suite. */
export function dailyCoins(streak: number): number {
  return 10 + (streak > 0 && streak % 7 === 0 ? 50 : 0)
}
