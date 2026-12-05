import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Loading, useSession } from '../components/common'
import { DISCORD_URL } from '../components/Layout'
import { api } from '../lib/api'
import { pseudoIsClean } from '../lib/pseudoFilter'
import { PSEUDO_MAX, formatFriendCodeInput, nextPseudoChange, normalizeFriendCode } from '../lib/rules'

export default function ProfileForm() {
  const { session, loading, refresh } = useSession()
  const nav = useNavigate()
  const isWelcome = useLocation().pathname === '/bienvenue'
  const p = session?.profile
  const [pseudo, setPseudo] = useState(p?.pseudo ?? '')
  const country = p?.country ?? 'FR' // drapeaux retirés (Nicolas, 2026-12-04) : champ gardé en base, plus demandé
  const [friendCode, setFriendCode] = useState(p?.friendCode ?? '')
  const [youtube, setYoutube] = useState(p?.youtubeUrl ?? '')
  const [twitch, setTwitch] = useState(p?.twitchUrl ?? '')
  const [mkc, setMkc] = useState(p?.mkcUrl ?? '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const mustChange = !!p?.pseudoMustChange
  const pseudoLocked = p && !mustChange ? nextPseudoChange(p.pseudoChangedAt) : null

  if (loading) return <Loading />
  if (!session) return <Navigate to="/connexion" replace />
  if (isWelcome && p) return <Navigate to={`/joueur/${p.id}`} replace />

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const name = pseudo.trim()
    if (name.length < 2 || name.length > PSEUDO_MAX) return setError(`Le pseudo doit faire entre 2 et ${PSEUDO_MAX} caractères.`)
    if (!/^[\p{L}\p{N}_ .-]+$/u.test(name)) return setError('Le pseudo peut contenir des lettres, chiffres, espaces, points, tirets et _.')
    if (!pseudoIsClean(name)) return setError('Ce pseudo n’est pas accepté. Choisis-en un autre.')
    if (mustChange && name.toLowerCase() === p!.pseudo.toLowerCase()) return setError('Choisis un nouveau pseudo.')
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
        <h1>{isWelcome ? 'Bienvenue sur MK Records !' : 'Paramètres'}</h1>
        {isWelcome && <p className="lead">Encore trois infos et tu peux poster tes temps.</p>}
      </div>
      <form className="card form" onSubmit={onSubmit}>
        <label className="field">
          <span>Pseudo</span>
          <input value={pseudo} onChange={(e) => setPseudo(e.target.value)} maxLength={PSEUDO_MAX} placeholder="Ton pseudo de pilote" required disabled={!!pseudoLocked} />
          <small>
            {mustChange
              ? <b className="pseudo-must">Ton ancien pseudo a été jugé inapproprié par la modération. Choisis-en un nouveau (ce changement ne compte pas dans la limite des 3 mois).</b>
              : pseudoLocked
              ? <>Tu as changé de pseudo récemment. Prochain changement possible le {pseudoLocked.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.</>
              : p
                ? 'Tu peux changer de pseudo une fois tous les 3 mois.'
                : 'Choisis-le bien : tu pourras le changer ensuite une fois tous les 3 mois.'}
          </small>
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
              ? <>Le code ami ne peut pas être changé ici. En cas d’erreur, écris à Nyko sur <a href={DISCORD_URL} target="_blank" rel="noreferrer">Discord</a>.</>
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
