import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { COURSE_BY_ID, courseHue } from '../lib/courses'
import { flag, levelInfo } from '../lib/rules'
import type { Session } from '../lib/types'

/* ---------- Session ---------- */

interface SessionCtx {
  session: Session | null
  loading: boolean
  refresh: () => Promise<void>
}
const Ctx = createContext<SessionCtx>({ session: null, loading: true, refresh: async () => {} })

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const refresh = useCallback(async () => {
    setSession(await api.getSession())
    setLoading(false)
  }, [])
  useEffect(() => {
    refresh()
    return api.onAuthChange(() => void refresh())
  }, [refresh])
  return <Ctx.Provider value={{ session, loading, refresh }}>{children}</Ctx.Provider>
}

export const useSession = () => useContext(Ctx)

/* ---------- Chargement de données ---------- */

export function useData<T>(load: () => Promise<T>, deps: unknown[]): { data: T | null; error: string | null; reload: () => void } {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [n, setN] = useState(0)
  useEffect(() => {
    let alive = true
    setError(null)
    load()
      .then((d) => alive && setData(d))
      .catch((e: Error) => alive && setError(e.message))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n])
  return { data, error, reload: () => setN((x) => x + 1) }
}

export function Loading({ error }: { error?: string | null }) {
  if (error) return <p className="notice error">{error}</p>
  return <p className="loading">Chargement…</p>
}

/* ---------- Petits éléments d'affichage ---------- */

export function LevelChip({ xp }: { xp: number }) {
  const info = levelInfo(xp)
  return (
    <span className="level-chip" style={{ '--tier': info.tier.color } as React.CSSProperties} title={`${info.tier.name} · niveau ${info.level}`}>
      {info.level}
    </span>
  )
}

export function PlayerLink({ id, pseudo, country, xp }: { id: string; pseudo: string; country: string; xp?: number }) {
  return (
    <Link to={`/joueur/${id}`} className="player-link">
      <span className="flag" aria-hidden>
        {flag(country)}
      </span>
      <span className="pseudo">{pseudo}</span>
      {xp !== undefined && <LevelChip xp={xp} />}
    </Link>
  )
}

export function RankCell({ rank }: { rank: number }) {
  const cls = rank === 1 ? 'gold' : rank === 2 ? 'silver' : rank === 3 ? 'bronze' : rank <= 10 ? 'top10' : ''
  return <span className={`rank ${cls}`}>{rank}</span>
}

export function CourseThumb({ id, size = 'md' }: { id: string; size?: 'sm' | 'md' }) {
  const c = COURSE_BY_ID[id]
  const hue = courseHue(id)
  const initials = (c?.name ?? id)
    .replace(/[^A-Za-z0-9 ]/g, '')
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 3)
  return (
    <span className={`course-thumb ${size}`} style={{ '--h': hue } as React.CSSProperties} aria-hidden>
      {initials}
    </span>
  )
}

export function LevelBar({ xp }: { xp: number }) {
  const info = levelInfo(xp)
  return (
    <div className="level-bar" style={{ '--tier': info.tier.color } as React.CSSProperties}>
      <div className="level-bar-head">
        <span className="level-big">Niv. {info.level}</span>
        <span className="tier-name">{info.tier.name}</span>
      </div>
      <div className="bar">
        <div className="fill" style={{ width: `${info.progress * 100}%` }} />
      </div>
      <div className="level-bar-foot">
        {info.nextLevelXp === null ? 'Niveau maximum atteint' : `${(info.nextLevelXp - xp).toLocaleString('fr-FR')} XP avant le niveau ${info.level + 1}`}
      </div>
    </div>
  )
}
