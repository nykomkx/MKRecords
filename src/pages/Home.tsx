import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CourseThumb, Loading, PlayerLink, useData, useSession } from '../components/common'
import { api } from '../lib/api'
import { COURSE_BY_ID, COURSES } from '../lib/courses'
import { formatNumber, formatTime } from '../lib/rules'
import type { RankingKind } from '../lib/rankings'
import { RankingTable, RankingTabs, useRankings } from './Ranking'
import mkwLogo from '../assets/mario-kart-world-logo.webp'
import { Champi } from '../components/Secrets'

export default function Home() {
  const { session } = useSession()
  const stats = useData(() => api.getStats(), [])
  const { rankings, error: rankError } = useRankings()
  const [kind, setKind] = useState<RankingKind>('temps')
  const recent = useData(() => api.getRecentRecords(6), [])

  return (
    <>
      <section className="hero hero-gp">
        <div className="hero-text">
          <img className="hero-logo" src={mkwLogo} alt="Mario Kart World" width={520} height={270} />
          <p className="eyebrow">Classement francophone contre-la-montre <Champi spot="accueil" /></p>
          <h1 className="sr-only">MK Records, le classement contre-la-montre de Mario Kart World</h1>
          <p className="lead">
            Poste tes meilleurs temps sur les {COURSES.length} circuits, décroche des médailles, gagne des pièces
            et débloque des récompenses.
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
        <section className="card card-band">
          <div className="card-head">
            <h2>Top 10</h2>
            <Link to={`/classement?type=${kind}`} className="more">Tout voir →</Link>
          </div>
          <RankingTabs kind={kind} onChange={setKind} />
          {rankings ? <RankingTable rows={rankings[kind].slice(0, 10)} kind={kind} compact /> : <Loading error={rankError} />}
        </section>

        <section className="card card-band band-warm">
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
            <b>Décroche des médailles</b> sur chaque circuit, de Fer à Diamant, selon ton écart avec le record de France.
          </li>
          <li>
            <b>Gagne des pièces</b> et débloque des récompenses.
          </li>
        </ol>
      </section>
    </>
  )
}
