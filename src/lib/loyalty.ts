/* Coffre de fidélité (Nicolas, 2026-12-05). La visite compte toute seule dès qu'on ouvre le site connecté ;
   les pièces du jour se récupèrent en touchant le coffre, le jour même (rien ne se cumule).
   10 pièces par jour, 50 de plus le 7e jour de suite (14e, 21e…), bonus aux paliers de jours de visite. */
import { dailyCoins } from './medals'

export interface Loyalty {
  /** Pièces du jour déjà récupérées ? */
  claimedToday: boolean
  /** Jours de visite de suite, aujourd'hui compris (la visite compte toute seule, coffre ouvert ou pas). */
  streak: number
  /** Nombre total de jours de visite (les trous ne comptent pas contre). */
  totalDays: number
}

/** Paliers du nombre total de jours, avec leur bonus (choisi par Nicolas, 2026-12-05). Même barème dans la base (claim_daily). */
export const MILESTONES: { days: number; coins: number }[] = [
  { days: 30, coins: 100 },
  { days: 100, coins: 250 },
  { days: 200, coins: 500 },
  { days: 365, coins: 1000 },
]

export function shiftDay(day: string, n: number): string {
  const d = new Date(day + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Série et total à partir des jours de visite (dates AAAA-MM-JJ, heure de Paris). Aujourd'hui compte comme visité. */
export function loyaltyFromDays(visits: string[], claimedToday: boolean, today: string): Loyalty {
  const set = new Set([...visits, today])
  let streak = 0
  for (let d = today; set.has(d); d = shiftDay(d, -1)) streak++
  return { claimedToday, streak, totalDays: set.size }
}

/** Pièces du coffre d'un jour : 10, + 50 le 7e jour de suite, + bonus de palier. Même calcul que claim_daily dans la base. */
export function chestCoins(streak: number, totalDays: number): number {
  return dailyCoins(streak) + (MILESTONES.find((m) => m.days === totalDays)?.coins ?? 0)
}

/** Position du jour dans la semaine de la frise (1 à 7). */
export const weekPos = (streak: number) => ((Math.max(streak, 1) - 1) % 7) + 1
