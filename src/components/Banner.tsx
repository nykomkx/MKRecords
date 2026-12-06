import { useEffect } from 'react'
import { BANNER_BY_ID, DEFAULT_BANNER } from '../lib/banners'
import { startBannerFx } from '../lib/bannerFx'

/** Une bannière, dessinée en CSS (et en canvas pour les plus animées), exactement comme dans l'atelier. */
export function Banner({ id, className = '' }: { id: string | null | undefined; className?: string }) {
  useEffect(() => startBannerFx(), [])
  const b = BANNER_BY_ID[id ?? ''] ?? BANNER_BY_ID[DEFAULT_BANNER]
  const [a, bb, c] = b.cols.split('|')
  const style = { ...(a ? { '--a': a } : {}), ...(bb ? { '--b': bb } : {}), ...(c ? { '--c': c } : {}) } as React.CSSProperties
  const p = b.pat
  return (
    <div className={`bn p-${p} ${className}`} style={style} aria-hidden>
      <i />
      {p.startsWith('nova') && (
        <>
          <b />
          <s />
          <u />
        </>
      )}
      {p === 'stars' && <canvas className="fx-sun" />}
      {p.startsWith('aurora') && <canvas className="fx-aurora" />}
      {(p === 'luxe' || p.startsWith('rainbow')) && <canvas className="fx-deco" />}
      {p.startsWith('gloire') && <canvas className="fx-gloire" />}
    </div>
  )
}
