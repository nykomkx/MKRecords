import { useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { Loading, useSession } from '../components/common'
import { api } from '../lib/api'
import { COURSE_BY_ID, courseGroups } from '../lib/courses'
import { compressImage } from '../lib/image'
import { formatTime, parseTime, PROOF_RANK } from '../lib/rules'
import { medalFor } from '../lib/medals'
import type { SubmitResult } from '../lib/types'

export default function Submit() {
  const { session, loading, refresh } = useSession()
  const [params] = useSearchParams()
  const [courseId, setCourseId] = useState(params.get('circuit') ?? '')
  const [timeText, setTimeText] = useState('')
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [videoUrl, setVideoUrl] = useState('')
  const [rank, setRank] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<SubmitResult | null>(null)

  const timeMs = parseTime(timeText)

  useEffect(() => {
    setRank(null)
    if (!courseId || !timeMs) return
    const t = setTimeout(() => api.previewRank(courseId, timeMs).then(setRank).catch(() => {}), 250)
    return () => clearTimeout(t)
  }, [courseId, timeMs])

  if (loading) return <Loading />
  if (!session) return <Navigate to="/connexion" replace />
  if (!session.profile) return <Navigate to="/bienvenue" replace />

  const needsProof = rank !== null && rank <= PROOF_RANK

  async function onPhoto(file: File | undefined) {
    setError(null)
    if (!file) return
    setPhotoBusy(true)
    try {
      const blob = await compressImage(file)
      setPhoto(blob)
      setPhotoUrl(URL.createObjectURL(blob))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setPhotoBusy(false)
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!courseId) return setError('Choisis un circuit.')
    if (!timeMs) return setError('Écris ton temps comme sur l’écran du jeu, par exemple 1:52.384.')
    if (needsProof && !photo) return setError('Ce temps entre dans le top 10 : ajoute une photo de l’écran de fin.')
    const video = videoUrl.trim()
    if (video && !/^https:\/\//.test(video)) return setError('Le lien vidéo doit commencer par https://')
    setBusy(true)
    try {
      setResult(await api.submitTime({ courseId, timeMs, photo, videoUrl: video || null }))
      await refresh()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function reset() {
    setResult(null)
    setTimeText('')
    setPhoto(null)
    setPhotoUrl(null)
    setVideoUrl('')
  }

  if (result) {
    return (
      <div className="card result-card">
        {result.status === 'approved' ? (
          <>
            <div className="result-emoji">🏁</div>
            <h1>Temps validé !</h1>
            <p className="lead">
              Tu es <b>n°{result.rank}</b> sur {COURSE_BY_ID[courseId]?.name} : médaille{' '}
              <b>{medalFor(courseId, timeMs ?? 0).name}</b>.
            </p>
          </>
        ) : (
          <>
            <div className="result-emoji">🔍</div>
            <h1>Temps en vérification</h1>
            <p className="lead">
              Ce temps te placerait <b>n°{result.rank}</b> sur {COURSE_BY_ID[courseId]?.name}. Comme il entre dans le top 10,
              ta photo va être vérifiée. Il apparaîtra au classement dès qu'il sera validé.
            </p>
          </>
        )}
        <div className="hero-actions center">
          <button className="btn btn-primary" onClick={reset}>Poster un autre temps</button>
          <Link to={`/circuit/${courseId}`} className="btn btn-ghost">Voir le classement du circuit</Link>
          <Link to={`/joueur/${session.profile.id}`} className="btn btn-ghost">Mon profil</Link>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="page-head">
        <h1>Poster un temps</h1>
        <p className="lead">Contre-la-montre, 150cc. Seul ton meilleur temps sur chaque circuit compte.</p>
      </div>
      <form className="card form" onSubmit={onSubmit}>
        <label className="field">
          <span>Circuit</span>
          <select value={courseId} onChange={(e) => setCourseId(e.target.value)} required>
            <option value="">Choisis un circuit…</option>
            {courseGroups().map((g) => (
              <optgroup key={g.name} label={g.name}>
                {g.courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Ton temps</span>
          <input
            className="mono time-input"
            inputMode="decimal"
            placeholder="1:52.384"
            value={timeText}
            onChange={(e) => setTimeText(e.target.value)}
            required
          />
          <small>Minutes, secondes et millièmes, comme sur l'écran de fin.</small>
        </label>

        {timeMs && courseId && rank !== null && (
          <div className={`preview ${needsProof ? 'hot' : ''}`}>
            {formatTime(timeMs)} te placerait <b>n°{rank}</b> : médaille <b>{medalFor(courseId, timeMs).name}</b>.
            {needsProof ? ' C’est le top 10 : la photo est obligatoire.' : ' Publié tout de suite.'}
          </div>
        )}

        <div className="field">
          <span>Photo de l'écran de fin {needsProof ? <em className="req">obligatoire</em> : <em>facultative</em>}</span>
          <label className="upload">
            <input type="file" accept="image/*" onChange={(e) => onPhoto(e.target.files?.[0])} />
            {photoUrl ? (
              <img src={photoUrl} alt="Aperçu de la photo" />
            ) : (
              <span>{photoBusy ? 'Réduction de la photo…' : '📷 Prendre ou choisir une photo'}</span>
            )}
          </label>
          <small>
            Une photo au téléphone suffit, tant que le temps et le circuit se lisent bien.
            {photo && ` Photo réduite à ${Math.round(photo.size / 1024)} Ko.`}
          </small>
        </div>

        <label className="field">
          <span>Lien vidéo <em>facultatif, +10 pièces une fois vérifié par le staff</em></span>
          <input type="url" placeholder="https://youtu.be/…" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} />
        </label>

        {error && <p className="notice error">{error}</p>}
        <button className="btn btn-primary btn-lg" disabled={busy || photoBusy}>
          {busy ? 'Envoi…' : 'Envoyer mon temps'}
        </button>
      </form>
    </>
  )
}
