import { Link } from 'react-router-dom'
import { CourseThumb, useData, useSession } from '../components/common'
import { api } from '../lib/api'
import { medalFor } from '../lib/medals'
import { courseGroups } from '../lib/courses'
import { Champi } from '../components/Secrets'

export default function Courses() {
  // Ta médaille sur chaque circuit, pour voir d'un coup d'œil où progresser (Nicolas, 2026-12-04).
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
                  return <span className="course-medal" title={`Ta médaille : ${m.name}`} style={{ ['--mc' as string]: m.color }}>{m.name}</span>
                })()}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  )
}
