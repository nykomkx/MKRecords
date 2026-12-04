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
  const fb = useData(() => (session?.profile?.isAdmin ? api.listFeedback() : Promise.resolve([])), [session?.profile?.isAdmin])
  const [fbDone, setFbDone] = useState<number[]>([])
  const players = useData(() => (session?.profile?.isAdmin ? api.getGlobalRanking(2000) : Promise.resolve([])), [session?.profile?.isAdmin])
  const [q, setQ] = useState('')
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [confirmBan, setConfirmBan] = useState<string | null>(null)
  const banned = useData(() => (session?.profile?.isAdmin ? api.listBanned() : Promise.resolve([])), [session?.profile?.isAdmin])
  const [renamed, setRenamed] = useState<Record<string, string>>({})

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

  async function rename(id: string, old: string) {
    setMsg(null)
    try {
      await api.forceRename(id)
      setRenamed((r) => ({ ...r, [id]: old }))
      setConfirmId(null)
      players.reload()
    } catch (e) {
      setMsg((e as Error).message)
    }
  }

  async function ban(id: string, value: boolean) {
    setMsg(null)
    try {
      await api.setBanned(id, value)
      setConfirmBan(null)
      players.reload()
      banned.reload()
    } catch (e) {
      setMsg((e as Error).message)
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

      <h2 className="shop-title">Retours des testeurs</h2>
      <p className="lead">Envoyés avec le bouton « Un souci ? ». « C’est lu » les retire de la liste.</p>
      {!fb.data ? (
        <Loading error={fb.error} />
      ) : fb.data.filter((f) => !fbDone.includes(f.id)).length === 0 ? (
        <p className="empty">Aucun retour pour l’instant.</p>
      ) : (
        <div className="fb-list">
          {fb.data.filter((f) => !fbDone.includes(f.id)).map((f) => (
            <article key={f.id} className="card fb-row">
              <div>
                <p><span className={`fb-kind ${f.kind}`}>{f.kind === 'bug' ? 'Bug' : f.kind === 'idee' ? 'Idée' : 'Autre'}</span>{f.message}</p>
                <p className="fb-meta">{f.pseudo ?? 'Visiteur'} · page {f.page} · {formatDate(f.createdAt)}</p>
              </div>
              <button className="btn btn-ghost" onClick={() => { setFbDone((d) => [...d, f.id]); void api.closeFeedback(f.id) }}>C’est lu</button>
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

      <h2 className="shop-title">Joueurs</h2>
      <p className="lead">
        <b>Renommer</b> : pour un pseudo inapproprié qui a passé le filtre. Il devient « Pilote-… » tout de suite et le joueur doit en choisir
        un nouveau (ses temps et ses pièces ne bougent pas).<br />
        <b>Bannir</b> : pour un tricheur (bug, glitch, faux temps, double compte). Ses temps disparaissent des classements, il ne peut plus rien
        envoyer ni acheter. Rien n'est effacé : « Débannir » remet tout comme avant.
      </p>
      <input className="mod-search" placeholder="Chercher un pseudo…" value={q} onChange={(e) => { setQ(e.target.value); setConfirmId(null) }} />
      {Object.keys(renamed).length > 0 && (
        <p className="notice">Renommé : {Object.values(renamed).join(', ')}.</p>
      )}
      {q.trim().length >= 2 && players.data && (
        <div className="fb-list">
          {players.data.filter((pl) => pl.pseudo.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 10).map((pl) => (
            <article key={pl.id} className="card fb-row">
              <PlayerLink id={pl.id} pseudo={pl.pseudo} country={pl.country} />
              {confirmId === pl.id ? (
                <div className="row">
                  <button className="btn btn-danger" onClick={() => rename(pl.id, pl.pseudo)}>Oui, renommer</button>
                  <button className="btn btn-ghost" onClick={() => setConfirmId(null)}>Annuler</button>
                </div>
              ) : confirmBan === pl.id ? (
                <div className="row">
                  <button className="btn btn-danger" onClick={() => ban(pl.id, true)}>Oui, bannir {pl.pseudo}</button>
                  <button className="btn btn-ghost" onClick={() => setConfirmBan(null)}>Annuler</button>
                </div>
              ) : (
                <div className="row">
                  <button className="btn btn-ghost" onClick={() => { setConfirmBan(null); setConfirmId(pl.id) }}>Renommer</button>
                  <button className="btn btn-ghost btn-ban" onClick={() => { setConfirmId(null); setConfirmBan(pl.id) }}>Bannir</button>
                </div>
              )}
            </article>
          ))}
          {players.data.every((pl) => !pl.pseudo.toLowerCase().includes(q.trim().toLowerCase())) && <p className="empty">Aucun joueur trouvé.</p>}
        </div>
      )}

      <h3 className="mod-sub">Joueurs bannis</h3>
      {!banned.data ? (
        <Loading error={banned.error} />
      ) : banned.data.length === 0 ? (
        <p className="empty">Personne n’est banni.</p>
      ) : (
        <div className="fb-list">
          {banned.data.map((b) => (
            <article key={b.id} className="card fb-row">
              <PlayerLink id={b.id} pseudo={b.pseudo} country="FR" />
              <button className="btn btn-ghost" onClick={() => ban(b.id, false)}>Débannir</button>
            </article>
          ))}
        </div>
      )}
    </>
  )
}
