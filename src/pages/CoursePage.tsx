import { Link, Navigate, useParams } from 'react-router-dom'
import { Loading, PlayerLink, RankCell, useData, useSession } from '../components/common'
import { api } from '../lib/api'
import { COURSE_BY_ID, RECORD_TITLES } from '../lib/courses'
import { formatDate, formatTime } from '../lib/rules'
import { MEDALS, medalFor, medalLimit } from '../lib/medals'
import { Fragment } from 'react'
import { Champi } from '../components/Secrets'

export default function CoursePage() {
  const { id = '' } = useParams()
  const course = COURSE_BY_ID[id]
  const { session } = useSession()
  const { data, error } = useData(() => api.getCourseLeaderboard(id), [id])
  if (!course) return <Navigate to="/circuits" replace />
  const leader = data?.[0]

  return (
    <>
      <div className="course-head">
        <div>
          <p className="eyebrow">{course.cup}</p>
          <h1>{course.name} <Champi spot="circuit" /></h1>
          <p className="record-title" title="Titre gagné pour toujours dès que tu postes un temps sur ce circuit">
            🏷️ Titre du circuit : <b>{RECORD_TITLES[id]}</b> (débloqué en postant un temps ici)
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
                <th className="hide-sm">Preuve</th>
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
                  <td className="hide-sm proofs">
                    {e.proofUrl && <a href={e.proofUrl} target="_blank" rel="noreferrer" title="Photo">📷</a>}
                    {e.videoUrl && <a href={e.videoUrl} target="_blank" rel="noreferrer" title="Vidéo" onClick={() => void api.trackEvent('video_watch', String(e.timeId))}>🎥</a>}
                  </td>
                  <td className="hide-sm muted">{formatDate(e.createdAt)}</td>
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

/* Lignes des médailles de from à to - 1 (Fer n'a pas de ligne : c'est tout temps validé). */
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

