import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CourseThumb, Loading, PlayerLink, useData, useSession } from '../components/common'
import { api } from '../lib/api'
import { COURSE_BY_ID, COURSES } from '../lib/courses'
import { formatNumber, formatTime } from '../lib/rules'
import type { RankingKind } from '../lib/rankings'
import { RankingTable, RankingTabs, useRankings } from './Ranking'

export default function Home() {
  const { session } = useSession()
  const stats = useData(() => api.getStats(), [])
  const { rankings, error: rankError } = useRankings()
  const [kind, setKind] = useState<RankingKind>('temps')
  const recent = useData(() => api.getRecentRecords(6), [])

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">Mario Kart World · Contre-la-montre · 150cc</p>
          <h1>
            Chaque milliseconde <span className="accent">compte</span>.
          </h1>
          <p className="lead">
            Poste tes meilleurs temps sur les {COURSES.length} circuits, grimpe au classement, gagne de l'XP, monte de niveau
            et débloque des badges.
          </p>
          <div className="hero-actions">
            <Link to="/poster" className="btn btn-hot btn-lg">Poster un temps</Link>
            {!session && <Link to="/connexion" className="btn btn-ghost btn-lg">Créer mon compte</Link>}
            {session && <Link to="/circuits" className="btn btn-ghost btn-lg">Voir les circuits</Link>}
          </div>
        </div>
        <div className="hero-stats">
          <div className="stat">
            <span className="stat-num">{stats.data ? formatNumber(stats.data.players) : '…'}</span>
            <span className="stat-label">pilotes classés</span>
          </div>
          <div className="stat">
            <span className="stat-num">{stats.data ? formatNumber(stats.data.times) : '…'}</span>
            <span className="stat-label">temps validés</span>
          </div>
          <div className="stat">
            <span className="stat-num">{COURSES.length}</span>
            <span className="stat-label">circuits</span>
          </div>
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <h2>Top 10</h2>
            <Link to={`/classement?type=${kind}`} className="more">Tout voir →</Link>
          </div>
          <RankingTabs kind={kind} onChange={setKind} />
          {rankings ? <RankingTable rows={rankings[kind].slice(0, 10)} kind={kind} compact /> : <Loading error={rankError} />}
        </section>

        <section className="card" style={{ '--dot': 'var(--pink)' } as React.CSSProperties}>
          <div className="card-head">
            <h2>Derniers records</h2>
            <Link to="/circuits" className="more">Circuits →</Link>
          </div>
          {recent.data ? (
            recent.data.length ? (
              <ul className="record-list">
                {recent.data.map((r) => (
                  <li key={r.timeId}>
                    <Link to={`/circuit/${r.courseId}`} className="record-course">
                      <CourseThumb id={r.courseId} size="sm" />
                      <span>{COURSE_BY_ID[r.courseId]?.name}</span>
                    </Link>
                    <span className="record-who">
                      <PlayerLink id={r.playerId} pseudo={r.pseudo} country={r.country} />
                    </span>
                    <span className="mono strong">{formatTime(r.timeMs)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty">Aucun record pour l'instant.</p>
            )
          ) : (
            <Loading error={recent.error} />
          )}
        </section>
      </div>

      <section className="how">
        <h2>Comment ça marche</h2>
        <ol className="steps">
          <li>
            <b>Connecte-toi</b> avec Discord ou ton e-mail, puis donne ton pseudo, ton pays et ton code ami Switch.
          </li>
          <li>
            <b>Poste ton temps</b> en contre-la-montre 150cc. Pour entrer dans le top 10, ajoute une photo de l'écran de fin.
          </li>
          <li>
            <b>Gagne des points</b> selon ta place sur chaque circuit : jusqu'à 2 000 pour un n°1.
          </li>
          <li>
            <b>Monte de niveau</b> et collectionne les badges, de Débutant à Légende.
          </li>
        </ol>
      </section>
    </>
  )
}
