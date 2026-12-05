import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Loading, PlayerLink, useData, useSession } from '../components/common'
import { api } from '../lib/api'
import { COURSE_BY_ID } from '../lib/courses'
import { refreshNotifs } from '../components/Notifs'
import { formatDate, formatTime } from '../lib/rules'

export default function Moderation() {
  const { session, loading } = useSession()
  const isAdmin = !!session?.profile?.isAdmin
  const staff = isAdmin || !!session?.profile?.isModerator
  const { data, error, reload } = useData(() => (staff ? api.listPending() : Promise.resolve([])), [staff])
  const [notes, setNotes] = useState<Record<number, string>>({})
  const [busy, setBusy] = useState<number | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const videos = useData(() => (staff ? api.listVideos() : Promise.resolve([])), [staff])
  const fb = useData(() => (session?.profile?.isAdmin ? api.listFeedback() : Promise.resolve([])), [session?.profile?.isAdmin])
  const [fbDone, setFbDone] = useState<number[]>([])
  const players = useData(() => (staff ? api.getGlobalRanking(2000) : Promise.resolve([])), [staff])
  const [q, setQ] = useState('')
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [confirmBan, setConfirmBan] = useState<string | null>(null)
  const bans = useData(() => (staff ? api.listBans() : Promise.resolve([])), [staff])
  const mods = useData(() => (staff ? api.listModerators() : Promise.resolve([])), [staff])
  const [reason, setReason] = useState('')
  const [renamed, setRenamed] = useState<Record<string, string>>({})

  if (loading) return <Loading />
  if (!staff) return <Navigate to="/" replace />

  async function review(id: number, ok: boolean) {
    setBusy(id)
    setMsg(null)
    try {
      await api.reviewTime(id, ok, notes[id]?.trim() || null)
      reload()
      refreshNotifs()
    } catch (e) {
      setMsg((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  async function act(fn: () => Promise<void>) {
    setMsg(null)
    try {
      await fn()
      setConfirmBan(null)
      setConfirmId(null)
      setReason('')
      refreshNotifs()
      players.reload()
      bans.reload()
      mods.reload()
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
      refreshNotifs()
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

      {isAdmin && <>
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
              <button className="btn btn-ghost" onClick={() => { setFbDone((d) => [...d, f.id]); void api.closeFeedback(f.id).then(refreshNotifs) }}>C’est lu</button>
            </article>
          ))}
        </div>
      )}

      </>}

      <h2 className="shop-title">Vidéos à vérifier</h2>
      <p className="lead">Le lien n'est montré aux autres joueurs qu'une fois validé. Valider donne 10 jetons au joueur ; refuser retire le lien.</p>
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
        un nouveau (ses temps et ses jetons ne bougent pas).<br />
        <b>Bannir</b> : pour un tricheur (bug, glitch, faux temps, double compte). Le joueur disparaît des classements tout de suite et ne peut
        plus rien envoyer ni acheter. {isAdmin
          ? 'Quand un modérateur bannit quelqu’un, c’est toi qui décides ensuite : garder ou annuler.'
          : 'Nyko confirme ensuite ou annule ton bannissement.'} Rien n'est effacé.
      </p>
      <input className="mod-search" placeholder="Chercher un pseudo…" value={q} onChange={(e) => { setQ(e.target.value); setConfirmId(null); setConfirmBan(null) }} />
      {Object.keys(renamed).length > 0 && <p className="notice">Renommé : {Object.values(renamed).join(', ')}.</p>}
      {q.trim().length >= 2 && players.data && (() => {
        const found = players.data.filter((pl) => pl.pseudo.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 10)
        const isMod = (id: string) => !!mods.data?.some((m) => m.id === id)
        if (found.length === 0) return <p className="empty">Aucun joueur trouvé.</p>
        return (
          <div className="fb-list">
            {found.map((pl) => (
              <article key={pl.id} className="card fb-row mod-row">
                <div>
                  <PlayerLink id={pl.id} pseudo={pl.pseudo} country={pl.country} />
                  {isMod(pl.id) && <span className="mod-tag">Modérateur</span>}
                </div>
                {confirmId === pl.id ? (
                  <div className="row">
                    <button className="btn btn-danger" onClick={() => act(async () => { await api.forceRename(pl.id); setRenamed((r) => ({ ...r, [pl.id]: pl.pseudo })) })}>Oui, renommer</button>
                    <button className="btn btn-ghost" onClick={() => setConfirmId(null)}>Annuler</button>
                  </div>
                ) : confirmBan === pl.id ? (
                  <div className="ban-form">
                    <input placeholder="Pourquoi ? (ex. glitch sur Plage Koopa, voir sa vidéo)" value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} autoFocus />
                    <div className="row">
                      <button className="btn btn-danger" disabled={!reason.trim()} onClick={() => act(() => api.banPlayer(pl.id, reason))}>Bannir {pl.pseudo}</button>
                      <button className="btn btn-ghost" onClick={() => setConfirmBan(null)}>Annuler</button>
                    </div>
                  </div>
                ) : (
                  <div className="row">
                    <button className="btn btn-ghost" onClick={() => { setConfirmBan(null); setConfirmId(pl.id) }}>Renommer</button>
                    {(isAdmin || !isMod(pl.id)) && <button className="btn btn-ghost btn-ban" onClick={() => { setConfirmId(null); setReason(''); setConfirmBan(pl.id) }}>Bannir</button>}
                    {isAdmin && (isMod(pl.id)
                      ? <button className="btn btn-ghost" onClick={() => act(() => api.setModerator(pl.id, false))}>Retirer modérateur</button>
                      : <button className="btn btn-ghost" onClick={() => act(() => api.setModerator(pl.id, true))}>Nommer modérateur</button>)}
                  </div>
                )}
              </article>
            ))}
          </div>
        )
      })()}

      <h3 className="mod-sub">Bannissements</h3>
      {!bans.data ? (
        <Loading error={bans.error} />
      ) : bans.data.length === 0 ? (
        <p className="empty">Personne n’est banni.</p>
      ) : (
        <div className="fb-list">
          {bans.data.map((b) => (
            <article key={b.id} className={`card fb-row mod-row${b.confirmed ? '' : ' ban-pending'}`}>
              <div>
                <PlayerLink id={b.id} pseudo={b.pseudo} country="FR" />
                <span className={`mod-tag ${b.confirmed ? 'done' : 'wait'}`}>{b.confirmed ? 'Définitif' : isAdmin ? 'À confirmer' : 'En attente de Nyko'}</span>
                {b.reason && <p className="fb-meta">« {b.reason} »</p>}
                <p className="fb-meta">Banni par {b.byPseudo ?? '?'}{b.bannedAt ? ` · ${formatDate(b.bannedAt)}` : ''}</p>
              </div>
              {isAdmin && (b.confirmed ? (
                <button className="btn btn-ghost" onClick={() => act(() => api.decideBan(b.id, false))}>Débannir</button>
              ) : (
                <div className="row">
                  <button className="btn btn-danger" onClick={() => act(() => api.decideBan(b.id, true))}>Confirmer</button>
                  <button className="btn btn-ghost" onClick={() => act(() => api.decideBan(b.id, false))}>Annuler le bannissement</button>
                </div>
              ))}
            </article>
          ))}
        </div>
      )}

      {isAdmin && (
        <>
          <h3 className="mod-sub">Modérateurs</h3>
          {!mods.data ? (
            <Loading error={mods.error} />
          ) : mods.data.length === 0 ? (
            <p className="empty">Aucun modérateur. Cherche un joueur ci-dessus et touche « Nommer modérateur ».</p>
          ) : (
            <div className="fb-list">
              {mods.data.map((m) => (
                <article key={m.id} className="card fb-row mod-row">
                  <PlayerLink id={m.id} pseudo={m.pseudo} country="FR" />
                  <button className="btn btn-ghost" onClick={() => act(() => api.setModerator(m.id, false))}>Retirer</button>
                </article>
              ))}
            </div>
          )}
          <p className="muted small">Les modérateurs voient cette page (sauf les retours des testeurs) : ils valident photos et vidéos, renomment et bannissent. Leurs bannissements attendent ta décision.</p>
        </>
      )}
    </>
  )
}
