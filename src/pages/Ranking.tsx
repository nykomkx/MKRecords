import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Loading, PlayerLink, RankCell, useData, useSession } from '../components/common'
import { api } from '../lib/api'
import { COURSES } from '../lib/courses'
import { computeRankings, formatTotal, RANKING_KINDS, type GeneralRow, type RankingKind } from '../lib/rankings'
import { Champi } from '../components/Secrets'

export function useRankings() {
  const { data, error } = useData(() => api.getAllEntries(), [])
  const rankings = useMemo(() => (data ? computeRankings(data) : null), [data])
  return { rankings, entries: data, error }
}

export function RankingTabs({ kind, onChange }: { kind: RankingKind; onChange: (k: RankingKind) => void }) {
  return (
    <div className="tabs" role="tablist">
      {RANKING_KINDS.map((k) => (
        <button key={k.id} role="tab" aria-selected={kind === k.id} className={`tab tab-${k.id}`} onClick={() => onChange(k.id)}>
          {k.label}
        </button>
      ))}
    </div>
  )
}

export function RankingTable({ rows, kind, compact = false }: { rows: GeneralRow[]; kind: RankingKind; compact?: boolean }) {
  if (rows.length === 0)
    return <p className="empty">{kind === 'records' ? 'Aucun record pour l’instant.' : kind === 'medailles' ? 'Personne n’a encore de médaille Bronze ou mieux.' : 'Personne n’a encore posté de temps. Sois le premier !'}</p>
  const leader = rows[0]
  const { session } = useSession()
  const me = session?.profile?.id
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th className="num">#</th>
            <th>Joueur</th>
            {kind === 'temps' && <th className="num">Temps total</th>}
            {kind === 'temps' && !compact && <th className="num hide-sm">Écart</th>}
            {kind === 'records' && <th className="num">🥇</th>}
            {kind === 'records' && <th className="num">🥈</th>}
            {kind === 'records' && <th className="num">🥉</th>}
            {kind === 'medailles' && <th className="num">Points</th>}
            {kind === 'medailles' && <th className="num" title="Diamant"><span className="medal-dot" style={{ background: '#2bb3ff' }} /></th>}
            {kind === 'medailles' && <th className="num" title="Or"><span className="medal-dot" style={{ background: '#ffc41f' }} /></th>}
            {kind === 'medailles' && !compact && <th className="num hide-sm" title="Argent"><span className="medal-dot" style={{ background: '#a9b6cf' }} /></th>}
            {kind === 'medailles' && !compact && <th className="num hide-sm" title="Bronze"><span className="medal-dot" style={{ background: '#ff9a52' }} /></th>}
            {!compact && <th className="num hide-sm">Circuits</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.playerId} className={r.playerId === me ? 'is-me' : undefined}>
              <td className="num"><RankCell rank={r.position} /></td>
              <td><PlayerLink id={r.playerId} pseudo={r.pseudo} country={r.country} /></td>
              {kind === 'temps' && <td className="num mono strong">{formatTotal(r.totalMs)}</td>}
              {kind === 'temps' && !compact && (
                <td className="num mono muted hide-sm">{r.position > 1 ? `+${((r.totalMs - leader.totalMs) / 1000).toFixed(3)}` : ''}</td>
              )}
              {kind === 'records' && <td className="num strong">{r.firsts}</td>}
              {kind === 'records' && <td className="num">{r.seconds}</td>}
              {kind === 'records' && <td className="num">{r.thirds}</td>}
              {kind === 'medailles' && <td className="num strong">{r.medalScore}</td>}
              {kind === 'medailles' && <td className="num">{r.diamants}</td>}
              {kind === 'medailles' && <td className="num">{r.ors}</td>}
              {kind === 'medailles' && !compact && <td className="num hide-sm">{r.argents}</td>}
              {kind === 'medailles' && !compact && <td className="num hide-sm">{r.bronzes}</td>}
              {!compact && <td className="num hide-sm">{r.coursesPlayed}/{COURSES.length}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function Ranking() {
  const [params, setParams] = useSearchParams()
  const kind = (RANKING_KINDS.find((k) => k.id === params.get('type'))?.id ?? 'temps') as RankingKind
  const { rankings, error } = useRankings()
  const info = RANKING_KINDS.find((k) => k.id === kind)!
  return (
    <>
      <div className="page-head">
        <h1>Classements <Champi spot="classement" /></h1>
        <RankingTabs kind={kind} onChange={(k) => setParams({ type: k }, { replace: true })} />
        <p className="lead">
          {info.help} <Link to="/regles">Voir les règles</Link>
        </p>
      </div>
      {rankings ? <RankingTable rows={rankings[kind]} kind={kind} /> : <Loading error={error} />}
    </>
  )
}
