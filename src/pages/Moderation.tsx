import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Loading, PlayerLink, useData, useSession } from '../components/common'
import { api } from '../lib/api'
import { COURSE_BY_ID } from '../lib/courses'
import { formatDate, formatTime } from '../lib/rules'

export default function Moderation() {
  const { session, loading } = useSession()
  const { data, error, reload } = useData(() => (session?.profile?.isAdmin ? api.listPending() : Promise.resolve([])), [session?.profile?.isAdmin])
  const [notes, setNotes] = useState<Record<number, string>>({})
  const [busy, setBusy] = useState<number | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const videos = useData(() => (session?.profile?.isAdmin ? api.listVideos() : Promise.resolve([])), [session?.profile?.isAdmin])

  if (loading) return <Loading />
  if (!session?.profile?.isAdmin) return <Navigate to="/" replace />

  async function review(id: number, ok: boolean) {
    setBusy(id)
    setMsg(null)
    try {
      await api.reviewTime(id, ok, notes[id]?.trim() || null)
      reload()
    } catch (e) {
      setMsg((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  async function reviewVideo(id: number, ok: boolean) {
    setBusy(id)
    setMsg(null)
    try {
      await api.reviewVideo(id, ok)
      videos.reload()
    } catch (e) {
      setMsg((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Modération</h1>
        <p className="lead">Temps du top 10 qui attendent une vérification de la photo, du plus rapide au plus lent sur chaque circuit.</p>
      </div>
      {msg && <p className="notice error">{msg}</p>}
      {!data ? (
        <Loading error={error} />
      ) : data.length === 0 ? (
        <p className="empty">Rien à vérifier. 🎉</p>
      ) : (
        <div className="pending-list">
          {data.map((t) => (
            <article key={t.id} className="card pending">
              {t.proofUrl ? (
                <a href={t.proofUrl} target="_blank" rel="noreferrer" className="pending-photo">
                  <img src={t.proofUrl} alt="Photo de preuve" />
                </a>
              ) : (
                <div className="pending-photo empty">Pas de photo</div>
              )}
              <div className="pending-info">
                <p className="eyebrow">{COURSE_BY_ID[t.courseId]?.name}</p>
                <p className="mono big">{formatTime(t.timeMs)}</p>
                <PlayerLink id={t.playerId} pseudo={t.pseudo} country={t.country} />
                <p className="muted small">Envoyé le {formatDate(t.createdAt)}</p>
                {t.videoUrl && <a href={t.videoUrl} target="_blank" rel="noreferrer">🎥 Voir la vidéo</a>}
                <input placeholder="Note pour le joueur (facultatif)" value={notes[t.id] ?? ''} onChange={(e) => setNotes({ ...notes, [t.id]: e.target.value })} />
                <div className="row">
                  <button className="btn btn-primary" disabled={busy === t.id} onClick={() => review(t.id, true)}>Valider</button>
                  <button className="btn btn-danger" disabled={busy === t.id} onClick={() => review(t.id, false)}>Refuser</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <h2 className="shop-title">Vidéos à vérifier</h2>
      <p className="lead">Le lien n'est montré aux autres joueurs qu'une fois validé. Valider donne 10 pièces au joueur ; refuser retire le lien.</p>
      {!videos.data ? (
        <Loading error={videos.error} />
      ) : videos.data.length === 0 ? (
        <p className="empty">Aucune vidéo à vérifier.</p>
      ) : (
        <div className="video-list">
          {videos.data.map((v) => (
            <article key={v.id} className="card video-row">
              <div>
                <p className="eyebrow">{COURSE_BY_ID[v.courseId]?.name}</p>
                <p className="mono strong">{formatTime(v.timeMs)}</p>
                <PlayerLink id={v.playerId} pseudo={v.pseudo} country={v.country} />
              </div>
              <a href={v.videoUrl} target="_blank" rel="noreferrer" className="video-link">🎥 {v.videoUrl}</a>
              <div className="row">
                <button className="btn btn-primary" disabled={busy === v.id} onClick={() => reviewVideo(v.id, true)}>Valider (+10)</button>
                <button className="btn btn-danger" disabled={busy === v.id} onClick={() => reviewVideo(v.id, false)}>Refuser</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  )
}
