import { Fragment, useState, type ReactNode } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Banner } from '../components/Banner'
import { Loading, useSession, useWallet } from '../components/common'
import { CosPreview } from '../components/CosmeticShop'
import { refreshStyles } from '../components/Styled'
import { COS_LABEL, COSMETICS, type CosKind } from '../lib/cosmetics'
import { api } from '../lib/api'
import { BANNERS, RARITY_LABEL } from '../lib/banners'
import { Champi } from '../components/Secrets'
import { play } from '../lib/sound'

// Raretés de la plus rare à la plus commune, comme les onglets Titres et Exploits (Nicolas, 2026-12-06).
const RARS = (['celeste', 'mythique', 'legendaire', 'epique', 'rare', 'commun'] as const).filter((r) => BANNERS.some((b) => b.rar === r))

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

/* Onglet « Collection » du profil : bannières, couleurs de pseudo et cadres (Nicolas, 2026-12-06). */
export type CollKind = 'banniere' | CosKind | 'titre'

export function MyCollection({ kind, setKind, titles }: { kind: CollKind; setKind: (k: CollKind) => void; titles: ReactNode }) {
  return (
    <>
      <div className="coll-switch" role="group" aria-label="Que veux-tu équiper ?">
        <button aria-pressed={kind === 'banniere'} onClick={() => setKind('banniere')}>Bannières</button>
        <button aria-pressed={kind === 'titre'} onClick={() => setKind('titre')}>Titres</button>
        <button aria-pressed={kind === 'pseudo'} onClick={() => setKind('pseudo')}>Couleurs de pseudo</button>
        <button aria-pressed={kind === 'cadre'} onClick={() => setKind('cadre')}>Cadres de photo</button>
      </div>
      {kind === 'banniere' ? <BannerCollection /> : kind === 'titre' ? titles : <CosmeticCollection kind={kind} />}
    </>
  )
}

export const COS_RAR_LABEL = { commun: 'Commun', rare: 'Rare', epique: 'Épique', legendaire: 'Légendaire', mythique: 'Mythique', celeste: 'Céleste' } as const
const COS_RARS = ['celeste', 'mythique', 'legendaire', 'epique', 'rare', 'commun'] as const

function CosmeticCollection({ kind }: { kind: CosKind }) {
  const { wallet, refreshWallet } = useWallet()
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<Set<string>>(new Set())
  const toggle = (r: string) => setOpen((o) => { const n = new Set(o); if (n.has(r)) n.delete(r); else n.add(r); return n })
  if (!wallet) return <Loading />
  const owned = wallet.cosmetics ?? []
  const current = kind === 'pseudo' ? wallet.nameStyle : wallet.frameStyle

  async function equip(id: string | null) {
    setError(null)
    try {
      await api.equipCosmetic(kind, id)
      play(id ? 'title' : 'remove')
      await refreshWallet()
      void refreshStyles()
    } catch (e) {
      play('nope')
      setError((e as Error).message)
    }
  }

  return (
    <div className="trophy-list">
      <p className="muted small">
        Touche une rareté, puis {kind === 'pseudo' ? 'une couleur' : 'un cadre'} que tu as pour l’équiper. Les autres s’achètent en <Link to={`/boutique#${kind === 'pseudo' ? 'pseudos' : 'cadres'}`}>boutique</Link>.
        {current && <> <button className="btn btn-ghost" onClick={() => equip(null)}>Retirer {kind === 'pseudo' ? 'ma couleur' : 'mon cadre'}</button></>}
      </p>
      {error && <p className="notice error">{error}</p>}
      {COS_RARS.map((r) => {
        const list = COSMETICS.filter((c) => c.kind === kind && c.rar === r)
        if (!list.length) return null
        const n = list.filter((c) => owned.includes(c.id)).length
        const isOpen = open.has(r)
        return (
          <section key={r} className={`trophy-group tr-rar${isOpen ? ' open' : ''}`}>
            <button type="button" className="tr-rar-head" aria-expanded={isOpen} onClick={() => toggle(r)}>
              <span className={`rar-chip r-${r}`}>{COS_RAR_LABEL[r]}</span>
              <span className="muted small">{n}/{list.length}</span>
              <span className="tr-chev" aria-hidden>▾</span>
            </button>
            {isOpen && (
              <div className="cos-grid">
                {list.map((c) => {
                  const own = owned.includes(c.id)
                  const on = current === c.id
                  return (
                    <article key={c.id} className={`cos-card r-${c.rar}${on ? ' on' : ''}`}>
                      <CosPreview c={c} hidden={!own} />
                      <div className="cos-head"><h3>{own ? c.name : COS_LABEL[kind].one}</h3></div>
                      <span className="cos-state">{on ? '✓ Équipé' : own ? 'Équiper' : '🔒 À la boutique'}</span>
                      {own && !on && <button className="coll-pick" aria-label={`Équiper ${c.name}`} onClick={() => equip(c.id)} />}
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
