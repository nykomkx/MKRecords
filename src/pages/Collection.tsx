import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Banner } from '../components/Banner'
import { Loading, useSession, useWallet } from '../components/common'
import { api } from '../lib/api'
import { BANNERS, RARITY_LABEL } from '../lib/banners'
import { Champi } from '../components/Secrets'
import { play } from '../lib/sound'

// Familles rangées de la plus commune à la plus rare (commune → mythique).
const RANK = { commun: 0, rare: 1, epique: 2, legendaire: 3, mythique: 4 }
const CATS = [...new Set(BANNERS.map((b) => b.cat))].sort(
  (a, b) => RANK[BANNERS.find((x) => x.cat === a)!.rar] - RANK[BANNERS.find((x) => x.cat === b)!.rar],
)

/* Bannières : onglet du profil du joueur (Nicolas, 2026-12-04). L'ancienne page /collection y renvoie. */
export default function Collection() {
  const { session, loading } = useSession()
  if (loading) return <Loading />
  if (!session) return <Navigate to="/connexion" replace />
  if (!session.profile) return <Navigate to="/bienvenue" replace />
  return <Navigate to={`/joueur/${session.profile.id}?onglet=bannieres`} replace />
}

export function BannerCollection() {
  const { wallet, refreshWallet } = useWallet()
  const [error, setError] = useState<string | null>(null)
  if (!wallet) return <Loading />

  async function equip(id: string) {
    setError(null)
    try {
      await api.equipBanner(id)
      play('banner')
      await refreshWallet()
    } catch (e) {
      play('nope')
      setError((e as Error).message)
    }
  }

  return (
    <div className="trophy-list">
      <p className="muted small">Touche une bannière que tu as pour l’équiper. Les autres s’achètent en <Link to="/boutique">boutique</Link>. <Champi spot="collection" /></p>
      {error && <p className="notice error">{error}</p>}
      {CATS.map((cat) => (
        <section key={cat} className="trophy-group">
          <h3>
            {cat} <span className={`rar-chip r-${BANNERS.find((b) => b.cat === cat)!.rar}`}>{RARITY_LABEL[BANNERS.find((b) => b.cat === cat)!.rar]}</span>
          </h3>
          <div className="collection-grid">
            {BANNERS.filter((b) => b.cat === cat).map((b) => {
              const own = wallet.owned.includes(b.id)
              const on = wallet.equipped === b.id
              return (
                <button key={b.id} className={`coll-card ${own ? 'own' : 'missing'} ${on ? 'on' : ''}`} disabled={!own || on} onClick={() => equip(b.id)}>
                  {own ? <Banner id={b.id} /> : <div className={`bn-hidden r-${b.rar}`} aria-hidden><span>?</span></div>}
                  <span className="coll-name">{b.name}</span>
                  <span className={`rar-chip r-${b.rar}`}>{RARITY_LABEL[b.rar]}</span>
                  {on ? <span className="coll-state on">✓ Équipée</span> : own ? <span className="coll-state">Équiper</span> : <span className="coll-state">🔒 À la boutique</span>}
                </button>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
