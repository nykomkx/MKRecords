import { useEffect, useRef, useState } from 'react'
import { detectScreen, isPortraitScreen, rotateSource, type Pt, type Quad, type Source } from '../lib/screenCrop'
import { guessTurn } from '../lib/readTimes'

// Fenêtre de recadrage : le site propose un cadre sur l'écran, le joueur peut tirer les 4 coins.
// Il peut aussi tourner la photo ; si elle semble couchée ou à l'envers, le site propose de la remettre droite.
export function CropEditor({ img: img0, url: url0, onDone, onCancel }: {
  img: Source
  url: string
  onDone: (q: Quad | null, img: Source) => void // null = garder la photo entière ; img = photo tournée ou non
  onCancel: () => void
}) {
  const [view, setView] = useState(() => ({ img: img0, url: url0, ...detectScreen(img0) }))
  const { img, url, found } = view
  const [quad, setQuad] = useState<Quad>(view.quad)
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<number | null>(null)
  const turned = useRef(0) // nombre de fois où la photo a été tournée
  const urls = useRef<string[]>([])
  // Proposition du site : quart de tour à faire, ou « side » (couchée, sens inconnu).
  const [hint, setHint] = useState<number | 'side' | null>(null)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
      urls.current.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [])

  // Au départ : la photo est-elle de travers ? (écran plus haut que large, puis lecture des chiffres dans chaque sens)
  useEffect(() => {
    let off = false
    const sideways = view.found && isPortraitScreen(img0, view.quad)
    if (sideways) setHint('side')
    void guessTurn(img0, view.found ? view.quad : null, sideways, () => off || turned.current > 0).then((d) => {
      if (off || turned.current > 0) return
      if (d) setHint(d)
      else if (d === 0) setHint(null)
    })
    return () => { off = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function turn(deg: number) {
    turned.current++
    setHint(null)
    const c = rotateSource(img, deg)
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.92))
    if (!blob) return
    const u = URL.createObjectURL(blob)
    urls.current.push(u)
    const d = detectScreen(c)
    setView({ img: c, url: u, ...d })
    setQuad(d.quad)
  }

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
        {hint !== null && (
          <div className="crop-hint">
            {hint === 'side' ? (
              <span>🔄 Ta photo semble couchée : tourne-la avec les flèches pour la remettre droite.</span>
            ) : (
              <>
                <span>🔄 Ta photo semble {hint === 180 ? 'à l’envers' : 'couchée'}.</span>
                <button type="button" className="btn btn-primary" onClick={() => void turn(hint)}>Remettre droite</button>
              </>
            )}
          </div>
        )}
        <div className="crop-rotate">
          <button type="button" className={`btn btn-ghost${hint === 270 || hint === 'side' ? ' glow' : ''}`} onClick={() => void turn(270)} aria-label="Tourner la photo vers la gauche">↺ À gauche</button>
          <button type="button" className={`btn btn-ghost${hint === 90 || hint === 'side' ? ' glow' : ''}`} onClick={() => void turn(90)} aria-label="Tourner la photo vers la droite">À droite ↻</button>
        </div>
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
          <button type="button" className="btn btn-primary btn-lg" onClick={() => onDone(quad, img)}>Valider le cadre</button>
          <button type="button" className="btn btn-ghost btn-lg" onClick={() => onDone(null, img)}>Garder la photo entière</button>
          <button type="button" className="crop-cancel" onClick={onCancel}>Annuler</button>
        </div>
      </div>
    </div>
  )
}
