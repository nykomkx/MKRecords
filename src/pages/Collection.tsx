import { Fragment, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Banner } from '../components/Banner'
import { Loading, useSession, useWallet } from '../components/common'
import { api } from '../lib/api'
import { BANNERS, RARITY_LABEL } from '../lib/banners'
import { Champi } from '../components/Secrets'
import { play } from '../lib/sound'

// Raretés de la plus rare à la plus commune, comme les onglets Titres et Exploits (Nicolas, 2026-12-06).
const RARS = (['mythique', 'legendaire', 'epique', 'rare', 'commun'] as const).filter((r) => BANNERS.some((b) => b.rar === r))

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
  // Chaque rareté est fermée et se déplie en la touchant, comme les titres (Nicolas, 2026-12-06).
  const [open, setOpen] = useState<Set<string>>(new Set())
  const toggle = (r: string) => setOpen((o) => { const n = new Set(o); if (n.has(r)) n.delete(r); else n.add(r); return n })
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
      <p className="muted small">Touche une rareté pour voir ses bannières, puis une bannière que tu as pour l’équiper. Les autres s’achètent en <Link to="/boutique">boutique</Link>. <Champi spot="collection" /></p>
      {error && <p className="notice error">{error}</p>}
      {RARS.map((r) => {
        const list = BANNERS.filter((b) => b.rar === r)
        const n = list.filter((b) => wallet.owned.includes(b.id)).length
        const isOpen = open.has(r)
        const cats = [...new Set(list.map((b) => b.cat))]
        return (
          <section key={r} className={`trophy-group tr-rar${isOpen ? ' open' : ''}`}>
            <button type="button" className="tr-rar-head" aria-expanded={isOpen} onClick={() => toggle(r)}>
              <span className={`rar-chip r-${r}`}>{RARITY_LABEL[r]}s</span>
              <span className="muted small">{n}/{list.length}</span>
              <span className="tr-chev" aria-hidden>▾</span>
            </button>
            {isOpen && cats.map((cat) => (
              <Fragment key={cat}>
                {cats.length > 1 && <p className="title-sub muted small">{cat}</p>}
                <div className="collection-grid">
                  {list.filter((b) => b.cat === cat).map((b) => {
                    const own = wallet.owned.includes(b.id)
                    const on = wallet.equipped === b.id
                    return (
                      <button key={b.id} className={`coll-card ${own ? 'own' : 'missing'} ${on ? 'on' : ''}`} disabled={!own || on} onClick={() => equip(b.id)}>
                        {own ? <Banner id={b.id} /> : <div className={`bn-hidden r-${b.rar}`} aria-hidden><span>?</span></div>}
                        <span className="coll-name">{b.name}</span>
                        {on ? <span className="coll-state on">✓ Équipée</span> : own ? <span className="coll-state">Équiper</span> : <span className="coll-state">🔒 À la boutique</span>}
                      </button>
                    )
                  })}
                </div>
              </Fragment>
            ))}
          </section>
        )
      })}
    </div>
  )
}
