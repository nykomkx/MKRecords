import { Link, Navigate, useParams } from 'react-router-dom'
import { Loading, PlayerLink, RankCell, useData, useSession, useWallet } from '../components/common'
import { api } from '../lib/api'
import { COURSE_BY_ID, RECORD_TITLES } from '../lib/courses'
import { formatShortDate, formatTime } from '../lib/rules'
import { MEDALS, medalFor, medalLimit } from '../lib/medals'
import { Fragment, useEffect, useState } from 'react'
import { Champi } from '../components/Secrets'

export default function CoursePage() {
  const { id = '' } = useParams()
  const course = COURSE_BY_ID[id]
  const { session } = useSession()
  const { data, error } = useData(() => api.getCourseLeaderboard(id), [id])
  const { wallet } = useWallet()
  if (!course) return <Navigate to="/circuits" replace />
  const leader = data?.[0]
  const titleOwned = !!wallet?.titles?.includes(id)
  const titlePlayed = !!wallet?.played?.includes(id)

  return (
    <>
      <div className="course-head">
        <div>
          <p className="eyebrow">{course.cup}</p>
          <h1>{course.name} <Champi spot="circuit" /></h1>
          <p className="record-title" title="Titre gagné pour toujours dès que tu postes un temps sur ce circuit">
            <span className="cup-emoji" aria-hidden>🏷️ </span>Titre du circuit : <b>{RECORD_TITLES[id]}</b>{' '}
            {titleOwned ? '(dans tes titres)' : titlePlayed ? '(débloqué : achète-le quand il passe en boutique)' : '(poste un temps ici pour pouvoir l’acheter en boutique)'}
          </p>
          {leader && (
            <p className="lead">
              Record : <span className="mono strong">{formatTime(leader.timeMs)}</span> par <Link to={`/joueur/${leader.playerId}`} className="strong">{leader.pseudo}</Link>
            </p>
          )}
        </div>
        <Link to={`/poster?circuit=${id}`} className="btn btn-primary">Poster un temps ici</Link>
      </div>

      {!data ? (
        <Loading error={error} />
      ) : data.length === 0 ? (
        <p className="empty">Aucun temps sur ce circuit. Le record est à prendre !</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th className="num">#</th>
                <th>Joueur</th>
                <th className="num">Temps</th>
                <th className="num hide-sm">Écart</th>
                <th className="num">Médaille</th>
                <th className="proof-h"><span className="hide-sm">Preuves</span></th>
                <th className="hide-sm">Date</th>
              </tr>
            </thead>
            <tbody>
              {data.map((e, i) => (
                <Fragment key={e.timeId}>
                {/* Ligne de palier sous le dernier joueur de chaque médaille (Nicolas, 2026-12-04) */}
                {sepsBetween(id, i === 0 ? 0 : tierOf(id, data[i - 1].timeMs), tierOf(id, e.timeMs))}
                <tr className={e.playerId === session?.userId ? 'is-me' : ''}>
                  <td className="num"><RankCell rank={e.rank} /></td>
                  <td><PlayerLink id={e.playerId} pseudo={e.pseudo} country={e.country} /></td>
                  <td className="num mono strong">{formatTime(e.timeMs)}</td>
                  <td className="num mono muted hide-sm">{leader && e.rank > 1 ? `+${((e.timeMs - leader.timeMs) / 1000).toFixed(3)}` : ''}</td>
                  <td className="num"><span className="medal-chip"><span className="medal-dot" style={{ background: medalFor(e.courseId, e.timeMs).color }} /> {medalFor(e.courseId, e.timeMs).name}</span></td>
                  <td className="proofs">
                    <ProofPills photo={e.proofUrl} video={e.videoUrl} time={formatTime(e.timeMs)} pseudo={e.pseudo} onVideo={() => void api.trackEvent('video_watch', String(e.timeId))} />
                  </td>
                  <td className="hide-sm muted date-cell">{formatShortDate(e.createdAt)}</td>
                </tr>
                </Fragment>
              ))}
              {data.length > 0 && sepsBetween(id, tierOf(id, data[data.length - 1].timeMs), MEDALS.length - 1)}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function tierOf(courseId: string, ms: number): number {
  return MEDALS.indexOf(medalFor(courseId, ms))
}

/* Lignes des médailles de from à to - 1 (Cuivre n'a pas de ligne : c'est tout temps validé). */
function sepsBetween(courseId: string, from: number, to: number) {
  return MEDALS.slice(from, to).filter((m) => m.pct !== Infinity).map((m) => <MedalSep key={m.id} courseId={courseId} m={m} />)
}

function MedalSep({ courseId, m }: { courseId: string; m: (typeof MEDALS)[number] }) {
  const lim = medalLimit(courseId, m)
  return (
    <tr className={`msep m-${m.id}`} style={{ ['--mc' as string]: m.color }}>
      <td colSpan={7}>
        <span className="msep-in"><span className="msep-label">
          <span className="medal-dot" style={{ background: m.color }} />
          <b>{m.name}</b>
          <span className="msep-t">{lim ? <>à partir de <span className="mono">{formatTime(lim)}</span></> : 'pour tout temps validé'}</span>
        </span></span>
      </td>
    </tr>
  )
}


/* Pastille de preuve (Nicolas, 2026-12-04) : une seule par ligne, la vidéo remplace la photo. Grises, discrètes. */
function ProofPills({ photo, video, time, pseudo, onVideo }: { photo?: string | null; video?: string | null; time: string; pseudo: string; onVideo: () => void }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const k = (ev: KeyboardEvent) => { if (ev.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open])
  if (!photo && !video) return null
  return (
    <span className="pp-row">
      {photo && !video && (
        <span className="pp-wrap">
          <button type="button" className="pp pp-photo" onClick={() => setOpen(true)} aria-label={`Photo du temps de ${pseudo}`}>
            <svg viewBox="0 0 24 24" aria-hidden><path d="M4 7h3l2-2.5h6L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z" /><circle cx="12" cy="13" r="3.6" /></svg>
          </button>
          <span className="pp-pop" aria-hidden><img src={photo} alt="" loading="lazy" /><small>Clique pour agrandir</small></span>
        </span>
      )}
      {video && (
        <span className="pp-wrap">
          <a className="pp pp-video" href={video} target="_blank" rel="noreferrer" onClick={onVideo} aria-label={`Vidéo du temps de ${pseudo} sur YouTube`}>
            <svg viewBox="0 0 24 24" aria-hidden><path d="M8 5.5v13l10.5-6.5z" /></svg>
          </a>
          <span className="pp-tip" aria-hidden>Voir la vidéo sur YouTube ↗</span>
        </span>
      )}
      {open && photo && (
        <span className="pp-lightbox" role="dialog" aria-label="Photo de preuve" onClick={() => setOpen(false)}>
          <span className="pp-lb-in" onClick={(ev) => ev.stopPropagation()}>
            <img src={photo} alt={`Photo du temps ${time} de ${pseudo}`} />
            <span className="pp-lb-cap"><b>{pseudo}</b> · <span className="mono">{time}</span></span>
            <button type="button" className="pp-lb-x" onClick={() => setOpen(false)} aria-label="Fermer">✕</button>
          </span>
        </span>
      )}
    </span>
  )
}
