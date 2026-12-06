import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { Loading, useSession, useWallet } from '../components/common'
import { api } from '../lib/api'
import { COURSE_BY_ID, COURSES, pickerGroups } from '../lib/courses'
import { compressSource, loadImage } from '../lib/image'
import { warpScreen, type Quad, type Source } from '../lib/screenCrop'
import { CropEditor } from '../components/CropEditor'
import { matchesPhoto, readTimes, type PhotoTimes } from '../lib/readTimes'
import { coinLines, isRecord, MEDAL_SHADES, medalFor, PHOTO_COINS, VIDEO_COINS, type Medal } from '../lib/medals'
import { formatTime, formatTimeInput, parseTime, PROOF_RANK, PROOF_REQUIRED } from '../lib/rules'
import type { SubmitResult } from '../lib/types'
import { Champi } from '../components/Secrets'
import { ProofExample } from '../components/ProofExample'
import { play } from '../lib/sound'

const nf = (n: number) => n.toLocaleString('fr-FR')
const BY_NAME = [...COURSES].sort((a, b) => a.name.localeCompare(b.name, 'fr'))

function MedalBall({ medal, big = false, rank }: { medal: Medal; big?: boolean; rank?: number | null }) {
  const [a, b, c] = MEDAL_SHADES[medal.id]
  return (
    <span className={big ? 'medal-big' : 'medal-ball'} style={{ background: `radial-gradient(circle at 35% 30%, ${a}, ${b} 58%, ${c})`, '--glow': b } as React.CSSProperties} aria-hidden>
      {rank ? <span className="medal-rank" style={{ fontSize: rank >= 100 ? 42 : rank >= 10 ? 54 : undefined }}><small>n°</small>{rank}</span> : '★'}
    </span>
  )
}

interface Win {
  result: SubmitResult
  timeMs: number
  courseId: string
  medal: Medal
  lines: [string, number][]
  video: boolean
  newMedal: boolean
}

export default function Submit() {
  const { session, loading, refresh } = useSession()
  const { wallet, refreshWallet } = useWallet()
  const [params] = useSearchParams()
  const groups = useMemo(() => pickerGroups(), [])
  const [courseId, setCourseId] = useState(params.get('circuit') ?? '')
  const [groupIdx, setGroupIdx] = useState(() => Math.max(0, groups.findIndex((g) => g.courses.some((c) => c.id === courseId))))
  const [timeText, setTimeText] = useState('')
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoTimes, setPhotoTimes] = useState<PhotoTimes | null>(null) // temps lus sur la photo
  const [reading, setReading] = useState(false)
  const readPromise = useRef<Promise<PhotoTimes> | null>(null)
  const [waitRead, setWaitRead] = useState(false)
  const [mismatchOk, setMismatchOk] = useState(false)
  const readId = useRef(0)
  const [cropping, setCropping] = useState<{ img: Source; url: string } | null>(null)
  const [videoUrl, setVideoUrl] = useState('')
  const [rank, setRank] = useState<number | null>(null)
  const [myBest, setMyBest] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [win, setWin] = useState<Win | null>(null)
  const cupsRef = useRef<HTMLDivElement>(null)

  const timeMs = parseTime(timeText)
  useEffect(() => setMismatchOk(false), [timeMs])
  const me = session?.profile?.id

  // Mon meilleur temps actuel sur ce circuit (pour ne donner les jetons d'un rang qu'une fois).
  useEffect(() => {
    setMyBest(null)
    if (!courseId || !me) return
    api.getCourseLeaderboard(courseId).then((list) => setMyBest(list.find((e) => e.playerId === me)?.timeMs ?? null)).catch(() => {})
  }, [courseId, me])

  useEffect(() => {
    setRank(null)
    if (!courseId || !timeMs) return
    const t = setTimeout(() => api.previewRank(courseId, timeMs).then(setRank).catch(() => {}), 250)
    return () => clearTimeout(t)
  }, [courseId, timeMs])

  if (loading) return <Loading />
  if (!session) return <Navigate to="/connexion" replace />
  if (!session.profile) return <Navigate to="/bienvenue" replace />

  const group = groups[groupIdx]
  const needsProof = PROOF_REQUIRED && rank !== null && rank <= PROOF_RANK
  const medal = courseId && timeMs ? medalFor(courseId, timeMs) : null
  const before = myBest !== null && courseId ? medalFor(courseId, myBest) : null
  const notBetter = myBest !== null && timeMs !== null && timeMs >= myBest
  const lines = medal ? coinLines(medal, before, wallet?.paidToday ?? 0, !!photo && !videoUrl.trim()) : []
  const total = lines.reduce((a, l) => a + l[1], 0)

  function chooseCourse(id: string) {
    setCourseId(id)
    const gi = groups.findIndex((g) => g.courses.some((c) => c.id === id))
    if (gi >= 0 && !groups[gi].courses.some((c) => c.id === courseId)) setGroupIdx(gi)
  }

  async function onPhoto(file: File | undefined) {
    setError(null)
    if (!file) return
    if (!file.type.startsWith('image/')) return setError("Ce fichier n'est pas une image.")
    setPhotoBusy(true)
    try {
      const img = await loadImage(file)
      setCropping({ img, url: URL.createObjectURL(file) })
    } catch {
      setError('Impossible d’ouvrir cette photo.')
    } finally {
      setPhotoBusy(false)
    }
  }

  async function onCropped(q: Quad | null, img: Source) {
    if (!cropping) return
    const { url } = cropping
    setCropping(null)
    setPhotoBusy(true)
    try {
      // Laisse l'écran se mettre à jour avant le calcul.
      await new Promise((r) => setTimeout(r, 30))
      const blob = await compressSource(q ? warpScreen(img, q) : img)
      setPhoto(blob)
      setPhotoUrl(URL.createObjectURL(blob))
      // Lecture des temps sur la photo, en arrière-plan.
      const id = ++readId.current
      setPhotoTimes(null)
      setMismatchOk(false)
      setReading(true)
      const pr = readTimes(blob)
      readPromise.current = pr
      void pr.then((t) => {
        if (readId.current !== id) return
        setPhotoTimes(t)
        setReading(false)
      })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      URL.revokeObjectURL(url)
      setPhotoBusy(false)
    }
  }

  function cancelCrop() {
    if (cropping) URL.revokeObjectURL(cropping.url)
    setCropping(null)
  }

  const photoMatch = photo ? matchesPhoto(photoTimes, timeMs) : null

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!courseId) return setError('Choisis un circuit.')
    if (!timeMs) return setError('Écris ton temps comme sur l’écran du jeu, par exemple 1:52.384.')
    if (notBetter) return setError(`Ton meilleur temps ici est déjà ${formatTime(myBest!)}. Seul un temps plus rapide compte.`)
    if (needsProof && !photo) return setError('Ce temps entre dans le top 10 : ajoute une photo de l’écran du circuit (menu du contre-la-montre).')
    const video = videoUrl.trim()
    if (video && !/^https:\/\//.test(video)) return setError('Le lien vidéo doit commencer par https://')
    // La lecture de la photo n'est pas finie : on l'attend avant d'envoyer, sinon la vérification serait sautée.
    let match = photoMatch
    if (photo && reading && readPromise.current && !mismatchOk) {
      setWaitRead(true)
      const t = await readPromise.current
      setWaitRead(false)
      match = matchesPhoto(t, timeMs)
    }
    if (match === false && !mismatchOk) return setError('Le temps tapé ne semble pas correspondre à la photo, ou la lecture automatique n\'arrive pas à la lire. Vérifie ton temps, ou touche « Envoyer quand même, la photo est conforme ».')
    setBusy(true)
    try {
      const result = await api.submitTime({ courseId, timeMs, photo, videoUrl: video || null })
      setWin({ result, timeMs, courseId, medal: medal!, lines, video: !!video && (lines[0]?.[1] ?? 0) > 0, newMedal: !before || medal!.pct < before.pct })
      await refresh()
      await refreshWallet()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function again() {
    setWin(null)
    setTimeText('')
    setPhoto(null)
    readId.current++
    setPhotoTimes(null)
    setReading(false)
    setPhotoUrl(null)
    setVideoUrl('')
    setMyBest(win?.timeMs ?? null)
  }

  return (
    <div className="submit-page">
      <div className="page-head">
        <h1>Poster un temps <Champi spot="poster" /></h1>
        <p className="lead">Contre-la-montre, 150cc. Seul ton meilleur temps sur chaque circuit compte.</p>
      </div>
      <form className="submit-form" onSubmit={onSubmit}>
        <section className="card step">
          <div className="step-label"><b>1</b> Circuit</div>
          <label className="pick">
            <span className="sr-only">Choisir le circuit dans la liste</span>
            <select value={courseId} onChange={(e) => chooseCourse(e.target.value)}>
              <option value="">Choisis un circuit (A à Z)…</option>
              {BY_NAME.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <div className="or"><span>ou par coupe</span></div>
          <div className="cup-pills" ref={cupsRef} role="group" aria-label="Coupes">
            {groups.map((g, i) => (
              <button
                type="button"
                key={g.name}
                className="cup-pill"
                style={{ '--c': g.colors[0] } as React.CSSProperties}
                aria-pressed={i === groupIdx}
                onClick={(e) => { setGroupIdx(i); e.currentTarget.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }) }}
              >
                {g.emoji} {g.short}
              </button>
            ))}
          </div>
          <div className="tiles">
            {group.courses.map((c) => (
              <button
                type="button"
                key={c.id}
                className="tile"
                style={{ '--c': group.colors[0], '--c2': group.colors[1] } as React.CSSProperties}
                aria-pressed={c.id === courseId}
                onClick={() => setCourseId(c.id)}
              >
                <span className="nm">{c.name}</span>
                <span className="ok">✓</span>
              </button>
            ))}
          </div>
        </section>

        <section className="card step">
          <label className="step-label" htmlFor="time"><b>2</b> Ton temps</label>
          <input
            id="time"
            className="time-big"
            inputMode="numeric"
            pattern="[0-9:.]*"
            autoComplete="off"
            maxLength={8}
            placeholder="1:52.384"
            value={timeText}
            onChange={(e) => setTimeText(formatTimeInput(e.target.value))}
          />
          <p className="hint">Tape seulement les chiffres, par exemple 152384 pour 1:52.384. Les : et le . se mettent tout seuls.</p>
          <div className={`live ${needsProof ? 'hot' : ''}`} aria-live="polite">
            {!courseId ? (
              <div><strong>Choisis d’abord un circuit</strong></div>
            ) : !timeMs || !medal ? (
              <div><strong>Écris ton temps</strong><small>Par exemple 1:52.384</small></div>
            ) : notBetter ? (
              <div><strong>Pas mieux que ton record</strong><small>Ton meilleur temps ici : {formatTime(myBest!)}</small></div>
            ) : (
              <>
                <MedalBall medal={medal} />
                <div>
                  <strong>{isRecord({ rank: rank ?? 0, courseId, timeMs }) ? 'Nouveau record de France !' : `Rang ${medal.name}${rank ? ` · n°${rank}` : ''}`}</strong>
                  <small>{needsProof ? 'Top 10 : la photo est obligatoire.' : 'Publié tout de suite.'}</small>
                  <span className="gain"><span className="coin" />+{nf(total)} jetons</span>
                </div>
              </>
            )}
          </div>
        </section>

        <section className="card step">
          <div className="step-label">
            <b>3</b> Preuves {needsProof ? <em className="req">photo obligatoire</em> : <em className="opt">photo facultative</em>} <span className="bonus"><span className="coin" />+{PHOTO_COINS} jetons</span>
          </div>
          <label className="upload">
            <input type="file" accept="image/*" onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = '' }} />
            {photoUrl ? <img src={photoUrl} alt="Aperçu de ta photo" /> : <span>{photoBusy ? 'Préparation de la photo…' : '📷 Prendre ou choisir une photo de l’écran du circuit'}</span>}
          </label>
          {cropping && <CropEditor img={cropping.img} url={cropping.url} onDone={onCropped} onCancel={cancelCrop} />}
          <p className="hint">
            Une photo au téléphone suffit, tant que tout se lit bien.
            {photo && ` Photo réduite à ${Math.round(photo.size / 1024)} Ko.`}
          </p>
          {photo && reading && <p className="photo-check wait">Lecture du temps sur la photo…</p>}
          {photoMatch === true && <p className="photo-check ok">✓ Le temps correspond à la photo.</p>}
          {photoMatch === false && (
            <p className="photo-check warn">
              ⚠️ Le temps tapé ({formatTime(timeMs!)}) ne semble pas correspondre à la photo, ou la lecture automatique n'arrive pas à la lire.
              {mismatchOk ? ' Il sera envoyé quand même.' : ' Vérifie ton temps.'}
              {!mismatchOk && <button type="button" className="crop-cancel" onClick={() => { setMismatchOk(true); setError(null) }}>Envoyer quand même, la photo est conforme</button>}
            </p>
          )}
          <ProofExample compact />
          <label className="video-label" htmlFor="video">
            Lien vidéo <em className="opt">facultatif</em> <span className="bonus"><span className="coin" />+{VIDEO_COINS} jetons</span>
          </label>
          <input id="video" type="url" placeholder="https://youtu.be/…" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} />
          <p className="hint">Le staff regarde chaque vidéo avant de la publier. Les {VIDEO_COINS} jetons arrivent une fois la vidéo validée, à la place des {PHOTO_COINS} de la photo. Les preuves rapportent seulement quand le temps rapporte.</p>
        </section>

        {error && <p className="notice error">{error}</p>}
        <button className="btn btn-primary btn-lg send" disabled={busy || photoBusy || waitRead}>{waitRead ? 'Lecture de la photo…' : busy ? 'Envoi…' : 'Envoyer mon temps'}</button>
      </form>

      {win && <WinScreen win={win} onAgain={again} />}
    </div>
  )
}

function WinScreen({ win, onAgain }: { win: Win; onAgain: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const again = useRef<HTMLButtonElement>(null)
  const pending = win.result.status === 'pending'
  const record = isRecord({ rank: win.result.rank ?? 0, courseId: win.courseId, timeMs: win.timeMs })
  const total = win.lines.reduce((a, l) => a + l[1], 0)
  const [count, setCount] = useState(0)
  const course = COURSE_BY_ID[win.courseId]

  useEffect(() => {
    again.current?.focus()
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const k = reduce ? 1 : Math.min(1, Math.max(0, (now - t0 - 700) / 1100))
      setCount(Math.round(total * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    play(win.newMedal ? 'medal' : 'post')
    if (!reduce && canvas.current) confetti(canvas.current, record ? 260 : win.medal.id === 'cuivre' ? 40 : 150, MEDAL_SHADES[win.medal.id])
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onAgain()
    document.addEventListener('keydown', onKey)
    return () => { cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey) }
  }, [])

  return (
    <div className="win" role="dialog" aria-modal="true" aria-labelledby="winTitle">
      <canvas ref={canvas} />
      <div className="win-in">
        <div className="rays" />
        <MedalBall medal={win.medal} big rank={win.result.rank} />
        <h2 id="winTitle">{pending ? 'Temps en vérification' : record ? 'Nouveau record de France !' : `Rang ${win.medal.name} !`}</h2>
        <p className="sub">
          <span className="mono">{formatTime(win.timeMs)}</span> sur {course?.name}
        </p>
        <div className="total"><span className="coin" />+{nf(count)}</div>
        <div className="lines">
          {win.lines.map(([label, n]) => (
            <div className="line" key={label}><span>{label}</span><span>+{nf(n)}</span></div>
          ))}
          {pending && (
            <div className="line wait"><span>Top 10 : ta photo va être vérifiée. Les jetons arrivent une fois le temps validé.</span></div>
          )}
          {win.video && (
            <div className="line wait"><span>Lien vidéo · en vérification par le staff</span><span>+{VIDEO_COINS} plus tard</span></div>
          )}
        </div>
        <div className="acts">
          <button ref={again} className="p" onClick={onAgain}>Poster un autre temps</button>
          <Link className="g" to={`/circuit/${win.courseId}`}>Voir le classement du circuit</Link>
        </div>
      </div>
    </div>
  )
}

function confetti(cv: HTMLCanvasElement, n: number, shades: [string, string, string]) {
  const ctx = cv.getContext('2d')
  if (!ctx) return
  const d = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight
  cv.width = W * d
  cv.height = H * d
  ctx.setTransform(d, 0, 0, d, 0, 0)
  const cols = [shades[1], shades[0], '#ff2e7e', '#2457ff', '#ffc41f', '#10b981']
  const P = Array.from({ length: n }, () => ({ x: W / 2, y: H * 0.3, vx: (Math.random() - 0.5) * 13, vy: -Math.random() * 13 - 3, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3, s: 5 + Math.random() * 6, c: cols[(Math.random() * cols.length) | 0] }))
  let last = performance.now(), life = 0
  const step = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000) * 60
    last = now
    life += dt
    ctx.clearRect(0, 0, W, H)
    for (const p of P) {
      p.vy += 0.32 * dt; p.vx *= 0.99; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore()
    }
    if (life < 260 && cv.isConnected) requestAnimationFrame(step)
    else ctx.clearRect(0, 0, W, H)
  }
  requestAnimationFrame(step)
}
