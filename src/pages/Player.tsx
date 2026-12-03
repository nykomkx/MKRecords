import { Link, useParams } from 'react-router-dom'
import { CourseThumb, LevelBar, Loading, RankCell, useData, useSession } from '../components/common'
import { api } from '../lib/api'
import { COURSE_BY_ID, COURSES } from '../lib/courses'
import { countryName } from '../lib/countries'
import { formatTotal } from '../lib/rankings'
import { useRankings } from './Ranking'
import { BADGES, flag, formatDate, formatTime } from '../lib/rules'
import { medalFor } from '../lib/medals'

const STATUS: Record<string, string> = { approved: 'Validé', pending: 'En vérification', rejected: 'Refusé' }

function MedalChip({ courseId, timeMs }: { courseId: string; timeMs: number }) {
  const m = medalFor(courseId, timeMs)
  return <span className="medal-chip"><span className="medal-dot" style={{ background: m.color }} /> {m.name}</span>
}

export default function Player() {
  const { id = '' } = useParams()
  const { session } = useSession()
  const { data: res, error } = useData(async () => ({ d: await api.getPlayer(id) }), [id, session?.profile?.score])
  const { rankings } = useRankings()
  if (!res) return <Loading error={error} />
  if (!res.d) return <p className="empty">Ce joueur n'existe pas.</p>
  const { player, entries, badges, myTimes } = res.d
  const pos = (k: 'temps' | 'records' | 'medailles') => rankings?.[k].find((r) => r.playerId === player.id)
  const tTotal = pos('temps')
  const isMe = session?.userId === player.id
  const owned = new Map(badges.map((b) => [b.id, b.earnedAt]))
  const sorted = [...entries].sort((a, b) => a.rank - b.rank || a.courseId.localeCompare(b.courseId))

  return (
    <>
      <section className="profile-head card">
        <div className="avatar" aria-hidden>
          {player.pseudo.slice(0, 1).toUpperCase()}
        </div>
        <div className="profile-id">
          <h1>{player.pseudo}</h1>
          <p className="muted">
            {flag(player.country)} {countryName(player.country)} · inscrit le {formatDate(player.createdAt)}
          </p>
          <p className="links">
            {player.youtubeUrl && <a href={player.youtubeUrl} target="_blank" rel="noreferrer" className="pill yt">YouTube</a>}
            {player.twitchUrl && <a href={player.twitchUrl} target="_blank" rel="noreferrer" className="pill tw">Twitch</a>}
            {player.mkcUrl && <a href={player.mkcUrl} target="_blank" rel="noreferrer" className="pill">MK Central</a>}
            {isMe && <Link to="/mon-profil" className="pill">Modifier mon profil</Link>}
            {isMe && <button className="pill" onClick={() => api.signOut()}>Se déconnecter</button>}
          </p>
        </div>
        <LevelBar xp={player.peakXp} />
      </section>

      <div className="stat-row">
        <div className="stat">
          <span className="stat-num">{tTotal ? `n°${tTotal.position}` : '–'}</span>
          <span className="stat-label">au temps total{tTotal ? ` · ${formatTotal(tTotal.totalMs)}` : ''}</span>
        </div>
        <div className="stat">
          <span className="stat-num">{entries.filter((e) => e.rank === 1).length}</span>
          <span className="stat-label">records{pos('records') ? ` · n°${pos('records')!.position}` : ''}</span>
        </div>
        <div className="stat">
          <span className="stat-num">{entries.filter((e) => medalFor(e.courseId, e.timeMs).id === 'diamant').length}</span>
          <span className="stat-label">Diamant{pos('medailles') ? ` · n°${pos('medailles')!.position} aux médailles` : ''}</span>
        </div>
        <div className="stat"><span className="stat-num">{entries.length}/{COURSES.length}</span><span className="stat-label">circuits joués</span></div>
      </div>

      <section className="card">
        <h2>Badges <span className="muted small">{owned.size}/{BADGES.length}</span></h2>
        <div className="badge-grid">
          {BADGES.map((b) => (
            <div key={b.id} className={`badge ${owned.has(b.id) ? 'on' : 'off'}`} title={b.how}>
              <span className="badge-icon" aria-hidden>{b.icon}</span>
              <span className="badge-name">{b.name}</span>
              <span className="badge-how">{b.how}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Meilleurs temps</h2>
        {sorted.length === 0 ? (
          <p className="empty">{isMe ? <>Aucun temps validé pour l'instant. <Link to="/poster">Poste ton premier temps</Link> !</> : 'Aucun temps validé pour l’instant.'}</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Circuit</th>
                  <th className="num">Place</th>
                  <th className="num">Temps</th>
                  <th className="num">Médaille</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((e) => (
                  <tr key={e.courseId}>
                    <td>
                      <Link to={`/circuit/${e.courseId}`} className="record-course">
                        <CourseThumb id={e.courseId} size="sm" /> {COURSE_BY_ID[e.courseId]?.name}
                      </Link>
                    </td>
                    <td className="num"><RankCell rank={e.rank} /></td>
                    <td className="num mono strong">{formatTime(e.timeMs)}</td>
                    <td className="num"><MedalChip courseId={e.courseId} timeMs={e.timeMs} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {isMe && myTimes && myTimes.length > 0 && (
        <section className="card">
          <h2>Mes envois</h2>
          <ul className="sent-list">
            {myTimes.slice(0, 30).map((t) => (
              <li key={t.id}>
                <span>{COURSE_BY_ID[t.courseId]?.name}</span>
                <span className="mono">{formatTime(t.timeMs)}</span>
                <span className={`status ${t.status}`}>{STATUS[t.status]}</span>
                <span className="muted small">{formatDate(t.createdAt)}{t.reviewNote ? ` · ${t.reviewNote}` : ''}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
