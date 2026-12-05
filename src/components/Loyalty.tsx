/* Coffre de fidélité et bouton son, en haut à côté du porte-monnaie (Nicolas, 2026-12-05).
   Le coffre brille quand les pièces du jour sont prêtes ; on le touche, une grande fenêtre s'ouvre sur place
   (pas de nouvelle page) avec la série en cours, la frise des 7 jours et les paliers. */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { chestCoins, MILESTONES, weekPos } from '../lib/loyalty'
import { play, setSoundOn, soundOn } from '../lib/sound'
import { Coin, useWallet } from './common'

export function ChestIcon({ open = false, size = 22 }: { open?: boolean; size?: number }) {
  return (
    <svg className={`chest-svg${open ? ' open' : ''}`} width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <defs>
        <linearGradient id="chWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff5a76" /><stop offset="1" stopColor="#d81642" /></linearGradient>
        <linearGradient id="chGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff3a8" /><stop offset=".5" stopColor="#ffc81e" /><stop offset="1" stopColor="#e89400" /></linearGradient>
      </defs>
      {open && <ellipse className="chest-light" cx="24" cy="22" rx="16" ry="8" fill="#ffe46b" />}
      <rect x="6" y="22" width="36" height="20" rx="4" fill="url(#chWood)" />
      <rect x="6" y="22" width="36" height="20" rx="4" fill="none" stroke="url(#chGold)" strokeWidth="3" />
      <rect x="20" y="22" width="8" height="20" fill="url(#chGold)" />
      <g className="chest-lid">
        <path d="M6 22v-4a12 12 0 0 1 12-12h12a12 12 0 0 1 12 12v4z" fill="url(#chWood)" stroke="url(#chGold)" strokeWidth="3" strokeLinejoin="round" />
        <rect x="20" y="7" width="8" height="15" fill="url(#chGold)" />
      </g>
      <rect x="21" y="25" width="6" height="7" rx="2" fill="#7a3b00" />
    </svg>
  )
}

/** Petit coffre de la barre du haut + sa fenêtre. */
export function LoyaltyChest() {
  const { loyalty } = useWallet()
  const [open, setOpen] = useState(false)
  if (!loyalty) return null
  const ready = !loyalty.claimedToday
  return (
    <>
      <button
        className={`chest-btn${ready ? ' ready' : ''}`}
        onClick={() => { play('open'); setOpen(true) }}
        title={ready ? 'Tes pièces du jour t’attendent !' : 'Ta fidélité'}
        aria-label={ready ? 'Coffre du jour : pièces à récupérer' : 'Coffre de fidélité'}
      >
        <ChestIcon />
        {ready && <span className="chest-dot" aria-hidden />}
      </button>
      {/* Hors de la barre du haut (son flou d'arrière-plan enfermerait la fenêtre). */}
      {open && createPortal(<LoyaltyWindow onClose={() => setOpen(false)} />, document.body)}
    </>
  )
}

function LoyaltyWindow({ onClose }: { onClose: () => void }) {
  const { loyalty, claimDaily } = useWallet()
  const [busy, setBusy] = useState(false)
  const [gain, setGain] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  if (!loyalty) return null
  const ready = !loyalty.claimedToday
  const coins = chestCoins(loyalty.streak, loyalty.totalDays)
  const tomorrow = chestCoins(loyalty.streak + 1, loyalty.totalDays + 1)
  // Frise des 7 jours : jours de visite de la semaine en cours (le 7e jour rapporte le bonus).
  const hit = MILESTONES.find((m) => m.days === loyalty.totalDays)
  const todayIdx = weekPos(loyalty.streak)
  const done = ready ? todayIdx - 1 : todayIdx
  const goal = MILESTONES.find((m) => m.days > loyalty.totalDays) ?? MILESTONES[MILESTONES.length - 1]
  const prev = [...MILESTONES].reverse().find((m) => m.days <= loyalty.totalDays)?.days ?? 0
  const pct = Math.min(100, ((loyalty.totalDays - prev) / (goal.days - prev)) * 100)

  async function claim() {
    setBusy(true)
    setError(null)
    try {
      const d = await claimDaily()
      if (d && d.coins > 0) {
        play('coins')
        setGain(d.coins)
      }
    } catch (e) {
      play('nope')
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="loy-overlay" role="dialog" aria-modal="true" aria-labelledby="loy-title" onClick={onClose}>
      <div className="loy" onClick={(e) => e.stopPropagation()}>
        <button className="loy-x" aria-label="Fermer" onClick={onClose}>×</button>
        <div className={`loy-chest${gain ? ' burst' : ''}`}>
          <ChestIcon open={!ready} size={104} />
          {gain !== null && (
            <>
              {Array.from({ length: 8 }, (_, i) => <span key={i} className="loy-coin" style={{ ['--a' as string]: `${i * 45}deg` }}><Coin size={18} /></span>)}
              <span className="loy-gain">+{gain}</span>
            </>
          )}
        </div>
        <h2 id="loy-title">{ready ? 'Ton coffre du jour' : gain ? 'Pièces récupérées !' : 'À demain !'}</h2>
        <p className="loy-sub">
          <b>{loyalty.streak} jour{loyalty.streak > 1 ? 's' : ''} de suite</b> · {loyalty.totalDays} jour{loyalty.totalDays > 1 ? 's' : ''} de visite en tout
        </p>

        <ol className="loy-week" aria-label="Ta semaine">
          {Array.from({ length: 7 }, (_, i) => {
            const n = i + 1
            const st = n <= done ? 'done' : n === todayIdx && ready ? 'today' : 'next'
            return (
              <li key={n} className={`${st}${n === 7 ? ' big' : ''}`}>
                <span className="loy-day">{n === 7 ? <ChestIcon size={22} open={st === 'done'} /> : st === 'done' ? '✓' : n}</span>
                <small>+{n === 7 ? 60 : 10}</small>
              </li>
            )
          })}
        </ol>

        {ready && (hit || loyalty.streak % 7 === 0) && (
          <p className="loy-bonus">
            {loyalty.streak % 7 === 0 && <span>7<sup>e</sup> jour de suite : +50</span>}
            {hit && <span>Palier des {hit.days} jours : +{hit.coins}</span>}
          </p>
        )}
        {ready ? (
          <button className="btn loy-claim" onClick={claim} disabled={busy}>
            <Coin size={20} /> Récupérer {coins} pièces
          </button>
        ) : (
          <p className="loy-next">Reviens demain pour <b>+{tomorrow} pièces</b>.</p>
        )}
        {error && <p className="notice error">{error}</p>}

        <div className="loy-goal">
          <div className="loy-goal-top">
            <span>Prochain palier : <b>{goal.days} jours</b>{goal.coins > 0 && <> · +{goal.coins} <Coin size={13} /></>}</span>
            <span className="loy-num">{Math.min(loyalty.totalDays, goal.days)}/{goal.days}</span>
          </div>
          <div className="loy-bar"><i style={{ width: `${pct}%` }} /></div>
          <div className="loy-steps">
            {MILESTONES.map((m) => <span key={m.days} className={loyalty.totalDays >= m.days ? 'on' : ''}>{m.days} j</span>)}
          </div>
        </div>
        <p className="loy-note">Chaque visite compte, même sans ouvrir le coffre. Mais les pièces du jour sont à récupérer le jour même : elles ne se cumulent pas. Le 7<sup>e</sup> jour de suite rapporte 50 pièces en plus. Si tu rates un jour, la série repart à 1, ton total, lui, ne baisse jamais.</p>
      </div>
    </div>
  )
}

/** Haut-parleur : son activé ou coupé (retenu sur cet appareil). */
export function SoundToggle() {
  const [on, setOn] = useState(soundOn)
  return (
    <button
      className={`sound-btn${on ? '' : ' off'}`}
      onClick={() => {
        setSoundOn(!on)
        setOn(!on)
        if (!on) play('tab')
      }}
      title={on ? 'Couper le son' : 'Activer le son'}
      aria-label={on ? 'Couper le son' : 'Activer le son'}
      aria-pressed={on}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
        <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
        {on ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          : <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
      </svg>
    </button>
  )
}
