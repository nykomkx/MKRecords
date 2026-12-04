import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Coin, useSession, useWallet } from './common'
import { api } from '../lib/api'
import { formatLeft, shopClock, TITLE_PRICE, titleSlots } from '../lib/banners'
import { COURSE_BY_ID, courseGroups, GROUP_COLORS, RECORD_TITLES, type Course } from '../lib/courses'

/* Coin « Titres de circuit » de la boutique (Nicolas, 2026-12-04) :
   poster un temps sur un circuit débloque son titre, qu'on achète ensuite avec des pièces.
   4 titres à la fois, les mêmes pour tous, renouvelés à 8 h et 20 h (titleSlots). */

export function TitleShop({ now }: { now: number }) {
  const { session } = useSession()
  const { wallet } = useWallet()
  const played = new Set(wallet?.played ?? [])
  const owned = new Set(wallet?.titles ?? [])
  const slots = titleSlots(now).map((id) => COURSE_BY_ID[id])
  const left = shopClock(now).leftHalf

  return (
    <div className="tshop">
      <div className="tshop-intro">
        <div>
          <b>Un titre pour chaque circuit</b>
          <span>Poste un temps sur un circuit pour débloquer son titre, puis achète-le <b className="nowrap"><Coin size={14} /> {TITLE_PRICE}</b> quand il passe en boutique. Il s’affiche sous ton pseudo, sur ta bannière.</span>
        </div>
        {session?.profile && (
          <div className="tshop-count">
            <b>{owned.size}<i>/48</i></b>
            <span>titres</span>
          </div>
        )}
      </div>

      <div className="timers">
        <span>Titres : nouveaux dans <b>{formatLeft(left)}</b></span>
      </div>

      <h2 className="shop-title">En ce moment</h2>
      <div className="tgrid tgrid-4">
        {slots.map((c) => {
          const g = groupOf(c)
          const [c1, c2] = GROUP_COLORS[g]
          return (
            <div key={c.id} style={{ '--c1': c1, '--c2': c2 } as CSSProperties}>
              <TitleCard c={c} cup={g} played={played.has(c.id)} owned={owned.has(c.id)} />
            </div>
          )
        })}
      </div>

      <div className="odds card">
        <b>Comment marchent les titres</b>
        <span>4 titres en vente, les mêmes pour tout le monde. Ils changent à 8 h et à 20 h.</span>
        <span>Les 48 titres passent tous une fois tous les 6 jours, dans un ordre tiré au hasard.</span>
        <span>Pour en acheter un, il faut avoir posté un temps sur son circuit. Sinon, la carte t’emmène au circuit.</span>
      </div>
    </div>
  )
}

function groupOf(c: Course): string {
  return courseGroups().find((g) => g.courses.includes(c))?.name ?? c.cup
}

function TitleCard({ c, cup, played, owned }: { c: Course; cup: string; played: boolean; owned: boolean }) {
  const { session } = useSession()
  const { wallet, refreshWallet } = useWallet()
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const logged = !!session?.profile
  const locked = logged && !played && !owned
  const miss = wallet ? TITLE_PRICE - wallet.coins : 0

  async function buy() {
    setBusy(true)
    setError(null)
    try {
      await api.buyTitle(c.id)
      await refreshWallet()
      setConfirm(false)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className={`tcard ${owned ? 'own' : ''} ${locked ? 'lock' : ''} ${logged && played && !owned ? 'ready' : ''}`}>
      <div className="tplate">
        <span className="tplate-name">{RECORD_TITLES[c.id]}</span>
        {owned && <span className="tplate-tag yes">✓ Possédé</span>}
        {logged && played && !owned && <span className="tplate-tag new">Débloqué</span>}
      </div>
      <div className="tfoot">
        <Link to={`/circuit/${c.id}`} className="tcourse">{c.name}<small>{cup}</small></Link>
        {owned ? (
          <span className="tdone">Dans tes titres</span>
        ) : locked ? (
          <Link to={`/circuit/${c.id}`} className="tlock">🔒 Poste un temps</Link>
        ) : !logged ? (
          <span className="price"><Coin /> {TITLE_PRICE}</span>
        ) : confirm ? (
          <span className="confirm">
            <button className="buy" disabled={busy} onClick={buy}>{busy ? '…' : `Acheter`}</button>
            <button className="btn btn-ghost" onClick={() => setConfirm(false)}>Annuler</button>
          </span>
        ) : (
          <button className={`buy ${miss > 0 ? 'poor' : ''}`} disabled={miss > 0} onClick={() => setConfirm(true)} title={miss > 0 ? `Il te manque ${miss} pièces` : undefined}>
            <Coin /> {TITLE_PRICE}
          </button>
        )}
      </div>
      {error && <p className="miss">{error}</p>}
    </article>
  )
}
