import { useState } from 'react'
import example from '../assets/preuve-exemple.jpg'

/** Seul modèle de photo accepté (Nicolas, 2026-12-05) : icône du circuit + temps détaillé tour par tour. */
export function ProofExample({ compact = false }: { compact?: boolean }) {
  const [big, setBig] = useState(false)
  return (
    <figure className={`proof-example${compact ? ' compact' : ''}`}>
      <button type="button" className="proof-example-img" onClick={() => setBig(true)} aria-label="Agrandir l’exemple">
        <img src={example} alt="Exemple de photo acceptée : Vallée fantôme 3, temps 2:16.595 avec les 5 tours" />
        <span className="proof-ok">✓ Photo acceptée</span>
      </button>
      <figcaption>
        <b>Seul ce type de photo est accepté :</b> l’écran du circuit en contre-la-montre, où l’on voit <b>l’icône et le nom du circuit</b> et
        <b> ton temps détaillé tour par tour</b>. Toute autre photo est refusée.
      </figcaption>
      {big && (
        <div className="proof-zoom" role="dialog" aria-modal="true" onClick={() => setBig(false)}>
          <img src={example} alt="Exemple de photo acceptée, en grand" />
          <span>Touche pour fermer</span>
        </div>
      )}
    </figure>
  )
}
