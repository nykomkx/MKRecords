import { Link, useNavigate } from 'react-router-dom'
import { CourseThumb, useData, useSession } from '../components/common'
import { api } from '../lib/api'
import { medalFor } from '../lib/medals'
import { courseGroups, COURSES } from '../lib/courses'
import { Champi } from '../components/Secrets'

const BY_NAME = [...COURSES].sort((a, b) => a.name.localeCompare(b.name, 'fr'))

export default function Courses() {
  const navigate = useNavigate()
  // Ton rang sur chaque circuit, pour voir d'un coup d'œil où progresser (Nicolas, 2026-12-04).
  const { session } = useSession()
  const me = session?.profile?.id
  const mine = useData(async () => (me ? await api.getPlayer(me) : null), [me])
  const best = new Map((mine.data?.entries ?? []).map((e) => [e.courseId, e.timeMs]))
  return (
    <>
      <div className="page-head">
        <h1>Circuits <Champi spot="circuits" /></h1>
        <p className="lead">Choisis un circuit pour voir son classement et poster ton temps.</p>
      </div>
      {/* Menu A à Z comme sur « Poster un temps » (Nicolas, 2026-12-06). */}
      <label className="pick courses-pick">
        <span className="sr-only">Choisir le circuit dans la liste</span>
        <select value="" onChange={(e) => e.target.value && navigate(`/circuit/${e.target.value}`)}>
          <option value="">Choisis un circuit (A à Z)…</option>
          {BY_NAME.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </label>
      {courseGroups().map((g) => (
        <section key={g.name} className="cup">
          <h2 className="cup-title">
            <span aria-hidden className="cup-emoji">{g.emoji}</span> {g.name}
          </h2>
          <div className="course-grid">
            {g.courses.map((c) => (
              <Link key={c.id} to={`/circuit/${c.id}`} className="course-card">
                <CourseThumb id={c.id} />
                <span className="course-name">{c.name}</span>
                {best.has(c.id) && (() => {
                  const m = medalFor(c.id, best.get(c.id)!)
                  return <span className="course-medal" title={`Ton rang : ${m.name}`} style={{ ['--mc' as string]: m.color }}>{m.name}</span>
                })()}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  )
}
