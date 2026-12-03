import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Loading, useSession } from '../components/common'
import { api } from '../lib/api'
import { COUNTRIES } from '../lib/countries'
import { flag, formatFriendCodeInput, normalizeFriendCode } from '../lib/rules'

export default function ProfileForm() {
  const { session, loading, refresh } = useSession()
  const nav = useNavigate()
  const isWelcome = useLocation().pathname === '/bienvenue'
  const p = session?.profile
  const [pseudo, setPseudo] = useState(p?.pseudo ?? '')
  const [country, setCountry] = useState(p?.country ?? 'FR')
  const [friendCode, setFriendCode] = useState(p?.friendCode ?? '')
  const [youtube, setYoutube] = useState(p?.youtubeUrl ?? '')
  const [twitch, setTwitch] = useState(p?.twitchUrl ?? '')
  const [mkc, setMkc] = useState(p?.mkcUrl ?? '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (loading) return <Loading />
  if (!session) return <Navigate to="/connexion" replace />
  if (isWelcome && p) return <Navigate to={`/joueur/${p.id}`} replace />

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const name = pseudo.trim()
    if (name.length < 2 || name.length > 20) return setError('Le pseudo doit faire entre 2 et 20 caractères.')
    if (!/^[\p{L}\p{N}_ .-]+$/u.test(name)) return setError('Le pseudo peut contenir des lettres, chiffres, espaces, points, tirets et _.')
    const fc = p ? p.friendCode : normalizeFriendCode(friendCode)
    if (!fc) return setError('Le code ami doit contenir 12 chiffres (SW-1234-5678-9012).')
    const check = (v: string, re: RegExp, label: string) => {
      const t = v.trim()
      if (t && !re.test(t)) throw new Error(`Le lien ${label} n'a pas l'air correct.`)
      return t || null
    }
    setBusy(true)
    try {
      await api.saveProfile({
        pseudo: name,
        country,
        friendCode: fc,
        youtubeUrl: check(youtube, /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//, 'YouTube'),
        twitchUrl: check(twitch, /^https:\/\/(www\.)?twitch\.tv\//, 'Twitch'),
        mkcUrl: check(mkc, /^https:\/\/(www\.)?(mkcentral\.com|mariokartcentral\.com)\//, 'MK Central'),
      })
      await refresh()
      nav(isWelcome ? '/poster' : `/joueur/${session!.userId}`)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="narrow">
      <div className="page-head center">
        <h1>{isWelcome ? 'Bienvenue sur MK Records !' : 'Mon profil'}</h1>
        {isWelcome && <p className="lead">Encore trois infos et tu peux poster tes temps.</p>}
      </div>
      <form className="card form" onSubmit={onSubmit}>
        <label className="field">
          <span>Pseudo</span>
          <input value={pseudo} onChange={(e) => setPseudo(e.target.value)} maxLength={20} placeholder="Ton pseudo de pilote" required />
        </label>
        <label className="field">
          <span>Pays</span>
          <select value={country} onChange={(e) => setCountry(e.target.value)}>
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>{flag(c.code)} {c.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Code ami Switch</span>
          <input
            className="mono"
            value={p ? p.friendCode : friendCode}
            onChange={(e) => setFriendCode(formatFriendCodeInput(e.target.value))}
            inputMode="numeric"
            autoComplete="off"
            maxLength={17}
            placeholder="SW-1234-5678-9012"
            disabled={!!p}
            required
          />
          <small>
            {p
              ? 'Le code ami ne peut pas être changé ici. Contacte NYKOMKX en cas d’erreur.'
              : 'Il reste privé. Un même code ne peut servir qu’à un seul compte. Tu le trouves dans le menu de la Switch, en touchant ton icône de profil.'}
          </small>
        </label>
        <details className="optional" open={!isWelcome}>
          <summary>Liens facultatifs (YouTube, Twitch, MK Central)</summary>
          <label className="field">
            <span>Ma chaîne YouTube</span>
            <input type="url" value={youtube} onChange={(e) => setYoutube(e.target.value)} placeholder="https://www.youtube.com/@…" />
          </label>
          <label className="field">
            <span>Ma chaîne Twitch</span>
            <input type="url" value={twitch} onChange={(e) => setTwitch(e.target.value)} placeholder="https://www.twitch.tv/…" />
          </label>
          <label className="field">
            <span>Mon profil MK Central</span>
            <input type="url" value={mkc} onChange={(e) => setMkc(e.target.value)} placeholder="https://mkcentral.com/…" />
          </label>
        </details>
        {error && <p className="notice error">{error}</p>}
        <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Enregistrement…' : isWelcome ? 'C’est parti !' : 'Enregistrer'}</button>
      </form>
    </div>
  )
}
