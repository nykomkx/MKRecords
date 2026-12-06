import { useState } from 'react'
import example from '../assets/preuve-exemple.jpg'

/** Seul modèle de photo accepté (Nicolas, 2026-12-05) : écran du circuit (menu du contre-la-montre) ; détail tour par tour conseillé. */
export function ProofExample({ compact = false }: { compact?: boolean }) {
  const [big, setBig] = useState(false)
  return (
    <figure className={`proof-example${compact ? ' compact' : ''}`}>
      <button type="button" className="proof-example-img" onClick={() => setBig(true)} aria-label="Agrandir l’exemple">
        <img src={example} alt="Exemple de photo acceptée : Vallée fantôme 3, temps 2:16.595 avec les 5 tours" />
        <span className="proof-ok">✓ Photo acceptée</span>
      </button>
      {compact ? (
        <figcaption>
          <b>Exemple de photo acceptée :</b> l’écran du circuit dans le menu du contre-la-montre, curseur sur ton temps. Pas de photo de fin de course.
        </figcaption>
      ) : (
        <figcaption>
          <b>Un seul type de photo est accepté :</b> l’écran du circuit dans le menu du contre-la-montre (« Voir le classement » ou
          « Défier un fantôme »). On doit y voir <b>l’icône et le nom du circuit</b>, et <b>ton temps</b>. (La photo de l’écran de fin de
          course n’est pas acceptée.) <b>Conseil :</b> place le curseur sur ton temps pour afficher le détail tour par tour. Sans ce détail,
          la photo est tolérée, mais elle est plus facile à valider avec. Toute autre photo est refusée.
        </figcaption>
      )}
      {big && (
        <div className="proof-zoom" role="dialog" aria-modal="true" onClick={() => setBig(false)}>
          <img src={example} alt="Exemple de photo acceptée, en grand" />
          <span>Touche pour fermer</span>
        </div>
      )}
    </figure>
  )
}
