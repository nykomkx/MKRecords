import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Banner } from '../components/Banner'
import { Coin, showProfileWave, useSession, useWallet } from '../components/common'
import { api } from '../lib/api'
import { MIN_COURSES, PRICE, RARITY_LABEL, VIEW_COURSES, shopClock, shopItems, type BannerDef } from '../lib/banners'
import { Champi } from '../components/Secrets'
import { Timer, TitleShop } from '../components/TitleShop'
import { play } from '../lib/sound'
import { CosmeticShop } from '../components/CosmeticShop'

const nf = (n: number) => n.toLocaleString('fr-FR')
const RANK = { commun: 0, rare: 1, epique: 2, legendaire: 3, mythique: 4, celeste: 5 } as const
const SECTIONS = [
  { rar: 'commun', title: 'Commun', cls: '' },
  { rar: 'rare', title: 'Rare', cls: '' },
  { rar: 'epique', title: 'Épique', cls: '' },
  { rar: 'legendaire', title: 'Légendaire', cls: '' },
  { rar: 'mythique', title: '✦ Mythique', cls: 'mythic-title' },
  { rar: 'celeste', title: '✧ Céleste', cls: 'celest-title' },
] as const

export default function Shop() {
  const { session } = useSession()
  const { wallet } = useWallet()
  const [now, setNow] = useState(Date.now())
  const [tab, setTab] = useState<'banners' | 'titles' | 'pseudo' | 'cadre'>(() =>
    location.hash.includes('titres') ? 'titles' : location.hash.includes('pseudos') ? 'pseudo' : location.hash.includes('cadres') ? 'cadre' : 'banners')
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])
  const meId = session?.profile?.id
  useEffect(() => {
    if (meId) void api.trackEvent('shop_day')
  }, [meId])
  const { featured, slots, mythic, celeste } = shopItems(now)
  const clock = shopClock(now)
  const all = [...slots, ...featured, ...(mythic ? [mythic] : []), ...(celeste ? [celeste] : [])]
  const firstSec = SECTIONS.findIndex((s) => all.some((b) => b.rar === s.rar))

  return (
    <div className="shop">
      <div className="page-head shop-top">
        <div>
          <h1>Boutique <Champi spot="boutique" /></h1>
        </div>
        {wallet ? (
          <span className="wallet-big" title="Tes jetons">
            <Coin size={18} /> <span className="wnum">{nf(wallet.coins)}</span>
          </span>
        ) : (
          !session?.profile && <Link to="/connexion" className="btn btn-primary">Connecte-toi pour acheter</Link>
        )}
      </div>

      <div className="shop-tabs four" role="tablist">
        <button role="tab" aria-selected={tab === 'banners'} onClick={() => setTab('banners')}>
          <span className="st-ico st-banner" aria-hidden />Bannières
        </button>
        <button role="tab" aria-selected={tab === 'titles'} onClick={() => setTab('titles')}>
          <span className="st-ico st-title" aria-hidden />Titres
        </button>
        <button role="tab" aria-selected={tab === 'pseudo'} onClick={() => setTab('pseudo')}>
          <span className="st-ico st-pseudo" aria-hidden />Pseudos
        </button>
        <button role="tab" aria-selected={tab === 'cadre'} onClick={() => setTab('cadre')}>
          <span className="st-ico st-cadre" aria-hidden />Cadres
        </button>
      </div>

      {tab === 'titles' ? <TitleShop now={now} /> : tab === 'pseudo' || tab === 'cadre' ? <CosmeticShop kind={tab} /> : <>
      {/* Une section par rareté, de Commun en haut à Céleste en bas (Nicolas, 2026-12-06). */}
      {SECTIONS.map(({ rar, title, cls }, i) => {
        const list = all.filter((b) => b.rar === rar)
        if (!list.length) return null
        const big = RANK[rar] >= RANK.epique
        return (
          <section key={rar} id={rar}>
            <h2 className={`shop-title sec-title r-${rar} ${cls}`}>{title}{i === firstSec && <Timer ms={clock.left} />}</h2>
            <div className={big ? 'shop-feat' : 'shop-grid'}>
              {list.map((b) => <ShopCard key={b.id} b={b} big={big} />)}
            </div>
          </section>
        )
      })}
      </>}
    </div>
  )
}

function ShopCard({ b, big = false }: { b: BannerDef; big?: boolean }) {
  const { session } = useSession()
  const navigate = useNavigate()
  const { wallet, refreshWallet } = useWallet()
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [justBought, setJustBought] = useState(false)
  const [equipped, setEquipped] = useState(false)
  const price = PRICE[b.rar]
  const owned = !!wallet?.owned.includes(b.id)
  const need = MIN_COURSES[b.rar]
  const locked = !!wallet && wallet.coursesPlayed < need
  const miss = wallet ? price - wallet.coins : 0
  // Bannière encore « ? » tant qu'on n'a pas assez de circuits (Nicolas, 2026-12-06).
  const played = wallet?.coursesPlayed ?? 0
  const view = VIEW_COURSES[b.rar]
  const hidden = !owned && played < view

  async function buy() {
    setBusy(true)
    setError(null)
    try {
      await api.buyBanner(b.id)
      play('buy')
      await refreshWallet()
      setConfirm(false)
      setJustBought(true)
      showProfileWave()
    } catch (e) {
      play('nope')
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function equipNow() {
    setError(null)
    try {
      await api.equipBanner(b.id)
      play('banner')
      await refreshWallet()
      setEquipped(true)
      if (session?.profile) navigate(`/joueur/${session.profile.id}`)
    } catch (e) {
      play('nope')
      setError((e as Error).message)
    }
  }

  return (
    <article className={`shop-card r-${b.rar} ${big ? 'featured' : ''} ${owned ? 'owned' : ''}`}>
      {session?.profile && <span className={`own-tag ${owned ? 'yes' : 'no'}`}>{owned ? '✓ Possédée' : 'Nouveau'}</span>}
      {/* Style « carte à collectionner » (Nicolas, 2026-12-05) : nom écrit sur la bannière, cadre à la couleur de la rareté. */}
      <div className="sc-art">
        {hidden ? (
          <div className={`bn bn-mystery r-${b.rar}`} aria-label="Bannière mystère"><i /><span className="q">?</span></div>
        ) : (
          <Banner id={b.id} />
        )}
        <h3 className="shop-h">{hidden ? 'Bannière mystère' : b.name}</h3>
      </div>
      <div className="shop-info">
        <span className={`rar-chip r-${b.rar}`}>{RARITY_LABEL[b.rar]}</span>
        {owned ? (
          <Link to="/collection" className="shop-owned">Dans tes bannières</Link>
        ) : !session?.profile ? (
          <span className="price-pill"><Coin size={14} /> {nf(price)}</span>
        ) : (
          <button className={`price-pill buy-pill ${miss > 0 || locked ? 'poor' : ''}${confirm ? ' on' : ''}`} disabled={miss > 0 || locked} onClick={() => setConfirm((c) => !c)}
            title={locked ? `Il faut un temps sur ${need} circuits` : miss > 0 ? `Il te manque ${nf(miss)} jetons` : 'Acheter'}>
            {locked ? '🔒' : <Coin size={14} />} {nf(price)}
          </button>
        )}
      </div>
      {hidden && (
        <p className="cond locked mystery-cond">
          🔒 Poste un temps sur {view} circuit{view > 1 ? 's' : ''} pour la découvrir{session?.profile ? ` (toi : ${played})` : ''}
        </p>
      )}
      {!hidden && need > 0 && !owned && locked && (
        <p className={`cond ${locked ? 'locked' : 'ok'}`}>
          {locked ? '🔒' : '✓'} Un temps sur {need === 48 ? 'les 48' : need} circuits{wallet ? ` (toi : ${wallet.coursesPlayed})` : ''}
        </p>
      )}
      {!owned && session?.profile && miss > 0 && <p className="miss">Il te manque {nf(miss)} jetons</p>}
      {error && <p className="miss">{error}</p>}
      {justBought && owned && (
        <div className="equip-now">
          {equipped ? <span className="equip-done">✓ Équipée</span> : <button className="equip-btn" onClick={equipNow}>Équiper<span className="eq-long"> maintenant</span></button>}
        </div>
      )}
      {confirm && !owned && (
        <div className="confirm shop-confirm">
          <button className="buy" disabled={busy} onClick={buy}>{busy ? '…' : <>Acheter <Coin size={14} /> {nf(price)}</>}</button>
          <button className="btn btn-ghost" onClick={() => setConfirm(false)}>Annuler</button>
        </div>
      )}
    </article>
  )
}

