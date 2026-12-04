import { Link } from 'react-router-dom'
import { CourseThumb } from '../components/common'
import { courseGroups } from '../lib/courses'
import { Champi } from '../components/Secrets'

export default function Courses() {
  return (
    <>
      <div className="page-head">
        <h1>Circuits <Champi spot="circuits" /></h1>
        <p className="lead">Choisis un circuit pour voir son classement et poster ton temps.</p>
      </div>
      {courseGroups().map((g) => (
        <section key={g.name} className="cup">
          <h2 className="cup-title">
            <span aria-hidden>{g.emoji}</span> {g.name}
          </h2>
          <div className="course-grid">
            {g.courses.map((c) => (
              <Link key={c.id} to={`/circuit/${c.id}`} className="course-card">
                <CourseThumb id={c.id} />
                <span className="course-name">{c.name}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  )
}
