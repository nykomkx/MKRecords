import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { Pseudo, usePlayerStyle } from './Styled'
import { COURSE_BY_ID, GROUP_COLORS } from '../lib/courses'
import { levelInfo } from '../lib/rules'
import type { DailyResult, Loyalty, Session, Wallet } from '../lib/types'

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

/* ---------- Porte-monnaie ---------- */

interface WalletCtx {
  wallet: Wallet | null
  refreshWallet: () => Promise<void>
  /** Coffre de fidélité : où en est le joueur (null si pas connecté). */
  loyalty: Loyalty | null
  /** Récupérer les jetons du jour (clic sur le coffre). */
  claimDaily: () => Promise<DailyResult | null>
}
const WCtx = createContext<WalletCtx>({ wallet: null, refreshWallet: async () => {}, loyalty: null, claimDaily: async () => null })

export function WalletProvider({ children }: { children: ReactNode }) {
  const { session } = useSession()
  const [wallet, setWallet] = useState<Wallet | null>(null)
  const [loyalty, setLoyalty] = useState<Loyalty | null>(null)
  const hasProfile = !!session?.profile
  const refreshWallet = useCallback(async () => {
    setWallet(hasProfile ? await api.getWallet().catch(() => null) : null)
  }, [hasProfile])
  const refreshLoyalty = useCallback(async () => {
    setLoyalty(hasProfile ? await api.getLoyalty().catch(() => null) : null)
  }, [hasProfile])
  // Les jetons du jour ne sont plus donnés tout seuls à l'ouverture : il faut toucher le coffre (Nicolas, 2026-12-05).
  useEffect(() => {
    void refreshWallet()
    void refreshLoyalty()
  }, [refreshWallet, refreshLoyalty])
  // Le site resté ouvert après minuit : le coffre se rallume quand on revient sur l'onglet.
  useEffect(() => {
    const onShow = () => document.visibilityState === 'visible' && void refreshLoyalty()
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [refreshLoyalty])
  const claimDaily = useCallback(async () => {
    const d = await api.claimDaily()
    await Promise.all([refreshWallet(), refreshLoyalty()])
    return d
  }, [refreshWallet, refreshLoyalty])
  return <WCtx.Provider value={{ wallet, refreshWallet, loyalty, claimDaily }}>{children}</WCtx.Provider>
}

export const useWallet = () => useContext(WCtx)

export function Coin({ size = 16 }: { size?: number }) {
  return <span className="coin" style={{ width: size, height: size }} aria-hidden />
}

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
  const st = usePlayerStyle(id)
  return (
    <Link to={`/joueur/${id}`} className="player-link">
      <Pseudo style={st.n} text={pseudo} className="pseudo" title={pseudo} />
      {xp !== undefined && <LevelChip xp={xp} />}
    </Link>
  )
}

export function RankCell({ rank }: { rank: number }) {
  const cls = rank === 1 ? 'gold' : rank === 2 ? 'silver' : rank === 3 ? 'bronze' : rank <= 10 ? 'top10' : ''
  return <span className={`rank ${cls}`}>{rank}</span>
}

/** Petit trait à la couleur de la coupe (pas d'icône, pas d'image du jeu). */
export function CourseThumb({ id, size = 'md' }: { id: string; size?: 'sm' | 'md' }) {
  const c = COURSE_BY_ID[id]
  const [c1, c2] = (c && GROUP_COLORS[c.cup]) || ['#8a93a3', '#c8d2e6']
  return <span className={`course-bar ${size}`} style={{ background: `linear-gradient(180deg, ${c1}, ${c2})` }} aria-hidden />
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

/** Après un achat : une vague lumineuse passe sur la pastille de profil du haut, pour montrer où équiper ses achats (Nicolas, 2026-12-05). */
export function showProfileWave() {
  window.dispatchEvent(new Event('mk-profile-wave'))
}
