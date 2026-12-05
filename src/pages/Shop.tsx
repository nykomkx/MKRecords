import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Banner } from '../components/Banner'
import { Coin, useSession, useWallet } from '../components/common'
import { api } from '../lib/api'
import { formatLeft, MIN_COURSES, PRICE, RARITY_LABEL, shopClock, shopItems, type BannerDef } from '../lib/banners'
import { Champi } from '../components/Secrets'
import { TitleShop } from '../components/TitleShop'
import { play } from '../lib/sound'

const nf = (n: number) => n.toLocaleString('fr-FR')
const RANK = { commun: 0, rare: 1, epique: 2, legendaire: 3, mythique: 4 } as const

export default function Shop() {
  const { session } = useSession()
  const { wallet } = useWallet()
  const [now, setNow] = useState(Date.now())
  const [tab, setTab] = useState<'banners' | 'titles'>(() => (location.hash.includes('titres') ? 'titles' : 'banners'))
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])
  const meId = session?.profile?.id
  useEffect(() => {
    if (meId) void api.trackEvent('shop_day')
  }, [meId])
  const { featured, slots, mythic } = shopItems(now)
  const clock = shopClock(now)

  return (
    <div className="shop">
      <div className="page-head shop-top">
        <div>
          <h1>Boutique <Champi spot="boutique" /></h1>
        </div>
        {wallet ? (
          <span className="wallet-big" title="Tes pièces">
            <Coin size={22} /> <span className="wnum">{nf(wallet.coins)} <small>pièces</small></span>
          </span>
        ) : (
          !session?.profile && <Link to="/connexion" className="btn btn-primary">Connecte-toi pour acheter</Link>
        )}
      </div>

      <div className="shop-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'banners'} onClick={() => setTab('banners')}>
          <span className="st-ico st-banner" aria-hidden />Bannières
        </button>
        <button role="tab" aria-selected={tab === 'titles'} onClick={() => setTab('titles')}>
          <span className="st-ico st-title" aria-hidden />Titres
        </button>
      </div>

      {tab === 'titles' ? <TitleShop now={now} /> : <>
      <div className="timers">
        {/* Une seule pastille quand tout change en même temps (Nicolas, 2026-12-04) */}
        {formatLeft(clock.leftDay) === formatLeft(clock.leftHalf) ? (
          <span>Nouvelle boutique dans <b>{formatLeft(clock.leftDay)}</b></span>
        ) : (<>
          <span>Nouvelles bannières dans <b>{formatLeft(clock.leftHalf)}</b></span>
          <span>Nouvelles vedettes dans <b>{formatLeft(clock.leftDay)}</b></span>
        </>)}
        {mythic && (
          <a className="myth-pill" href="#mythique" onClick={(e) => { e.preventDefault(); document.getElementById('mythique')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>
            ✦ Une mythique est en vente aujourd’hui ↓
          </a>
        )}
      </div>

      {/* Ordre de la page (Nicolas, 2026-12-04) : on monte en rareté en descendant, la mythique tout en bas. */}
      <h2 className="shop-title">En ce moment <small>communes et rares</small></h2>
      <div className="shop-grid">
        {[...slots].sort((x, y) => RANK[x.rar] - RANK[y.rar]).map((b) => (
          <ShopCard key={b.id} b={b} />
        ))}
      </div>

      <h2 className="shop-title">★ Vedettes du jour <small>épiques, et une légendaire un jour sur deux</small></h2>
      <div className="shop-feat">
        {[...featured].sort((x, y) => RANK[x.rar] - RANK[y.rar]).map((b) => (
          <ShopCard key={b.id} b={b} big />
        ))}
      </div>

      {mythic && (
        <>
          <h2 className="shop-title mythic-title" id="mythique">✦ Mythique du jour <small>rare : profites-en !</small></h2>
          <div className="shop-feat">
            <ShopCard b={mythic} big />
          </div>
        </>
      )}

      <div className="odds card">
        <b>Comment marche la boutique</b>
        <span>Les vedettes changent chaque matin à 8 h : 2 épiques chaque jour, une légendaire un jour sur deux. Les 4 autres cases changent à 8 h et à 15 h. C'est tiré au hasard, mais aucune bannière ne reste absente trop longtemps :</span>
        <span><i className="rar-dot commun" />Commune : <b>17 %</b> de chances à chaque changement, revient au plus tard en 10 jours</span>
        <span><i className="rar-dot rare" />Rare : <b>11 %</b> à chaque changement, au plus tard en 10 jours</span>
        <span><i className="rar-dot epique" />Épique : <b>17 %</b> par jour, au plus tard en 12 jours</span>
        <span><i className="rar-dot legendaire" />Légendaire : <b>12 %</b> par jour, au plus tard en 2 semaines</span>
        <span><i className="rar-dot mythique" />Mythique : une seule à la fois, environ <b>1 jour par semaine</b> (jamais plus de 12 jours sans). Chacune revient au plus tard en 1 mois</span>
        <span>Pas de vrai argent : les pièces se gagnent seulement en jouant. <Link to="/regles">Comment gagner des pièces</Link></span>
      </div>
      </>}
    </div>
  )
}

function ShopCard({ b, big = false }: { b: BannerDef; big?: boolean }) {
  const { session } = useSession()
  const { wallet, refreshWallet } = useWallet()
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const price = PRICE[b.rar]
  const owned = !!wallet?.owned.includes(b.id)
  const need = MIN_COURSES[b.rar]
  const locked = !!wallet && wallet.coursesPlayed < need
  const miss = wallet ? price - wallet.coins : 0

  async function buy() {
    setBusy(true)
    setError(null)
    try {
      await api.buyBanner(b.id)
      play('buy')
      await refreshWallet()
      setConfirm(false)
    } catch (e) {
      play('nope')
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className={`shop-card r-${b.rar} ${big ? 'featured' : ''} ${owned ? 'owned' : ''}`}>
      {session?.profile && <span className={`own-tag ${owned ? 'yes' : 'no'}`}>{owned ? '✓ Possédée' : 'Nouveau'}</span>}
      <Banner id={b.id} />
      {/* Prix en petite pastille à droite du nom (Nicolas, 2026-12-04) : plus discret que le gros bouton d'avant. */}
      <h3 className="shop-h">{b.name}</h3>
      <div className="shop-info">
        <span className={`rar-chip r-${b.rar}`}>{RARITY_LABEL[b.rar]}</span>
        {owned ? (
          <Link to="/collection" className="shop-owned">Dans tes bannières</Link>
        ) : !session?.profile ? (
          <span className="price-pill"><Coin size={14} /> {nf(price)}</span>
        ) : (
          <button className={`price-pill buy-pill ${miss > 0 || locked ? 'poor' : ''}${confirm ? ' on' : ''}`} disabled={miss > 0 || locked} onClick={() => setConfirm((c) => !c)}
            title={locked ? `Il faut un temps sur ${need} circuits` : miss > 0 ? `Il te manque ${nf(miss)} pièces` : 'Acheter'}>
            {locked ? '🔒' : <Coin size={14} />} {nf(price)}
          </button>
        )}
      </div>
      {need > 0 && !owned && (
        <p className={`cond ${locked ? 'locked' : 'ok'}`}>
          {locked ? '🔒' : '✓'} Un temps sur {need === 48 ? 'les 48' : need} circuits{wallet ? ` (toi : ${wallet.coursesPlayed})` : ''}
        </p>
      )}
      {!owned && session?.profile && miss > 0 && <p className="miss">Il te manque {nf(miss)} pièces</p>}
      {error && <p className="miss">{error}</p>}
      {confirm && !owned && (
        <div className="confirm shop-confirm">
          <button className="buy" disabled={busy} onClick={buy}>{busy ? '…' : `Acheter pour ${nf(price)}`}</button>
          <button className="btn btn-ghost" onClick={() => setConfirm(false)}>Annuler</button>
        </div>
      )}
    </article>
  )
}
