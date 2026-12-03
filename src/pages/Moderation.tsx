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
    </>
  )
}
