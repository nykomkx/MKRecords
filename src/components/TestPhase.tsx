import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { api } from '../lib/api'
import type { FeedbackKind } from '../lib/types'

const KINDS: [FeedbackKind, string][] = [['bug', 'Un bug'], ['idee', 'Une idée'], ['autre', 'Autre chose']]
const SEEN = 'mk-test-welcome'

/** Message d'accueil des testeurs, montré une seule fois par appareil. */
export function TesterWelcome() {
  const [open, setOpen] = useState(() => {
    try { return !localStorage.getItem(SEEN) } catch { return true }
  })
  if (!open) return null
  const ok = () => {
    try { localStorage.setItem(SEEN, '1') } catch { /* rien */ }
    setOpen(false)
  }
  return (
    <div className="tp-overlay" role="dialog" aria-modal="true" aria-labelledby="tp-w-title">
      <div className="tp-card tp-welcome">
        <p className="tp-tag">Phase de test</p>
        <h2 id="tp-w-title">Merci de tester MK Records !</h2>
        <ul>
          <li><b>Joue normalement :</b> poste tes temps, gagne des pièces, achète des bannières et des titres.</li>
          <li><b>Tout sera remis à zéro</b> le jour de l’ouverture officielle. Ton compte, lui, est gardé.</li>
          <li><b>Ton profil :</b> touche ton pseudo en haut de l’écran pour choisir ta bannière, ton titre et les exploits à afficher.</li>
          <li><b>Un bug, une idée ?</b> Touche le petit bouton <span className="tp-mini">?</span> en bas à droite de l’écran, sur n’importe quelle page.</li>
        </ul>
        <button className="btn btn-primary btn-lg" onClick={ok}>C’est parti</button>
      </div>
    </div>
  )
}

/** Petit bouton flottant pour signaler un souci ou proposer une idée. La page est jointe toute seule. */
export function FeedbackButton() {
  const loc = useLocation()
  const [open, setOpen] = useState(false)
  // Sur téléphone, le rond « ? » passait par-dessus les temps : il se cache quand on descend et revient quand on remonte
  // ou en bas de page (Nicolas, 2026-12-04).
  const [hide, setHide] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      const atEnd = y + window.innerHeight >= document.documentElement.scrollHeight - 40
      if (Math.abs(y - last) < 6) return
      setHide(y > last && y > 80 && !atEnd)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const [kind, setKind] = useState<FeedbackKind>('bug')
  const [text, setText] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'error'>('idle')

  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open])

  async function send(e: React.FormEvent) {
    e.preventDefault()
    if (text.trim().length < 3) return
    setState('busy')
    try {
      await api.sendFeedback(kind, text.trim(), loc.pathname)
      setState('sent')
      setText('')
    } catch {
      setState('error')
    }
  }
  const close = () => { setOpen(false); setState('idle') }

  return (
    <>
      <button className={`tp-fab${hide ? ' tp-hide' : ''}`} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label="Un souci ?" title="Un souci, une idée ?">?</button>
      {open && (
        <div className="tp-overlay" role="dialog" aria-modal="true" aria-labelledby="tp-f-title" onClick={close}>
          <form className="tp-card" onClick={(e) => e.stopPropagation()} onSubmit={send}>
            <button type="button" className="tp-x" onClick={close} aria-label="Fermer">✕</button>
            {state === 'sent' ? (
              <div className="tp-thanks">
                <h2 id="tp-f-title">Merci, c’est envoyé !</h2>
                <p>Nyko le lira très vite.</p>
                <button type="button" className="btn btn-primary" onClick={close}>Fermer</button>
              </div>
            ) : (
              <>
                <h2 id="tp-f-title">Un souci, une idée ?</h2>
                <div className="tp-kinds" role="radiogroup" aria-label="Type de retour">
                  {KINDS.map(([k, label]) => (
                    <button type="button" key={k} role="radio" aria-checked={kind === k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{label}</button>
                  ))}
                </div>
                <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={5} autoFocus
                  placeholder={kind === 'bug' ? 'Qu’est-ce qui ne marche pas ? Ce que tu faisais aide beaucoup.' : kind === 'idee' ? 'Ton idée pour améliorer le site…' : 'Dis-nous tout…'} />
                <p className="tp-hint">La page où tu es est jointe toute seule.</p>
                {state === 'error' && <p className="notice error">L’envoi n’a pas marché. Réessaie dans un instant.</p>}
                <button className="btn btn-primary" disabled={state === 'busy' || text.trim().length < 3}>{state === 'busy' ? 'Envoi…' : 'Envoyer'}</button>
              </>
            )}
          </form>
        </div>
      )}
    </>
  )
}
