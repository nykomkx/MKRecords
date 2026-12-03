import { Link } from 'react-router-dom'
import { Loading, PlayerLink, RankCell, useData } from '../components/common'
import { api } from '../lib/api'
import { COURSES } from '../lib/courses'
import { formatNumber } from '../lib/rules'
import type { RankedPlayer } from '../lib/types'

export function RankingTable({ rows, compact = false }: { rows: RankedPlayer[]; compact?: boolean }) {
  if (rows.length === 0) return <p className="empty">Personne n'a encore posté de temps. Sois le premier !</p>
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th className="num">#</th>
            <th>Joueur</th>
            <th className="num">Score</th>
            {!compact && <th className="num hide-sm">Circuits</th>}
            {!compact && <th className="num hide-sm">Top 10</th>}
            <th className="num">🏆</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="num"><RankCell rank={r.position} /></td>
              <td><PlayerLink id={r.id} pseudo={r.pseudo} country={r.country} xp={r.peakXp} /></td>
              <td className="num mono strong">{formatNumber(r.score)}</td>
              {!compact && <td className="num hide-sm">{r.coursesPlayed}/{COURSES.length}</td>}
              {!compact && <td className="num hide-sm">{r.top10s}</td>}
              <td className="num">{r.records || '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function Ranking() {
  const { data, error } = useData(() => api.getGlobalRanking(500), [])
  return (
    <>
      <div className="page-head">
        <h1>Classement général</h1>
        <p className="lead">
          Le score additionne les points de ton meilleur temps sur chaque circuit, selon ta place actuelle.
          Il bouge à chaque nouveau temps, le tien ou celui des autres. <Link to="/regles">Voir le barème</Link>
        </p>
      </div>
      {data ? <RankingTable rows={data} /> : <Loading error={error} />}
    </>
  )
}
