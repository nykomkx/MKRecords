import { COURSES } from '../lib/courses'
import { MEDALS } from '../lib/medals'
import { RANKING_KINDS } from '../lib/rankings'

const COINS: [string, string][] = [
  ['Venir sur le site', '10 par jour'],
  ['7 jours de suite', '+50'],
  ['Temps validé', '15'],
  ['Lien vidéo validé par le staff', '+10'],
  ['Médaille Bronze, Argent, Or, Diamant (une seule fois par circuit)', '10, 25, 50, 100'],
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
          <h2>Médailles</h2>
          <p>
            Sur chaque circuit, ton meilleur temps est comparé au temps de référence (le record de France). Plus tu en es proche,
            meilleure est la médaille. Une médaille gagnée est à toi pour toujours, et elle compte aussi pour celles en dessous.
          </p>
          <table className="table small-table">
            <tbody>
              {MEDALS.map((m) => (
                <tr key={m.id}>
                  <td><span className="medal-dot" style={{ background: m.color }} /> {m.name}</td>
                  <td className="num">{m.pct === Infinity ? 'n’importe quel temps' : `jusqu’à ${String(m.pct).replace('.', ',')} % du record`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card">
          <h2>Pièces</h2>
          <p>Les pièces servent à acheter des bannières dans la boutique. Pas de vrai argent : tout se gagne en jouant.</p>
          <table className="table small-table">
            <tbody>
              {COINS.map(([what, much]) => (
                <tr key={what}><td>{what}</td><td className="num mono strong">{much}</td></tr>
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
          <li>Une vidéo n'est jamais obligatoire. Le staff regarde chaque vidéo avant de la publier, et les 10 pièces arrivent une fois la vidéo validée.</li>
          <li>Un seul compte par joueur : ton code ami Switch ne peut servir qu'à un compte. Les doubles comptes et les faux temps sont exclus.</li>
        </ul>
      </section>
    </>
  )
}
