import { BADGES, formatNumber, TIERS } from '../lib/rules'
import { COURSES } from '../lib/courses'
import { RANKING_KINDS } from '../lib/rankings'

const POINTS: [string, number][] = [
  ['1er', 2000], ['2e', 800], ['3e', 650], ['4e et 5e', 500], ['6e à 10e', 350], ['11e à 25e', 150], ['26e à 50e', 75], ['51e et au-delà', 25],
]

export default function Rules() {
  return (
    <>
      <div className="page-head">
        <h1>Règles</h1>
        <p className="lead">Contre-la-montre de Mario Kart World, 150cc, sur les {COURSES.length} circuits.</p>
      </div>

      <section className="card">
        <h2>Trois classements généraux</h2>
        <ul className="plain">
          {RANKING_KINDS.map((k) => (
            <li key={k.id}><b>{k.label} :</b> {k.help}</li>
          ))}
        </ul>
      </section>

      <div className="grid-2">
        <section className="card">
          <h2>Points par place</h2>
          <p>
            Sur chaque circuit, seul ton meilleur temps compte. Il rapporte les points de ta place <b>actuelle</b> : si quelqu'un
            te dépasse, tes points baissent. Ton score est la somme sur tous les circuits (maximum {formatNumber(COURSES.length * 2000)}).
          </p>
          <table className="table small-table">
            <tbody>
              {POINTS.map(([r, p]) => (
                <tr key={r}><td>{r}</td><td className="num mono strong">{formatNumber(p)}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card">
          <h2>Niveaux</h2>
          <p>
            Ton niveau suit le meilleur score que tu aies jamais atteint : il ne redescend jamais. Une vidéo ajoute 20 % des points
            du circuit, pour le niveau seulement.
          </p>
          <table className="table small-table">
            <tbody>
              {TIERS.map((t) => (
                <tr key={t.name}>
                  <td><span className="tier-dot" style={{ background: t.color }} /> {t.name}</td>
                  <td className="muted">niv. {t.from === t.to ? t.from : `${t.from} à ${t.to}`}</td>
                  <td className="num mono">{formatNumber(t.xp)} XP</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="card">
        <h2>Preuves</h2>
        <ul className="plain">
          <li>Hors du top 10, ton temps est publié tout de suite. La photo est facultative.</li>
          <li>Pour entrer dans le top 10 d'un circuit, une photo de l'écran de fin est obligatoire (le temps et le circuit doivent se lire). Le temps est publié après vérification.</li>
          <li>Une vidéo n'est jamais obligatoire, mais elle rapporte de l'XP en plus.</li>
          <li>Un seul compte par joueur : ton code ami Switch ne peut servir qu'à un compte. Les doubles comptes et les faux temps sont exclus.</li>
        </ul>
      </section>

      <section className="card">
        <h2>Badges</h2>
        <div className="badge-grid">
          {BADGES.map((b) => (
            <div key={b.id} className="badge on">
              <span className="badge-icon" aria-hidden>{b.icon}</span>
              <span className="badge-name">{b.name}</span>
              <span className="badge-how">{b.how}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
