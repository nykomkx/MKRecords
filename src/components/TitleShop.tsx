import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Coin, useSession, useWallet } from './common'
import { api } from '../lib/api'
import { formatShort, shopClock, TITLE_PRICE, titleSlots } from '../lib/banners'
import { COURSE_BY_ID, courseGroups, GROUP_COLORS, RECORD_TITLES, type Course } from '../lib/courses'
import { RARITY_NAME, TITLES } from '../lib/achievements'
import { play } from '../lib/sound'

/* Coin « Titres » de la boutique (Nicolas, 2026-12-04) :
   poster un temps sur un circuit débloque son titre, qu'on achète ensuite avec des pièces.
   4 titres à la fois, les mêmes pour tous, renouvelés à 8 h et 15 h (titleSlots). */

export function TitleShop({ now }: { now: number }) {
  const { session } = useSession()
  const { wallet } = useWallet()
  const played = new Set(wallet?.played ?? [])
  const owned = new Set(wallet?.titles ?? [])
  const slots = titleSlots(now).map((id) => COURSE_BY_ID[id])
  const left = shopClock(now).leftHalf

  return (
    <div className="tshop">
      <div className="timers">
        <Timer label="Nouveaux titres" ms={left} />
        {session?.profile && <span className="tshop-count"><b>{owned.size}</b>/48 titres</span>}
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
        <span>4 titres en vente, les mêmes pour tout le monde. Ils changent à 8 h et à 15 h.</span>
        <span>Les 48 titres passent tous une fois tous les 6 jours, dans un ordre tiré au hasard.</span>
        <span>Pour en acheter un, il faut avoir posté un temps sur son circuit. Sinon, il est verrouillé : touche-le pour aller au circuit.</span>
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
  const rar = TITLES.find((t) => t.id === 'c:' + c.id)?.rar ?? 'commun'

  async function buy() {
    setBusy(true)
    setError(null)
    try {
      await api.buyTitle(c.id)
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
    <article className={`tcard ${owned ? 'own' : ''} ${locked ? 'lock' : ''} ${logged && played && !owned ? 'ready' : ''}`}>
      <div className="tplate">
        <span className="tplate-name">{RECORD_TITLES[c.id]}</span>
        {/* Rareté du titre, comme sur les bannières (Nicolas, 2026-12-04). */}
        <span className={`rar-chip tplate-rar r-${rar}`}>{RARITY_NAME[rar]}</span>
        {owned && <span className="tplate-tag yes">✓ Possédé</span>}
        {logged && played && !owned && <span className="tplate-tag new">Débloqué</span>}
        {locked && <span className="tplate-tag lockd">🔒 Poste un temps sur ce circuit</span>}
      </div>
      <div className="tfoot">
        <Link to={`/circuit/${c.id}`} className="tcourse">{c.name}<small>{cup}</small></Link>
        {owned ? (
          <span className="tdone">Dans tes titres</span>
        ) : locked ? (
          <Link to={`/circuit/${c.id}`} className="price-pill buy-pill poor tlock" title="Poste un temps sur ce circuit pour débloquer ce titre">🔒 {TITLE_PRICE}</Link>
        ) : !logged ? (
          <span className="price-pill"><Coin size={14} /> {TITLE_PRICE}</span>
        ) : confirm ? (
          <span className="confirm">
            <button className="buy" disabled={busy} onClick={buy}>{busy ? '…' : `Acheter`}</button>
            <button className="btn btn-ghost" onClick={() => setConfirm(false)}>Annuler</button>
          </span>
        ) : (
          <button className={`price-pill buy-pill ${miss > 0 ? 'poor' : ''}`} disabled={miss > 0} onClick={() => setConfirm(true)} title={miss > 0 ? `Il te manque ${miss} pièces` : undefined}>
            <Coin size={14} /> {TITLE_PRICE}
          </button>
        )}
      </div>
      {error && <p className="miss">{error}</p>}
    </article>
  )
}

/** Minuteur sobre : petite horloge, ce qui change, et dans combien de temps (Nicolas, 2026-12-05). */
export function Timer({ label = '', ms }: { label?: string; ms: number }) {
  return (
    <span className="timer" title={`${label ? label + ' : renouvelées' : 'Change'} dans ${formatShort(ms)}`}>
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden><circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 9v4l2.5 2M9.5 2.5h5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      {label && <>{label} </>}<b>{formatShort(ms)}</b>
    </span>
  )
}
