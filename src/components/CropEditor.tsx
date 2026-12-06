import { useEffect, useRef, useState } from 'react'
import { detectScreen, type Pt, type Quad, type Source } from '../lib/screenCrop'

// Fenêtre de recadrage : le site propose un cadre sur l'écran, le joueur peut tirer les 4 coins.
export function CropEditor({ img, url, onDone, onCancel }: {
  img: Source
  url: string
  onDone: (q: Quad | null) => void // null = garder la photo entière
  onCancel: () => void
}) {
  const [first] = useState(() => detectScreen(img))
  const [quad, setQuad] = useState<Quad>(first.quad)
  const found = first.found
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<number | null>(null)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  function at(e: React.PointerEvent): Pt {
    const r = box.current!.getBoundingClientRect()
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    }
  }
  function down(i: number, e: React.PointerEvent) {
    e.preventDefault()
    drag.current = i
    ;(e.target as Element).setPointerCapture(e.pointerId)
  }
  function move(e: React.PointerEvent) {
    const i = drag.current
    if (i === null) return
    const p = at(e)
    setQuad((q) => q.map((c, k) => (k === i ? p : c)) as Quad)
  }
  function up() {
    drag.current = null
  }

  const pts = quad.map((p) => `${p.x * 100},${p.y * 100}`).join(' ')
  const ratio = img.width / img.height

  return (
    <div className="crop-modal" role="dialog" aria-label="Recadrer la photo">
      <div className="crop-card">
        <p className="crop-title">{found ? 'Écran trouvé : ajuste les coins si besoin' : 'Place les 4 coins sur les bords de l’écran'}</p>
        <div className="crop-stage" ref={box} style={{ aspectRatio: String(ratio), width: `min(100%, ${(70 * ratio).toFixed(2)}vh)` }} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <img src={url} alt="" draggable={false} />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <defs>
              <mask id="crop-hole">
                <rect width="100" height="100" fill="#fff" />
                <polygon points={pts} fill="#000" />
              </mask>
            </defs>
            <rect width="100" height="100" fill="rgba(0,0,0,.55)" mask="url(#crop-hole)" />
            <polygon points={pts} fill="none" stroke="#ff2d55" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
          </svg>
          {quad.map((p, i) => (
            <button
              key={i}
              type="button"
              className="crop-handle"
              style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
              onPointerDown={(e) => down(i, e)}
              aria-label={`Coin ${i + 1}`}
            />
          ))}
        </div>
        <div className="crop-actions">
          <button type="button" className="btn btn-primary btn-lg" onClick={() => onDone(quad)}>Valider le cadre</button>
          <button type="button" className="btn btn-ghost btn-lg" onClick={() => onDone(null)}>Garder la photo entière</button>
          <button type="button" className="crop-cancel" onClick={onCancel}>Annuler</button>
        </div>
      </div>
    </div>
  )
}
