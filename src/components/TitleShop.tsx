import { useState, type CSSProperties } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Coin, showProfileWave, useSession, useWallet } from './common'
import { api } from '../lib/api'
import { formatShort, shopClock, TITLE_PRICE, titleSlots } from '../lib/banners'
import { COURSE_BY_ID, courseGroups, GROUP_COLORS, RECORD_TITLES, type Course } from '../lib/courses'
import { RARITY_NAME, TITLES } from '../lib/achievements'
import { play } from '../lib/sound'

/* Coin « Titres » de la boutique (Nicolas, 2026-12-04) :
   poster un temps sur un circuit débloque son titre, qu'on achète ensuite avec des jetons.
   4 titres à la fois, les mêmes pour tous, renouvelés à chaque heure pile (titleSlots). */

export function TitleShop({ now }: { now: number }) {
  const { session } = useSession()
  const { wallet } = useWallet()
  const played = new Set(wallet?.played ?? [])
  const owned = new Set(wallet?.titles ?? [])
  const slots = titleSlots(now).map((id) => COURSE_BY_ID[id])
  const left = shopClock(now).left

  return (
    <div className="tshop">
      {session?.profile && (
        <div className="timers">
          <span className="tshop-count"><b>{owned.size}</b>/48 titres</span>
        </div>
      )}

      <h2 className="shop-title">Titres de circuit <Timer ms={left} /></h2>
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
    </div>
  )
}

function groupOf(c: Course): string {
  return courseGroups().find((g) => g.courses.includes(c))?.name ?? c.cup
}

function TitleCard({ c, cup, played, owned }: { c: Course; cup: string; played: boolean; owned: boolean }) {
  const { session } = useSession()
  const navigate = useNavigate()
  const { wallet, refreshWallet } = useWallet()
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [justBought, setJustBought] = useState(false)
  const [equipped, setEquipped] = useState(false)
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
      await api.setTitle('c:' + c.id)
      play('title')
      setEquipped(true)
      if (session?.profile) navigate(`/joueur/${session.profile.id}`)
    } catch (e) {
      play('nope')
      setError((e as Error).message)
    }
  }

  return (
    <article className={`tcard r-${rar} ${owned ? 'own' : ''} ${locked ? 'lock' : ''} ${logged && played && !owned ? 'ready' : ''}`}>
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
            <button className="buy" disabled={busy} onClick={buy}>{busy ? '…' : <>Acheter <Coin size={14} /> {TITLE_PRICE}</>}</button>
            <button className="btn btn-ghost" onClick={() => setConfirm(false)}>Annuler</button>
          </span>
        ) : (
          <button className={`price-pill buy-pill ${miss > 0 ? 'poor' : ''}`} disabled={miss > 0} onClick={() => setConfirm(true)} title={miss > 0 ? `Il te manque ${miss} jetons` : undefined}>
            <Coin size={14} /> {TITLE_PRICE}
          </button>
        )}
      </div>
      {error && <p className="miss">{error}</p>}
      {justBought && owned && (
        <div className="equip-now">
          {equipped ? <span className="equip-done">✓ Équipé</span> : <button className="equip-btn" onClick={equipNow}>Équiper<span className="eq-long"> maintenant</span></button>}
        </div>
      )}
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
