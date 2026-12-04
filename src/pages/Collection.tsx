import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Banner } from '../components/Banner'
import { Coin, Loading, useSession, useWallet } from '../components/common'
import { api } from '../lib/api'
import { BANNERS, RARITY_LABEL } from '../lib/banners'
import { Champi } from '../components/Secrets'

// Familles rangées de la plus commune à la plus rare (commune → mythique).
const RANK = { commun: 0, rare: 1, epique: 2, legendaire: 3, mythique: 4 }
const CATS = [...new Set(BANNERS.map((b) => b.cat))].sort(
  (a, b) => RANK[BANNERS.find((x) => x.cat === a)!.rar] - RANK[BANNERS.find((x) => x.cat === b)!.rar],
)

export default function Collection() {
  const { session, loading } = useSession()
  const { wallet, refreshWallet } = useWallet()
  const [error, setError] = useState<string | null>(null)
  if (loading) return <Loading />
  if (!session) return <Navigate to="/connexion" replace />
  if (!session.profile) return <Navigate to="/bienvenue" replace />
  if (!wallet) return <Loading />

  async function equip(id: string) {
    setError(null)
    try {
      await api.equipBanner(id)
      await refreshWallet()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <>
      <div className="page-head shop-top">
        <div>
          <h1>Ma collection <Champi spot="collection" /></h1>
          <p className="lead">
            {wallet.owned.length} bannière{wallet.owned.length > 1 ? 's' : ''} sur {BANNERS.length}. Touche une bannière que tu as pour la mettre sur ton profil.
          </p>
        </div>
        <Link to="/boutique" className="wallet-big"><Coin size={22} /> <span className="wnum">{wallet.coins.toLocaleString('fr-FR')} <small>pièces</small></span></Link>
      </div>
      <div className="equipped card">
        <Banner id={wallet.equipped} className="big" />
        <div className="equipped-name">
          <span className="muted small">Sur ton profil</span>
          <b>{BANNERS.find((b) => b.id === wallet.equipped)?.name}</b>
          <Link to={`/joueur/${session.profile.id}`} className="pill">Voir mon profil</Link>
        </div>
      </div>
      {error && <p className="notice error">{error}</p>}
      {CATS.map((cat) => (
        <section key={cat}>
          <h2 className="shop-title">
            {cat} <span className={`rar-chip r-${BANNERS.find((b) => b.cat === cat)!.rar}`}>{RARITY_LABEL[BANNERS.find((b) => b.cat === cat)!.rar]}</span>
          </h2>
          <div className="collection-grid">
            {BANNERS.filter((b) => b.cat === cat).map((b) => {
              const own = wallet.owned.includes(b.id)
              const on = wallet.equipped === b.id
              return (
                <button key={b.id} className={`coll-card ${own ? 'own' : 'missing'} ${on ? 'on' : ''}`} disabled={!own || on} onClick={() => equip(b.id)}>
                  {own ? <Banner id={b.id} /> : <div className={`bn-hidden r-${b.rar}`} aria-hidden><span>?</span></div>}
                  <span className="coll-name">{b.name}</span>
                  <span className={`rar-chip r-${b.rar}`}>{RARITY_LABEL[b.rar]}</span>
                  {on ? <span className="coll-state on">✓ Sur ton profil</span> : own ? <span className="coll-state">Mettre</span> : <span className="coll-state">🔒 À la boutique</span>}
                </button>
              )
            })}
          </div>
        </section>
      ))}
    </>
  )
}
