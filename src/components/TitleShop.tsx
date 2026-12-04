import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Coin, useSession, useWallet } from './common'
import { api } from '../lib/api'
import { TITLE_PRICE } from '../lib/banners'
import { courseGroups, GROUP_COLORS, RECORD_TITLES, type Course } from '../lib/courses'

/* Coin « Titres de circuit » de la boutique (Nicolas, 2026-12-04) :
   poster un temps sur un circuit débloque son titre, qu'on achète ensuite avec des pièces.
   Toujours en vente (pas de tirage au hasard). */

type Filter = 'buy' | 'all' | 'own'

export function TitleShop() {
  const { session } = useSession()
  const { wallet } = useWallet()
  const played = new Set(wallet?.played ?? [])
  const owned = new Set(wallet?.titles ?? [])
  const groups = courseGroups()
  const all = groups.flatMap((g) => g.courses)
  const nBuy = all.filter((c) => played.has(c.id) && !owned.has(c.id)).length
  const [filter, setFilter] = useState<Filter>('all')

  const keep = (c: Course) =>
    filter === 'all' ? true : filter === 'own' ? owned.has(c.id) : played.has(c.id) && !owned.has(c.id)

  return (
    <div className="tshop">
      <div className="tshop-intro">
        <div>
          <b>Un titre pour chaque circuit</b>
          <span>Poste un temps sur un circuit pour débloquer son titre, puis achète-le <b className="nowrap"><Coin size={14} /> {TITLE_PRICE}</b>. Il s’affiche sous ton pseudo, sur ta bannière.</span>
        </div>
        {session?.profile && (
          <div className="tshop-count">
            <b>{owned.size}<i>/48</i></b>
            <span>titres</span>
          </div>
        )}
      </div>

      {session?.profile && (
        <div className="seg tseg" role="tablist">
          <button role="tab" aria-selected={filter === 'buy'} onClick={() => setFilter('buy')}>À acheter <small>{nBuy}</small></button>
          <button role="tab" aria-selected={filter === 'all'} onClick={() => setFilter('all')}>Tous <small>48</small></button>
          <button role="tab" aria-selected={filter === 'own'} onClick={() => setFilter('own')}>Possédés <small>{owned.size}</small></button>
        </div>
      )}

      {groups.map((g) => {
        const list = g.courses.filter(keep)
        if (!list.length) return null
        const [c1, c2] = GROUP_COLORS[g.name]
        const have = g.courses.filter((c) => owned.has(c.id)).length
        return (
          <section key={g.name} className="tgroup" style={{ '--c1': c1, '--c2': c2 } as CSSProperties}>
            <h3 className="tgroup-head"><i />{g.name}<small>{have}/{g.courses.length}</small></h3>
            <div className="tgrid">
              {list.map((c) => (
                <TitleCard key={c.id} c={c} played={played.has(c.id)} owned={owned.has(c.id)} />
              ))}
            </div>
          </section>
        )
      })}
      {filter !== 'all' && !all.some(keep) && (
        <p className="tempty">
          {filter === 'buy' ? 'Rien à acheter pour l’instant : poste un temps sur un nouveau circuit pour débloquer son titre.' : 'Tu n’as encore aucun titre de circuit.'}
        </p>
      )}
    </div>
  )
}

function TitleCard({ c, played, owned }: { c: Course; played: boolean; owned: boolean }) {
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
        <Link to={`/circuit/${c.id}`} className="tcourse">{c.name}</Link>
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
