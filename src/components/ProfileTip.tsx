import { useEffect, useLayoutEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { api } from '../lib/api'
import { DEFAULT_BANNER } from '../lib/banners'
import { useSession, useWallet } from './common'

/*
 * Bulle « Mon profil » après le tout premier achat en boutique (Nicolas, 2026-12-06) :
 * une petite bulle avec une flèche montre la pastille « Mon profil » du haut,
 * pour dire que c'est là qu'on équipe ses achats et qu'on personnalise son style.
 * Une seule fois par joueur (retenu sur l'appareil) ; un joueur qui avait déjà acheté avant ne la voit pas.
 */

const doneKey = (id: string) => `mk-bulle-profil-${id}`

function isDone(id: string) {
  try { return localStorage.getItem(doneKey(id)) === '1' } catch { return true }
}
function markDone(id: string) {
  try { localStorage.setItem(doneKey(id), '1') } catch { /* navigateur privé */ }
}

export function ProfileTip() {
  const { session } = useSession()
  const { wallet } = useWallet()
  const loc = useLocation()
  const id = session?.profile?.id
  const [asked, setAsked] = useState(false)
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ top: number; left: number; arrow: number } | null>(null)

  // Un achat vient d'avoir lieu (même signal que la vague lumineuse sur la pastille).
  useEffect(() => {
    const on = () => setAsked(true)
    window.addEventListener('mk-profile-wave', on)
    return () => window.removeEventListener('mk-profile-wave', on)
  }, [])

  // On compte ses achats une fois le porte-monnaie relu : la bulle ne s'ouvre que pour le premier.
  useEffect(() => {
    if (!asked || !id || !wallet) return
    setAsked(false)
    if (isDone(id)) return
    markDone(id)
    const bought = wallet.owned.filter((b) => b !== DEFAULT_BANNER).length + (wallet.titles?.length ?? 0)
    // Dans l'aperçu, « Nyko » a déjà plein d'achats : on montre quand même la bulle au premier achat fait.
    if (bought <= 1 || api.mode === 'demo') setOpen(true)
  }, [asked, id, wallet])

  // Elle se ferme dès qu'il va sur son profil.
  useEffect(() => {
    if (open && id && loc.pathname === `/joueur/${id}`) setOpen(false)
  }, [loc.pathname, open, id])

  // Placée juste sous la pastille, la flèche pointe sur son milieu (téléphone compris).
  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const pill = document.querySelector('.nav-me .me-pill')
      if (!pill) { setPos(null); return }
      const r = pill.getBoundingClientRect()
      const w = Math.min(290, window.innerWidth - 24)
      const center = r.left + r.width / 2
      const left = Math.max(12, Math.min(center - w / 2, window.innerWidth - w - 12))
      setPos({ top: r.bottom + 12, left, arrow: Math.max(18, Math.min(center - left, w - 18)) })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, { passive: true })
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place) }
  }, [open])

  if (!open || !pos) return null
  return (
    <div className="profile-tip" role="status" style={{ top: pos.top, left: pos.left, ['--arrow' as string]: `${pos.arrow}px` }}>
      <b>Bravo pour ton premier achat !</b>
      <p>Pour <strong>équiper</strong> ton achat et personnaliser ton style, c’est ici : touche <strong>Mon profil</strong>.</p>
      <button type="button" onClick={() => setOpen(false)}>Compris</button>
    </div>
  )
}
