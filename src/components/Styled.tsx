import { useEffect, useState, type ReactNode } from 'react'
import { api } from '../lib/api'
import { COS_BY_ID } from '../lib/cosmetics'
import type { PlayerStyle } from '../lib/types'

/* Couleur de pseudo et cadre de photo de chaque joueur (Nicolas, 2026-12-06).
   Chargés une fois pour tout le site (seulement les joueurs qui en ont équipé un), puis gardés en mémoire. */
type Styles = Record<string, PlayerStyle>
let cache: Styles = {}
let loading: Promise<void> | null = null
const subs = new Set<(s: Styles) => void>()

function load(force = false) {
  if (loading && !force) return loading
  loading = api.getStyles().then((s) => {
    cache = s
    subs.forEach((f) => f(cache))
  }).catch(() => {})
  return loading
}

/** À appeler après avoir équipé ou retiré une couleur / un cadre. */
export function refreshStyles() {
  return load(true)
}

export function useStyles(): Styles {
  const [s, setS] = useState(cache)
  useEffect(() => {
    subs.add(setS)
    void load()
    return () => { subs.delete(setS) }
  }, [])
  return s
}

export function usePlayerStyle(id: string | undefined): PlayerStyle {
  const s = useStyles()
  return (id && s[id]) || {}
}

/** Le pseudo avec sa couleur (étincelles en plus pour le céleste). */
export function Pseudo({ style, text, className = '', title }: { style?: string | null; text: string; className?: string; title?: string }) {
  const def = style ? COS_BY_ID[style] : undefined
  if (!def) return <span className={className} title={title}>{text}</span>
  const inner = <span className={`${className} ns ns-${def.id.slice(3)}`} title={title}>{text}</span>
  if (def.rar !== 'celeste') return inner
  return <span className="ns-spk">{inner}<i /><i /><i /><i /><i /></span>
}

/** Une photo (ou l'initiale) entourée du cadre choisi. Sans cadre, on rend la photo telle quelle. */
export function Framed({ frame, children, className = '' }: { frame?: string | null; children: ReactNode; className?: string }) {
  const def = frame ? COS_BY_ID[frame] : undefined
  if (!def) return <>{children}</>
  const k = def.id.slice(3)
  return (
    <span className={`fr fr-${k} ${className}`}>
      {k === 'laurier' && <Laurels />}
      {(k === 'orbite' || k === 'gloire') && <span className="fr-orb" aria-hidden />}
      {k === 'gloire' && <span className="fr-orb o2" aria-hidden />}
      {children}
    </span>
  )
}

function Laurels() {
  const leaves: ReactNode[] = []
  // Deux branches de laurier qui montent de chaque côté de la photo.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const th = ((100 + i * 20) * Math.PI) / 180
      const x = 50 - side * Math.cos(th) * 44
      const y = 50 + Math.sin(th) * 44
      const rot = side < 0 ? 100 + i * 20 + 90 : 180 - (100 + i * 20 + 90)
      leaves.push(<ellipse key={`${side}${i}`} cx={x.toFixed(1)} cy={y.toFixed(1)} rx="7" ry="3.2" transform={`rotate(${rot} ${x.toFixed(1)} ${y.toFixed(1)})`} fill="url(#mk-laurel)" />)
    }
  }
  return (
    <svg className="fr-laurel" viewBox="0 0 100 100" aria-hidden>
      <defs>
        <linearGradient id="mk-laurel" x1="0" x2="1"><stop offset="0" stopColor="#b07d00" /><stop offset=".5" stopColor="#ffe27a" /><stop offset="1" stopColor="#c58b00" /></linearGradient>
      </defs>
      {leaves}
      <circle cx="50" cy="50" r="44" fill="none" stroke="#d9a300" strokeWidth="2.5" />
    </svg>
  )
}
