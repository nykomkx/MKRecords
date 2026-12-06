import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Banner } from '../components/Banner'
import { Framed, Pseudo, usePlayerStyle } from '../components/Styled'
import { CourseThumb, Loading, RankCell, useData, useSession, useWallet } from '../components/common'
import { Champi, useSecrets } from '../components/Secrets'
import { ShowcaseBar, SuccessGrid, TitleList, TitleTip } from '../components/Trophies'
import { completion, computeUnlocks, shownShowcase, shownTitle, SUCCESSES, TITLES } from '../lib/achievements'
import { api } from '../lib/api'
import { COURSE_BY_ID } from '../lib/courses'
import { formatTotal } from '../lib/rankings'
import { useRankings } from './Ranking'
import { formatDate, formatTime } from '../lib/rules'
import { medalFor } from '../lib/medals'
import { BANNERS } from '../lib/banners'
import { MyCollection, type CollKind } from './Collection'
import { COSMETICS } from '../lib/cosmetics'
import { play } from '../lib/sound'

const STATUS: Record<string, string> = { approved: 'Validé', pending: 'En vérification', rejected: 'Refusé' }
type Tab = 'temps' | 'succes' | 'titres' | 'bannieres'

function MedalChip({ courseId, timeMs }: { courseId: string; timeMs: number }) {
  const m = medalFor(courseId, timeMs)
  return <span className="medal-chip" title={m.name}><span className="medal-dot" style={{ background: m.color }} /> <span className="mc-long">{m.name}</span></span>
}

export default function Player() {
  const { id = '' } = useParams()
  const { session } = useSession()
  const { unlock } = useSecrets()
  const [params] = useSearchParams()
  const askTab = params.get('onglet') === 'bannieres' ? 'bannieres' : 'temps'
  const [tab, setTab] = useState<Tab>(askTab)
  const [collKind, setCollKind] = useState<CollKind>('banniere')
  const { data: res, error } = useData(async () => ({ d: await api.getPlayer(id) }), [id, session?.profile?.score])
  const prog = useData(() => api.getProgress(id), [id])
  const { rankings, entries: allEntries } = useRankings()
  const progress = prog.data
  const d = res?.d
  const unlocks = useMemo(
    () => (progress && d ? computeUnlocks({ playerId: id, progress, entries: d.entries, allEntries: allEntries ?? undefined, rankings }) : null),
    [progress, d, id, allEntries, rankings],
  )

  // Jetons des succès : encaissées quand le joueur regarde son propre profil (une seule fois par succès).
  const { wallet, refreshWallet } = useWallet()
  const otherStyle = usePlayerStyle(id)
  const [gain, setGain] = useState(0)
  useEffect(() => {
    if (!unlocks || !session?.profile || session.profile.id !== id) return
    let alive = true
    api.claimSuccesses([...unlocks.successes]).then((n) => {
      if (alive && n > 0) { setGain(n); play('exploit'); void refreshWallet(); setTimeout(() => alive && setGain(0), 6000) }
    }).catch(() => {})
    return () => { alive = false }
  }, [unlocks, session?.profile, id, refreshWallet])

  // Petits secrets : profils regardés, profil de Nyko, profil de l'Empereur, son propre profil.
  const meId = session?.profile?.id
  // Tant que le nouveau profil charge, on garde l'ancien à l'écran : on attend le bon.
  const pseudo = d?.player.id === id ? d.player.pseudo : undefined
  useEffect(() => setTab(askTab), [id, askTab])
  const isEmperor = !!pseudo && rankings?.temps[0]?.playerId === id
  useEffect(() => {
    if (!meId || !pseudo) return
    if (meId === id) void api.trackEvent('self_view')
    else {
      void api.trackEvent('profile', id)
      if (pseudo.toLowerCase() === 'nyko') unlock('chez-nyko')
    }
  }, [meId, id, pseudo]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (meId && meId !== id && isEmperor) unlock('fan')
  }, [meId, id, isEmperor, unlock])

  if (!res) return <Loading error={error} />
  if (!d) return <p className="empty">Ce joueur n'existe pas.</p>
  const { player, entries, myTimes } = d
  const pos = (k: 'temps' | 'records' | 'medailles') => rankings?.[k].find((r) => r.playerId === player.id)
  const tTotal = pos('temps')
  const isMe = session?.userId === player.id
  const pStyle = isMe && wallet ? { n: wallet.nameStyle, f: wallet.frameStyle } : otherStyle
  const nRecords = entries.filter((e) => e.rank === 1).length
  const medalPts = entries.reduce((a, e) => a + medalFor(e.courseId, e.timeMs).value, 0)
  const sorted = [...entries].sort((a, b) => a.rank - b.rank || a.courseId.localeCompare(b.courseId))
  const title = progress && unlocks ? shownTitle(progress, unlocks) : null
  const showcase = progress && unlocks ? shownShowcase(progress, unlocks) : []
  const pct = progress && unlocks ? completion(progress, unlocks) : null

  const wear = async (tid: string | null) => {
    await api.setTitle(tid)
    play(tid ? 'title' : 'remove')
    prog.reload()
  }
  const setCase = async (ids: string[]) => {
    const before = progress?.showcase.length ?? 0
    await api.setShowcase(ids)
    play(ids.length > before ? 'title' : ids.length < before ? 'remove' : 'tab')
    prog.reload()
  }

  return (
    <>
      {gain > 0 && <div className="daily-toast" role="status"><span className="coin" /> <span><b>+{gain} jetons</b> · exploits débloqués</span></div>}
      <section className="pcard">
        <div className={`hero-profile${showcase.length ? ' has-case' : ''}`}>
          <Banner id={isMe && wallet?.equipped ? wallet.equipped : player.bannerId} className="hp-banner" />
          <div className="hp-shade" />
          <div className="hp-content">
            {/* Le cadre de la photo suit la rareté du titre équipé (Nicolas, 2026-12-06). */}
            {/* Un cadre acheté en boutique remplace l'anneau du titre (Nicolas, 2026-12-06). */}
            <Framed frame={pStyle.f} className="hp-fr">
              <div className={`hp-avatar ${pStyle.f ? 'ring-off' : `ring-${title ? title.rar : 'none'}`}`} aria-hidden>
                <b>{player.avatarUrl ? <img src={player.avatarUrl} alt="" referrerPolicy="no-referrer" /> : player.pseudo.slice(0, 1).toUpperCase()}</b>
              </div>
            </Framed>
            <div className="hp-who">
              <h1>
                <span className="hp-name" style={{ ['--len' as string]: Math.max(player.pseudo.length, 6) }}><Pseudo style={pStyle.n} text={player.pseudo} /></span>
                <Champi spot="profil" />
              </h1>
              {title ? <TitleTip t={title} style={{ ['--n' as string]: title.name.length }} />
                : isMe ? <button className="hp-title hp-title-empty" onClick={() => { setCollKind('titre'); setTab('bannieres') }}>+ Équiper un titre</button> : null}
            </div>
          </div>
          {showcase.length > 0 && (
            <ShowcaseBar items={showcase} onRemove={isMe && progress ? (id) => setCase(progress.showcase.filter((x) => x !== id)) : undefined} />
          )}
        </div>
        <div className="pstats">
          {/* Les 3 classements, dans l’ordre Rangs, Records, Temps total (Nicolas, 2026-12-06) ; au même format : la place en gros, le détail en petit (Nicolas, 2026-12-04). */}
          <div className={pos('medailles')?.position === 1 ? 'top1' : ''}><b>{pos('medailles') ? `#${pos('medailles')!.position}` : '–'}</b><span>Rangs<small>{medalPts} point{medalPts > 1 ? 's' : ''}</small></span></div>
          <div className={pos('records')?.position === 1 ? 'top1' : ''}><b>{pos('records') ? `#${pos('records')!.position}` : '–'}</b><span>Records<small>{nRecords} record{nRecords > 1 ? 's' : ''}</small></span></div>
          <div className={tTotal?.position === 1 ? 'top1' : ''}>{tTotal ? <><b>#{tTotal.position}</b><span>Temps total<small>{formatTotal(tTotal.totalMs)}</small></span></>
            /* Pas encore les 48 circuits : « 6/48 » en gros avec une mini-barre, au lieu d'un tiret (Nicolas, 2026-12-06). */
            : <><b>{entries.length}<i>/48</i></b><span className="pbar pbar-mini" aria-hidden><i style={{ width: `${(entries.length / 48) * 100}%` }} /></span><span>Temps total<small>circuits joués</small></span></>}</div>
          <div className={`pstats-pct${pct !== null && pct >= 100 ? ' pct-done' : ''}`}><b>{pct === null ? '–' : `${pct} %`}</b>{pct !== null && <span className="pbar" aria-hidden><i style={{ width: `${Math.min(100, pct)}%` }} /></span>}<span>Complétion{pct !== null && pct > 100 ? <small>Exploits cachés : bonus</small> : null}</span></div>
        </div>
        {/* Plus de pastille « #1 » : les places sont juste en dessous. réseaux et Paramètres sous la carte, hors de la bannière ; plus de « Inscrit le » (Nicolas, 2026-12-06). */}
        {(player.youtubeUrl || player.twitchUrl || isMe) && <div className="pnets">
          {player.youtubeUrl && <a href={player.youtubeUrl} target="_blank" rel="noreferrer" className="pnet yt"><svg viewBox="0 0 24 24"><path d="M9 7.5v9l7.5-4.5z" /></svg>YouTube</a>}
          {player.twitchUrl && <a href={player.twitchUrl} target="_blank" rel="noreferrer" className="pnet tw"><svg viewBox="0 0 24 24"><path d="M5 3 4 6.5V19h4v2.5h2.5L13 19h3.5L20 15.5V3zm13 11.5L15.5 17h-4L9 19.5V17H6V5h12zM15 7.5h-2v5h2zm-5 0H8v5h2z" /></svg>Twitch</a>}
          {isMe && <Link to="/mon-profil" className="pnet set"><svg viewBox="0 0 24 24"><path d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3h-4l-.4 2.7a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1L11 21h4l.4-2.7a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)" /></svg>Paramètres</Link>}
        </div>}
      </section>

      <div className="seg" role="tablist">
        <button role="tab" aria-selected={tab === 'temps'} onClick={() => setTab('temps')}>Meilleurs temps</button>
        <button role="tab" aria-selected={tab === 'succes'} onClick={() => setTab('succes')}>
          Exploits {unlocks && <small>{unlocks.successes.size}/{SUCCESSES.length}</small>}
        </button>
        {isMe && (
          <button role="tab" aria-selected={tab === 'bannieres'} onClick={() => setTab('bannieres')}>
            Collection {wallet && <small>{wallet.owned.length + (wallet.cosmetics?.length ?? 0) + (unlocks?.titles.size ?? 0)}/{BANNERS.length + COSMETICS.length + TITLES.length}</small>}
          </button>
        )}
        {!isMe && <button role="tab" aria-selected={tab === 'titres'} onClick={() => setTab('titres')}>
          Titres {unlocks && <small>{unlocks.titles.size}/{TITLES.length}</small>}
        </button>}
      </div>

      {tab === 'temps' && (
        <section className="card">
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
                    <th className="num"><span className="mc-long">Rang</span></th>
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
      )}

      {tab === 'succes' && (
        <section className="card">
          {unlocks && progress ? (
            <SuccessGrid unlocks={unlocks} isMe={isMe} showcase={progress.showcase.filter((x) => unlocks.successes.has(x))} onShowcase={isMe ? setCase : undefined} />
          ) : <Loading error={prog.error} />}
        </section>
      )}

      {tab === 'bannieres' && isMe && (
        <section className="card">
          {/* Les titres sont rangés dans la Collection, avec bannières, couleurs et cadres (Nicolas, 2026-12-06). */}
          <MyCollection kind={collKind} setKind={setCollKind} titles={unlocks && progress ? (
            <TitleList unlocks={unlocks} isMe current={title?.id ?? null} onWear={wear} lost={progress?.lostTitles ?? []} />
          ) : <Loading error={prog.error} />} />
        </section>
      )}

      {tab === 'titres' && !isMe && (
        <section className="card">
          {unlocks && progress ? (
            <TitleList unlocks={unlocks} isMe={isMe} current={title?.id ?? null} onWear={isMe ? wear : undefined} lost={progress?.lostTitles ?? []} />
          ) : <Loading error={prog.error} />}
        </section>
      )}

      {tab === 'temps' && isMe && myTimes && myTimes.length > 0 && (
        <section className="card">
          <h2>Mes derniers envois</h2>
          <ul className="sent-list">
            {/* Les temps en attente ou refusés, puis seulement les 5 derniers validés (Nicolas, 2026-12-04). */}
            {myTimes.filter((t) => t.status !== 'approved' || myTimes.filter((o) => o.status === 'approved').indexOf(t) < 5).map((t) => (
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
