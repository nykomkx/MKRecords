import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Coin, showProfileWave, useSession, useWallet } from './common'
import { Framed, Pseudo, refreshStyles } from './Styled'
import { api } from '../lib/api'
import { MIN_COURSES, VIEW_COURSES, type Rarity } from '../lib/banners'
import { COS_LABEL, COS_PRICE, COSMETICS, type CosDef, type CosKind } from '../lib/cosmetics'
import { play } from '../lib/sound'

const nf = (n: number) => n.toLocaleString('fr-FR')
const SECTIONS: { rar: Rarity; title: string; cls: string }[] = [
  { rar: 'commun', title: 'Commun', cls: '' },
  { rar: 'rare', title: 'Rare', cls: '' },
  { rar: 'epique', title: 'Épique', cls: '' },
  { rar: 'legendaire', title: 'Légendaire', cls: '' },
  { rar: 'mythique', title: '✦ Mythique', cls: 'mythic-title' },
  { rar: 'celeste', title: '✧ Céleste', cls: 'celest-title' },
]

/** Aperçu sur le pseudo / la photo du joueur connecté (sinon « Pilote »). */
export function CosPreview({ c, hidden = false }: { c: CosDef; hidden?: boolean }) {
  const { session } = useSession()
  const pseudo = session?.profile?.pseudo ?? 'Pilote'
  const avatar = session?.profile?.avatarUrl
  if (hidden) return <div className={`cos-prev r-${c.rar}`}><span className="cos-mystery" aria-label="Mystère">?</span></div>
  if (c.kind === 'pseudo') return <div className="cos-prev"><Pseudo style={c.id} text={pseudo} className="cos-name" /></div>
  return (
    <div className="cos-prev">
      <Framed frame={c.id}>
        <span className="cos-av">{avatar ? <img src={avatar} alt="" referrerPolicy="no-referrer" /> : pseudo.slice(0, 1).toUpperCase()}</span>
      </Framed>
    </div>
  )
}

/* Onglets « Pseudos » et « Cadres » de la boutique (Nicolas, 2026-12-06) : tout est en vente, rangé par rareté. */
export function CosmeticShop({ kind }: { kind: CosKind }) {
  return (
    <>
      <p className="muted small">{kind === 'pseudo' ? 'La couleur de ton pseudo, partout sur le site : classements, accueil, profil.' : 'Le cadre autour de ta photo, sur ton profil et en haut du site.'}</p>
      {SECTIONS.map(({ rar, title, cls }) => {
        const list = COSMETICS.filter((c) => c.kind === kind && c.rar === rar)
        if (!list.length) return null
        return (
          <section key={rar}>
            <h2 className={`shop-title sec-title r-${rar} ${cls}`}>{title}</h2>
            <div className="cos-grid">{list.map((c) => <CosCard key={c.id} c={c} />)}</div>
          </section>
        )
      })}
    </>
  )
}

function CosCard({ c }: { c: CosDef }) {
  const { session } = useSession()
  const { wallet, refreshWallet } = useWallet()
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [justBought, setJustBought] = useState(false)
  const [equipped, setEquipped] = useState(false)
  const price = COS_PRICE[c.rar]
  const owned = !!wallet?.cosmetics?.includes(c.id)
  const played = wallet?.coursesPlayed ?? 0
  const need = MIN_COURSES[c.rar]
  const locked = !!wallet && played < need
  const miss = wallet ? price - wallet.coins : 0
  const view = VIEW_COURSES[c.rar]
  const hidden = !owned && played < view
  const label = COS_LABEL[c.kind].one

  async function buy() {
    setBusy(true)
    setError(null)
    try {
      await api.buyCosmetic(c.id)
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
      await api.equipCosmetic(c.kind, c.id)
      play('title')
      await refreshWallet()
      void refreshStyles()
      setEquipped(true)
    } catch (e) {
      play('nope')
      setError((e as Error).message)
    }
  }

  return (
    <article className={`cos-card r-${c.rar}${owned ? ' owned' : ''}`}>
      <CosPreview c={c} hidden={hidden} />
      <div className="cos-head">
        <h3>{hidden ? `${label} mystère` : c.name}</h3>
      </div>
      <div className="cos-foot">
        {owned ? (
          <Link to={session?.profile ? `/joueur/${session.profile.id}?onglet=bannieres` : '/'} className="shop-owned">Dans ta collection</Link>
        ) : !session?.profile ? (
          <span className="price-pill"><Coin size={14} /> {nf(price)}</span>
        ) : (
          <button className={`price-pill buy-pill ${miss > 0 || locked ? 'poor' : ''}${confirm ? ' on' : ''}`} disabled={miss > 0 || locked} onClick={() => setConfirm((x) => !x)}
            title={locked ? `Il faut un temps sur ${need} circuits` : miss > 0 ? `Il te manque ${nf(miss)} jetons` : 'Acheter'}>
            {locked ? '🔒' : <Coin size={14} />} {nf(price)}
          </button>
        )}
      </div>
      {hidden && <p className="cond locked">🔒 Poste un temps sur {view} circuit{view > 1 ? 's' : ''} pour le découvrir{session?.profile ? ` (toi : ${played})` : ''}</p>}
      {!hidden && !owned && locked && <p className="cond locked">🔒 Un temps sur {need === 48 ? 'les 48' : need} circuits (toi : {played})</p>}
      {!owned && session?.profile && miss > 0 && !locked && <p className="miss">Il te manque {nf(miss)} jetons</p>}
      {error && <p className="miss">{error}</p>}
      {justBought && owned && (
        <div className="equip-now">
          {equipped ? <span className="equip-done">✓ Équipé</span> : <button className="equip-btn" onClick={equipNow}>Équiper<span className="eq-long"> maintenant</span></button>}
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
