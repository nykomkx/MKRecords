import { COURSES } from '../lib/courses'
import { MEDALS } from '../lib/medals'
import { Champi } from '../components/Secrets'
import { ProofExample } from '../components/ProofExample'

const COINS: [string, string][] = [
  ['Venir sur le site', '10 par jour'],
  ['7 jours de suite', '+50'],
  ['Premier temps sur un circuit', '15'],
  ['Amélioration de ton temps (5 payées par jour)', '15'],
  ['Photo de preuve (sur un temps qui rapporte)', '+5'],
  ['Vidéo validée par le staff (remplace la photo)', '+10'],
  ['Médaille Cuivre, une seule fois par circuit', '5'],
  ['Médaille Bronze / Argent / Or', '+10 / +20 / +30'],
  ['Médaille Émeraude / Saphir / Rubis', '+50 / +75 / +100'],
  ['Médaille Diamant', '+150'],
  ['Exploit commun / rare / épique', '10 / 30 / 75'],
  ['Exploit légendaire / mythique', '250 / 1 000'],
]

export default function Rules() {
  return (
    <>
      <div className="page-head">
        <h1>Règles <Champi spot="regles" /></h1>
        <p className="lead">Contre-la-montre de Mario Kart World, 150cc, sur les {COURSES.length} circuits.</p>
      </div>

      <section className="card">
        <h2>Les trois classements</h2>
        <p>Chaque classement récompense une façon différente d'être fort. Tu peux être bien placé dans l'un sans l'être dans les autres.</p>

        <h3>⏱️ Temps total</h3>
        <p>
          On additionne tes meilleurs temps sur les {COURSES.length} circuits. Le plus petit total gagne. Pour apparaître dans ce
          classement, il faut avoir posté un temps sur <b>chacun des {COURSES.length} circuits</b> : c'est le classement des joueurs complets.
        </p>

        <h3>👑 Records</h3>
        <p>
          On regarde ta <b>place</b> sur chaque circuit, face aux autres joueurs. Ce qui compte d'abord, c'est le nombre de circuits où
          tu es <b>n°1</b>. À égalité de n°1, on départage au nombre de 2e places, puis au nombre de 3e places.
        </p>
        <p className="example">
          Exemple : Léa est n°1 sur 3 circuits. Tom est n°1 sur 2 circuits mais 2e sur 10 circuits. Léa passe devant, car les n°1
          comptent avant tout. Il suffit d'une place sur un podium (1re, 2e ou 3e) pour apparaître dans ce classement.
        </p>

        <h3>🏅 Médailles</h3>
        <p>
          Sur chaque circuit, ta meilleure médaille rapporte des points : <b>Diamant 10</b>, <b>Rubis 8</b>, <b>Saphir 6</b>, <b>Émeraude 5</b>,
          <b>Or 4</b>, <b>Argent 3</b>, <b>Bronze 2</b>, <b>Cuivre 1</b>.
          On additionne tout, le plus gros total gagne. À égalité, celui qui a le plus de Diamant passe devant, puis le plus de Rubis, et ainsi de suite.
          Ici, les autres joueurs ne comptent pas : seul ton temps face au temps de référence compte.
        </p>
        <p className="example">
          Exemple : un joueur avec 30 médailles d'Argent a 30 × 3 = <b>90 points</b>. Il passe devant un joueur qui
          a 20 Or (80 points), mais derrière un joueur qui a 10 Diamant (100 points).
        </p>
      </section>

      <div className="grid-2">
        <section className="card">
          <h2>Médailles</h2>
          <p>
            Sur chaque circuit, ton meilleur temps est comparé au <b>temps de référence</b> (le record de France). Plus tu en es proche,
            meilleure est la médaille. Une médaille gagnée est à toi pour toujours, et elle compte aussi pour celles en dessous.
          </p>
          <p className="example">
            Exemple sur un circuit dont la référence est 2:00.000 : Rubis jusqu'à 2:01.500, Saphir jusqu'à 2:03.000, Émeraude jusqu'à
            2:04.500, Or jusqu'à 2:06.000, Argent jusqu'à 2:09.000, Bronze jusqu'à 2:12.000. Le <b>Diamant</b>, lui, se compare au
            <b>record du monde</b> : il faut être à moins de 0,5 % du record du monde, c'est le niveau du top 10 mondial.
          </p>
          <table className="table small-table">
            <tbody>
              {MEDALS.map((m) => (
                <tr key={m.id}>
                  <td><span className="medal-dot" style={{ background: m.color }} /> {m.name}</td>
                  <td className="num">{m.pct === Infinity ? 'n’importe quel temps' : `jusqu’à ${String(m.pct).replace('.', ',')} % plus lent${m.id === 'diamant' ? ' que le record du monde' : ''}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card">
          <h2>Jetons</h2>
          <p>Les jetons servent à acheter des bannières dans la boutique. Pas de vrai argent : tout se gagne en jouant.</p>
          <p className="example">Tu peux poster autant de temps que tu veux. Seules les 5 premières améliorations de la journée rapportent 15 jetons (tous circuits confondus) ; les médailles, elles, sont toujours payées.</p>
          <p className="example">Une médaille donne aussi les jetons de celles en dessous : un Saphir du premier coup rapporte 5 + 10 + 20 + 30 + 50 + 75 = 190 jetons. Si tu passes ensuite de Saphir à Rubis, tu touches les 100 qui manquent.</p>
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
          <li>Pour entrer dans le top 10 d'un circuit, une photo est obligatoire. Le temps est publié après vérification.</li>
          <li>Une vidéo n'est jamais obligatoire. Le staff regarde chaque vidéo avant de la publier, et les 10 jetons arrivent une fois la vidéo validée.</li>
          <li>Tout ce que le jeu permet est autorisé, raccourcis compris. <b>Interdit : toute forme de triche qui n'est pas prévue par le jeu, et tout glitch.</b> Un temps obtenu ainsi est supprimé, et le compte peut être banni.</li>
          <li>Un seul compte par joueur : ton code ami Switch ne peut servir qu'à un compte. Les doubles comptes et les faux temps sont exclus.</li>
          <li>Tu peux changer de pseudo une fois tous les 3 mois, pour que chacun s'y retrouve dans les classements.</li>
        </ul>
        <h3 className="rules-sub">La photo acceptée</h3>
        <ProofExample />
      </section>
    </>
  )
}
