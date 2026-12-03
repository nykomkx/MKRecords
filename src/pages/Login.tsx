import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useSession } from '../components/common'
import { api } from '../lib/api'

export default function Login() {
  const { session } = useSession()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (session) return <Navigate to={session.profile ? '/' : '/bienvenue'} replace />

  async function discord() {
    setError(null)
    try {
      await api.signInWithDiscord()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function byEmail(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await api.signInWithEmail(email.trim())
      setSent(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="narrow">
      <div className="page-head center">
        <h1>Connexion</h1>
        <p className="lead">Pas de mot de passe à retenir. Un seul compte par joueur.</p>
      </div>
      <div className="card form">
        <button className="btn btn-discord btn-lg" onClick={discord}>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden fill="currentColor">
            <path d="M20.3 4.4A19.6 19.6 0 0 0 15.4 3l-.6 1.3a18 18 0 0 0-5.5 0L8.7 3a19.5 19.5 0 0 0-4.9 1.5C.7 9.1-.2 13.6.3 18a19.7 19.7 0 0 0 6 3l1.3-2a12.7 12.7 0 0 1-2-1l.5-.4a14 14 0 0 0 12 0l.5.4-2 1 1.3 2a19.6 19.6 0 0 0 6-3c.5-5.1-.8-9.6-3.6-13.6ZM8.3 15.3c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Zm7.4 0c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Z" />
          </svg>
          Se connecter avec Discord
        </button>
        <div className="or"><span>ou par e-mail</span></div>
        {sent ? (
          <p className="notice ok">
            C'est envoyé ! Ouvre l'e-mail reçu à <b>{email}</b> et clique sur le lien pour te connecter.
          </p>
        ) : (
          <form onSubmit={byEmail} className="form-inline">
            <input type="email" placeholder="ton@email.fr" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <button className="btn btn-ghost" disabled={busy}>{busy ? 'Envoi…' : 'Recevoir un lien'}</button>
          </form>
        )}
        {error && <p className="notice error">{error}</p>}
      </div>
    </div>
  )
}
