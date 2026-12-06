import { Fragment, useEffect, useRef, useState } from 'react'
import {
  RARITY_NAME, RARITY_ORDER, SUCCESS_BY_ID, SUCCESS_COINS, SUCCESSES, SUCCESS_CATS, TITLES, TITLE_GROUPS,
  type Rarity, type SuccessDef, type TitleDef, type Unlocks,
} from '../lib/achievements'
import { ICONS } from '../lib/icons'

/* ---------- Médaille de succès ----------
   Style « néon » validé par Nicolas le 2026-12-04 : cœur sombre + contour fluo.
   Commun : rond, contour argenté. Rare : rond, contour bleu électrique.
   Épique : hexagone bleu nuit, contour cyan-violet-rose.
   Légendaire : étoile pleine d'or, petit cœur sombre.
   Mythique : étoile pleine arc-en-ciel qui tourne, rayons, petit cœur cosmique. */

function burst(n: number, R: number, r: number) {
  let d = ''
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n - Math.PI / 2, rad = i % 2 ? r : R
    d += (i ? 'L' : 'M') + (32 + rad * Math.cos(a)).toFixed(2) + ' ' + (32 + rad * Math.sin(a)).toFixed(2)
  }
  return d + 'z'
}
const pt = (deg: number, r: number) =>
  (32 + r * Math.cos((deg * Math.PI) / 180)).toFixed(1) + ' ' + (32 + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)
const STAR12 = burst(12, 31, 25.5)
const STAR16 = burst(16, 31.5, 26.5)
const HEX = 'M32 3 57 17.5v29L32 61 7 46.5v-29z', HEX_IN = 'M32 9 52 20.5v23L32 55 12 43.5v-23z'
const RAINBOW = '<stop offset="0" stop-color="#ff2a6d"/><stop offset=".17" stop-color="#ff9f1c"/><stop offset=".33" stop-color="#ffe94a"/><stop offset=".5" stop-color="#3dff8a"/><stop offset=".67" stop-color="#22d3ff"/><stop offset=".83" stop-color="#8b5cff"/><stop offset="1" stop-color="#ff2a6d"/>'
let gid = 0

const shineDef = (id: string, o = 0.6) =>
  `<linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${o}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`
const shine = (id: string, anim: boolean, dur = 2.6) =>
  `<rect y="-10" x="4" width="10" height="84" fill="url(#${id}s)" transform="rotate(20 32 32)">${anim ? `<animate attributeName="x" from="-40" to="80" dur="${dur}s" repeatCount="indefinite"/>` : ''}</rect>`
function twinkle(x: number, y: number, r: number, delay: number) {
  return `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z" fill="#fff" opacity="0"><animate attributeName="opacity" values="0;1;0" dur="1.8s" begin="${delay}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="rotate" values="0 ${x} ${y};90 ${x} ${y}" dur="1.8s" begin="${delay}s" repeatCount="indefinite"/></path>`
}
/* icône blanche, avec une lueur colorée dessous (taille normale ou réduite pour les étoiles) */
function glyph(icon: string, glow: string | null, small = false) {
  const t = small ? 'translate(21.6 21.4) scale(.87)' : 'translate(18.2 17.8) scale(1.15)'
  const w = small ? [5.2, 2.6] : [4.6, 2.2]
  return (glow ? `<g transform="${t}" fill="none" stroke="${glow}" stroke-width="${w[0]}" stroke-linecap="round" stroke-linejoin="round" opacity=".85">${icon}</g>` : '')
    + `<g transform="${t}" fill="none" stroke="#fff" stroke-width="${w[1]}" stroke-linecap="round" stroke-linejoin="round">${icon}</g>`
}

function roundSvg(id: string, icon: string, rare: boolean) {
  const [stops, c1, c2, c3, w, inner] = rare
    ? ['<stop offset="0" stop-color="#b8fbff"/><stop offset=".45" stop-color="#3fd0ff"/><stop offset="1" stop-color="#2f6bff"/>', '#1f4fd8', '#0d2470', '#050d33', 2.8, 1]
    : ['<stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#c3cad8"/><stop offset="1" stop-color="#8a93a8"/>', '#4a5468', '#2a3142', '#151a26', 2.4, 0.8]
  return `<defs>
      <linearGradient id="${id}n" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient>
      <radialGradient id="${id}b" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="${c1}"/><stop offset=".6" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></radialGradient>
      ${shineDef(id, 0.55)}<clipPath id="${id}c"><circle cx="32" cy="32" r="24"/></clipPath>
    </defs>
    <circle class="base" cx="32" cy="32" r="28.5" fill="${c3}" stroke="url(#${id}n)" stroke-width="${w}"/>
    <circle cx="32" cy="32" r="24" fill="url(#${id}b)" stroke="url(#${id}n)" stroke-width="${inner}" opacity=".95"/>
    ${rare ? `<g clip-path="url(#${id}c)">${shine(id, false)}</g>` : ''}
    ${glyph(icon, rare ? '#3fb8ff' : null)}`
}

function epicSvg(id: string, icon: string, anim: boolean) {
  return `<defs>
      <linearGradient id="${id}n" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7df9ff"/><stop offset=".5" stop-color="#b06bff"/><stop offset="1" stop-color="#ff5cf0"/></linearGradient>
      <radialGradient id="${id}b" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="#3b2bb8"/><stop offset=".6" stop-color="#160c5c"/><stop offset="1" stop-color="#07042a"/></radialGradient>
      ${shineDef(id)}<clipPath id="${id}c"><path d="${HEX_IN}"/></clipPath>
    </defs>
    <path class="base" d="${HEX}" fill="#0b0733" stroke="url(#${id}n)" stroke-width="3" stroke-linejoin="round"/>
    <path d="${HEX_IN}" fill="url(#${id}b)" stroke="url(#${id}n)" stroke-width="1" opacity=".95"/>
    <g clip-path="url(#${id}c)">${shine(id, anim)}</g>
    <g transform="translate(18.2 17.8) scale(1.15)" fill="none" stroke="url(#${id}n)" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" opacity=".8">${icon}</g>
    ${glyph(icon, null)}`
}

function legendSvg(id: string, icon: string, anim: boolean) {
  return `<defs>
      <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".25" stop-color="#ffe066"/><stop offset=".5" stop-color="#ffb800"/><stop offset=".7" stop-color="#ffe680"/><stop offset="1" stop-color="#d48a00"/></linearGradient>
      <radialGradient id="${id}b" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="#6b4100"/><stop offset=".65" stop-color="#2e1900"/><stop offset="1" stop-color="#140a00"/></radialGradient>
      ${shineDef(id, 0.9)}<clipPath id="${id}c"><path d="${STAR12}"/></clipPath>
    </defs>
    <path class="base" d="${STAR12}" fill="url(#${id}g)" stroke="#8a5200" stroke-width="1.4" stroke-linejoin="round"/>
    <g clip-path="url(#${id}c)">${shine(id, anim)}</g>
    <circle cx="32" cy="32" r="17.5" fill="url(#${id}b)" stroke="#fff3b0" stroke-width="1.6"/>
    <circle cx="32" cy="32" r="17.5" fill="none" stroke="#ffc400" stroke-width="3" opacity=".35"/>
    ${glyph(icon, '#ffc400', true)}
    ${anim ? twinkle(53, 9, 4.6, 0) + twinkle(11, 50, 3.2, 1) : ''}`
}

function mythSvg(id: string, icon: string, anim: boolean) {
  const spin = (from: number, to: number) =>
    anim ? `<animateTransform attributeName="gradientTransform" type="rotate" from="${from} .5 .5" to="${to} .5 .5" dur="3s" repeatCount="indefinite"/>` : ''
  const rays = Array.from({ length: 12 }, (_, i) => `<path d="M32 32L${pt(i * 30 - 4, 38)}L${pt(i * 30 + 4, 38)}z" fill="url(#${id}r)"/>`).join('')
  const dots = [[25, 25], [40, 24], [38, 40], [26, 39]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".6" fill="#fff" opacity=".8"/>`).join('')
  return `<defs>
      <linearGradient id="${id}n" x1="0" y1="0" x2="1" y2="1">${RAINBOW}${spin(0, 360)}</linearGradient>
      <linearGradient id="${id}i" x1="0" y1="0" x2="1" y2="1">${RAINBOW}${spin(360, 0)}</linearGradient>
      <radialGradient id="${id}r" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(32 32) scale(38)"><stop offset=".3" stop-color="#ffe6ff" stop-opacity=".9"/><stop offset="1" stop-color="#b9f3ff" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}b" cx=".45" cy=".35" r=".8"><stop offset="0" stop-color="#5a2fd0"/><stop offset=".6" stop-color="#1f0a5c"/><stop offset="1" stop-color="#0a0228"/></radialGradient>
      ${shineDef(id, 0.9)}<clipPath id="${id}c"><path d="${STAR16}"/></clipPath>
    </defs>
    ${anim ? `<g opacity=".8">${rays}<animateTransform attributeName="transform" type="rotate" from="0 32 32" to="360 32 32" dur="12s" repeatCount="indefinite"/></g>` : ''}
    <path class="base" d="${STAR16}" fill="url(#${id}n)" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
    <g clip-path="url(#${id}c)">${shine(id, anim, 2.2)}</g>
    <circle cx="32" cy="32" r="17.5" fill="url(#${id}b)" stroke="#fff" stroke-width="1.6"/>${dots}
    <g transform="translate(21.6 21.4) scale(.87)" fill="none" stroke="url(#${id}i)" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round">${icon}</g>
    ${glyph(icon, null, true)}
    ${anim ? twinkle(53, 8, 5, 0) + twinkle(10, 13, 3.4, 0.6) + twinkle(11, 52, 4, 1.1) + twinkle(55, 49, 3, 1.6) : ''}`
}

/* Céleste (Nicolas, 2026-12-06) : au-dessus de Mythique, pour les exploits quasi impossibles.
   Étoile blanc éclatant, halo doré qui pulse doucement, cœur bleu nuit étoilé. */
const STAR24 = burst(24, 31.5, 27.5)
function celestSvg(id: string, icon: string, anim: boolean) {
  // Plus clinquant (Nicolas, 2026-12-06) : blanc éclatant, or qui coule, rayons et étincelles dans tous les sens, comme la mythique.
  const pulse = (a: string, b: string, attr: string, dur = '1.8s') =>
    anim ? `<animate attributeName="${attr}" values="${a};${b};${a}" dur="${dur}" repeatCount="indefinite"/>` : ''
  const spin = (from: number, to: number, dur = '3s') =>
    anim ? `<animateTransform attributeName="gradientTransform" type="rotate" from="${from} .5 .5" to="${to} .5 .5" dur="${dur}" repeatCount="indefinite"/>` : ''
  const GOLDW = '<stop offset="0" stop-color="#ffffff"/><stop offset=".2" stop-color="#ffe680"/><stop offset=".4" stop-color="#ffffff"/><stop offset=".6" stop-color="#ffd84a"/><stop offset=".8" stop-color="#e8f6ff"/><stop offset="1" stop-color="#ffffff"/>'
  const rays = Array.from({ length: 16 }, (_, i) => `<path d="M32 32L${pt(i * 22.5 - 2, i % 2 ? 34 : 42)}L${pt(i * 22.5 + 2, i % 2 ? 34 : 42)}z" fill="url(#${id}r)"/>`).join('')
  const rays2 = Array.from({ length: 8 }, (_, i) => `<path d="M32 32L${pt(i * 45 + 11 - 1, 44)}L${pt(i * 45 + 11 + 1, 44)}z" fill="#ffffff" opacity=".75"/>`).join('')
  return `<defs>
      <radialGradient id="${id}h" cx=".5" cy=".5" r=".5"><stop offset=".35" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".6" stop-color="#ffd84a" stop-opacity=".85"/><stop offset="1" stop-color="#ffb800" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="1">${GOLDW}${spin(0, 360)}</linearGradient>
      <linearGradient id="${id}i" x1="0" y1="0" x2="1" y2="1">${GOLDW}${spin(360, 0)}</linearGradient>
      <radialGradient id="${id}r" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(32 32) scale(42)"><stop offset=".25" stop-color="#ffffff" stop-opacity="1"/><stop offset=".6" stop-color="#ffe680" stop-opacity=".6"/><stop offset="1" stop-color="#ffd84a" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}b" cx=".5" cy=".38" r=".8"><stop offset="0" stop-color="#3554c8"/><stop offset=".6" stop-color="#0e1a60"/><stop offset="1" stop-color="#050828"/></radialGradient>
      ${shineDef(id, 1)}<clipPath id="${id}c"><path d="${STAR24}"/></clipPath>
    </defs>
    <circle cx="32" cy="32" r="31.5" fill="url(#${id}h)" opacity=".7">${pulse('.45', '1', 'opacity')}</circle>
    ${anim ? `<g>${rays}<animateTransform attributeName="transform" type="rotate" from="0 32 32" to="360 32 32" dur="9s" repeatCount="indefinite"/></g>
    <g>${rays2}<animateTransform attributeName="transform" type="rotate" from="360 32 32" to="0 32 32" dur="14s" repeatCount="indefinite"/>${pulse('.4', '1', 'opacity', '2.6s')}</g>` : ''}
    <path class="base" d="${STAR24}" fill="url(#${id}w)" stroke="#ffffff" stroke-width="1.4" stroke-linejoin="round"/>
    <g clip-path="url(#${id}c)">${shine(id, anim, 1.6)}</g>
    <circle cx="32" cy="32" r="17.5" fill="url(#${id}b)" stroke="url(#${id}i)" stroke-width="2.2"/>
    <circle cx="32" cy="32" r="19.6" fill="none" stroke="#fff" stroke-width="1.1">${pulse('.5', '1', 'opacity', '1.2s')}</circle>
    ${[[25, 25], [40, 24], [38, 40], [26, 39], [33, 21], [21, 32], [43, 33]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r=".75" fill="#fff">${pulse('.3', '1', 'opacity', `${1 + (i % 3) * .4}s`)}</circle>`).join('')}
    <g transform="translate(21.6 21.4) scale(.87)" fill="none" stroke="url(#${id}i)" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round">${icon}</g>
    ${glyph(icon, null, true)}
    ${anim ? twinkle(54, 8, 5.5, 0) + twinkle(9, 12, 4, 0.4) + twinkle(10, 53, 4.6, 0.8) + twinkle(55, 50, 3.6, 1.2) + twinkle(32, 3, 3.4, 0.6) + twinkle(61, 30, 3, 1.5) + twinkle(3, 30, 3.2, 1) + twinkle(32, 61, 3.6, 0.2) : ''}`
}

/* Exploits secrets (Nicolas, 2026-12-04) : leur propre couleur, rose fluo, en losange néon.
   La rareté reste cachée : elle ne sert qu'à compter les jetons. */
const RHOMB = 'M32 2.5Q34 2.5 35.5 4L60 28.5Q61.5 30 61.5 32 61.5 34 60 35.5L35.5 60Q34 61.5 32 61.5 30 61.5 28.5 60L4 35.5Q2.5 34 2.5 32 2.5 30 4 28.5L28.5 4Q30 2.5 32 2.5z'
const RHOMB_IN = 'M32 9.5 54.5 32 32 54.5 9.5 32z'
function secretSvg(id: string, icon: string, anim: boolean) {
  return `<defs>
      <linearGradient id="${id}n" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd1f3"/><stop offset=".45" stop-color="#ff2bd6"/><stop offset="1" stop-color="#ff1f7a"/></linearGradient>
      <radialGradient id="${id}b" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="#8a0f73"/><stop offset=".6" stop-color="#3d0436"/><stop offset="1" stop-color="#1a0118"/></radialGradient>
      ${shineDef(id, 0.7)}<clipPath id="${id}c"><path d="${RHOMB_IN}"/></clipPath>
    </defs>
    <path class="base" d="${RHOMB}" fill="#1a0118" stroke="url(#${id}n)" stroke-width="3" stroke-linejoin="round"/>
    <path d="${RHOMB_IN}" fill="url(#${id}b)" stroke="url(#${id}n)" stroke-width="1" stroke-linejoin="round" opacity=".95"/>
    <g clip-path="url(#${id}c)">${shine(id, anim)}</g>
    <g transform="translate(21.6 21.4) scale(.87)" fill="none" stroke="#ff2bd6" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" opacity=".85">${icon}</g>
    ${glyph(icon, null, true)}`
}

function medalSvg(rar: Rarity | 'secret', id: string, icon: string, anim: boolean) {
  switch (rar) {
    case 'secret': return secretSvg(id, icon, anim)
    case 'celeste': return celestSvg(id, icon, anim)
    case 'mythique': return mythSvg(id, icon, anim)
    case 'legendaire': return legendSvg(id, icon, anim)
    case 'epique': return epicSvg(id, icon, anim)
    case 'rare': return roundSvg(id, icon, true)
    default: return roundSvg(id, icon, false)
  }
}

/* Pause des animations hors de l'écran (Nicolas, 2026-12-06 : la page des exploits ramait sur téléphone).
   Un seul observateur pour toutes les médailles : celles qu'on ne voit pas s'arrêtent de bouger. */
let watcher: IntersectionObserver | null = null
function medalWatcher() {
  if (!watcher && typeof IntersectionObserver !== 'undefined') {
    watcher = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const el = e.target as HTMLElement
        const svg = el.querySelector('svg')
        el.classList.toggle('off', !e.isIntersecting)
        if (svg) { if (e.isIntersecting) svg.unpauseAnimations(); else svg.pauseAnimations() }
      }
    }, { rootMargin: '80px' })
  }
  return watcher
}

export function SuccessMedal({ s, locked, hidden, size = 56 }: { s: SuccessDef; locked?: boolean; hidden?: boolean; size?: number }) {
  const [id] = useState(() => 'sm' + ++gid)
  const ref = useRef<HTMLSpanElement>(null)
  const rar = s.secret ? 'secret' : s.rar
  const icon = ICONS[hidden ? 'question' : s.icon] ?? ICONS.star
  const anim = !locked
  const svg = `<svg viewBox="0 0 64 64" aria-hidden="true">${medalSvg(rar, id, icon, anim)}</svg>`
  useEffect(() => {
    const el = ref.current, w = anim ? medalWatcher() : null
    if (!el || !w) return
    w.observe(el)
    return () => w.unobserve(el)
  }, [anim, svg])
  return (
    <span
      ref={ref}
      className={`smd r-${rar}${locked ? ' locked' : ''}`}
      style={{ width: size, height: size }}
      title={s.name}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}

export function TitleText({ t, className = '' }: { t: TitleDef; className?: string }) {
  return <span className={`ttl r-${t.rar} ${className}`}>{t.name}</span>
}

/* ---------- Onglet Succès ---------- */

/* ---------- Vitrine sur la bannière : bulle d'explication au survol (ou au toucher) ---------- */

export function ShowcaseBar({ items, onRemove }: { items: SuccessDef[]; /** Sur son propre profil : retirer l'exploit en le touchant (Nicolas, 2026-12-06). */ onRemove?: (id: string) => void }) {
  const [tip, setTip] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const hover = useRef(false)
  useEffect(() => {
    if (!tip) return
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setTip(null) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [tip])
  const cur = items.find((s) => s.id === tip)
  return (
    <div className="showcase" aria-label="Exploits sur la bannière" ref={ref} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setTip(null) }}>
      {items.map((s) => (
        <button
          key={s.id}
          type="button"
          className={`case-btn${tip === s.id ? ' on' : ''}`}
          aria-label={s.name}
          // Au toucher, le téléphone envoie aussi « survol » et « focus » juste avant le clic : on ne garde que le clic,
          // sinon la bulle s'ouvrait puis se refermait aussitôt (signalé par Nicolas, 2026-12-04).
          onPointerEnter={(e) => { if (e.pointerType === 'mouse') setTip(s.id) }}
          onClick={() => setTip((t) => (t === s.id && !hover.current ? null : s.id))}
          onPointerDown={(e) => { hover.current = e.pointerType === 'mouse' }}
        >
          <SuccessMedal s={s} size={44} />
        </button>
      ))}
      {cur && (
        <div className="case-tip" role="tooltip">
          <span className={`rar-chip r-${cur.secret ? 'secret' : cur.rar}`}>{cur.secret ? 'Secret' : RARITY_NAME[cur.rar]}</span>
          <b>{cur.name}</b>
          <p>{cur.secret ? 'Exploit secret : à toi de trouver comment le débloquer !' : cur.how}</p>
          {onRemove && (
            <button type="button" className="btn btn-small case-remove" onClick={() => { onRemove(cur.id); setTip(null) }}>Retirer de la bannière</button>
          )}
        </div>
      )}
    </div>
  )
}

/* ---------- Ordre de la vitrine : on fait glisser les succès pour les ranger ----------
   Toucher un exploit sans le faire glisser le sélectionne et affiche « Retirer » (Nicolas, 2026-12-06).
   Avant, le glisser captait le toucher et on ne pouvait rien retirer d'ici. */

function ShowcaseOrder({ ids, onChange }: { ids: string[]; onChange: (ids: string[]) => void }) {
  const [order, setOrder] = useState(ids)
  const [drag, setDrag] = useState<string | null>(null)
  const [sel, setSel] = useState<string | null>(null)
  const slots = useRef<(HTMLDivElement | null)[]>([])
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const key = ids.join(',')
  useEffect(() => { setOrder(ids); setSel((v) => (v && ids.includes(v) ? v : null)) }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const move = (x: number, y: number) => {
    if (!drag || !start.current) return
    // Le glisser ne commence qu'après un vrai mouvement : un simple toucher reste un toucher.
    if (!start.current.moved && Math.hypot(x - start.current.x, y - start.current.y) < 10) return
    start.current.moved = true
    setSel(null)
    const to = slots.current.findIndex((el) => {
      const r = el?.getBoundingClientRect()
      return !!r && x >= r.left && x <= r.right
    })
    const from = order.indexOf(drag)
    if (to < 0 || to === from) return
    const next = order.filter((i) => i !== drag)
    next.splice(to, 0, drag)
    setOrder(next)
  }
  const drop = (cancel = false) => {
    if (!drag) return
    const tapped = !cancel && !start.current?.moved
    setDrag(null)
    start.current = null
    if (tapped) { setSel((v) => (v === drag ? null : drag)); return }
    if (order.join(',') !== key) onChange(order)
  }
  const remove = (id: string) => { setSel(null); onChange(order.filter((i) => i !== id)) }
  return (
    <div className="case-order">
      <h3>Sur ta bannière</h3>
      <p className="muted small">
        {order.length > 1
          ? 'Fais glisser un exploit pour changer sa place sur ta bannière, ou touche-le pour le retirer.'
          : 'Touche un exploit pour le retirer de ta bannière.'}
      </p>
      <div className="case-slots">
        {order.map((id, i) => {
          const s = SUCCESS_BY_ID[id]
          if (!s) return null
          return (
            <div
              key={id}
              ref={(el) => { slots.current[i] = el }}
              className={`case-slot${drag === id && start.current?.moved ? ' dragging' : ''}${sel === id ? ' on' : ''}`}
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button')) return
                e.currentTarget.setPointerCapture(e.pointerId)
                start.current = { x: e.clientX, y: e.clientY, moved: false }
                setDrag(id)
              }}
              onPointerMove={(e) => move(e.clientX, e.clientY)}
              onPointerUp={() => drop()}
              onPointerCancel={() => drop(true)}
            >
              <span className="case-num">{i + 1}</span>
              <SuccessMedal s={s} size={48} />
              <span className="case-name">{s.name}</span>
              {sel === id && (
                <button type="button" className="btn btn-small case-slot-remove" onClick={() => remove(id)}>Retirer</button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* Dans une famille : du Commun en haut jusqu'au Céleste en bas (Nicolas, 2026-12-06).
   Les secrets gardent leur ordre : leur rareté reste cachée. */
const byRarity = (list: SuccessDef[]) =>
  list.map((s, i) => ({ s, i })).sort((a, b) =>
    (a.s.secret || b.s.secret ? 0 : RARITY_ORDER.indexOf(a.s.rar) - RARITY_ORDER.indexOf(b.s.rar)) || a.i - b.i).map((x) => x.s)

export function SuccessGrid({ unlocks, isMe, showcase, onShowcase }: {
  unlocks: Unlocks
  isMe: boolean
  showcase: string[]
  onShowcase?: (ids: string[]) => void
}) {
  const [sel, setSel] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  // Familles fermées, chacune se déplie en la touchant (Nicolas, 2026-12-06 : 130 exploits d'un coup, ça ramait).
  const [open, setOpen] = useState<Set<string>>(new Set())
  // Rangement au choix : par rareté (par défaut) ou par famille (Nicolas, 2026-12-06), mémorisé sur l'appareil.
  const [by, setBy] = useState<'famille' | 'rarete'>(() => (localStorage.getItem('mk-exploits-tri') === 'famille' ? 'famille' : 'rarete'))
  const pick = (v: 'famille' | 'rarete') => { setBy(v); setOpen(new Set()); localStorage.setItem('mk-exploits-tri', v) }
  const groups: { key: string; head: JSX.Element; list: SuccessDef[] }[] = by === 'famille'
    ? SUCCESS_CATS.map((cat) => ({ key: cat, head: <b className="tr-fam">{cat}</b>, list: byRarity(SUCCESSES.filter((s) => s.cat === cat)) }))
    : [
        ...[...RARITY_ORDER].reverse().map((r) => ({
          key: r, head: <span className={`rar-chip r-${r}`}>{RARITY_NAME[r]}</span>, list: SUCCESSES.filter((s) => !s.secret && s.rar === r),
        })),
        { key: 'secret', head: <span className="rar-chip r-secret">Secrets</span>, list: SUCCESSES.filter((s) => s.secret) },
      ].filter((g) => g.list.length > 0)
  const fold = (c: string) => setOpen((o) => { const n = new Set(o); if (n.has(c)) n.delete(c); else n.add(c); return n })
  const got = (s: SuccessDef) => unlocks.successes.has(s.id)
  const toggle = (id: string) => {
    if (!onShowcase) return
    setMsg(null)
    if (showcase.includes(id)) onShowcase(showcase.filter((x) => x !== id))
    else if (showcase.length >= 3) setMsg('Ta bannière est pleine : retires-en un d’abord.')
    else onShowcase([...showcase, id])
  }
  return (
    <div className="trophy-list">
      {isMe && (
        <p className="muted small">
          Touche une rareté ou une famille pour voir ses exploits, puis un exploit pour savoir comment l’obtenir. Tu peux en équiper 3 sur ta bannière.
        </p>
      )}
      {isMe && onShowcase && showcase.length > 0 && <ShowcaseOrder ids={showcase} onChange={onShowcase} />}
      <div className="sort-by" role="radiogroup" aria-label="Ranger les exploits">
        <span className="muted small">Ranger par</span>
        <button type="button" role="radio" aria-checked={by === 'rarete'} onClick={() => pick('rarete')}>Rareté</button>
        <button type="button" role="radio" aria-checked={by === 'famille'} onClick={() => pick('famille')}>Famille</button>
      </div>
      {groups.map(({ key: cat, head, list }) => {
        const n = list.filter(got).length
        const isOpen = open.has(cat)
        return (
          <section key={cat} className={`trophy-group tr-rar${isOpen ? ' open' : ''}`}>
            <button type="button" className="tr-rar-head" aria-expanded={isOpen} onClick={() => fold(cat)}>
              {head}
              <span className="muted small">{n}/{list.length}</span>
              <span className="tr-chev" aria-hidden>▾</span>
            </button>
            {isOpen && <div className="success-grid">
              {list.map((s) => {
                const hidden = !!s.secret && !got(s)
                const on = sel === s.id
                return (
                  <div key={s.id} className={`success-cell${on ? ' on' : ''}`}>
                    <button className={`success-tile${showcase.includes(s.id) && got(s) ? ' in-banner' : ''}`} onClick={() => { setSel(on ? null : s.id); setMsg(null) }} aria-expanded={on}>
                      <SuccessMedal s={s} locked={!got(s)} hidden={hidden} />
                      <span className="success-name">{s.name}</span>
                      {showcase.includes(s.id) && got(s) && <span className="in-case" title="Sur ta bannière">Bannière {showcase.indexOf(s.id) + 1}</span>}
                    </button>
                    {on && (
                      <div className="trophy-detail">
                        <span className={`rar-chip r-${s.secret ? 'secret' : s.rar}`}>{s.secret ? 'Secret' : RARITY_NAME[s.rar]}</span>
                        <p>{hidden ? 'Exploit secret : à toi de trouver comment le débloquer !' : s.how}</p>
                        <p className={got(s) ? 'ok small' : 'muted small'}>{got(s) ? '✓ Débloqué' : '🔒 Pas encore débloqué'} · <span className="coin" /> {SUCCESS_COINS[s.rar]} jetons</p>
                        {isMe && got(s) && onShowcase && (
                          <button className="btn btn-small" onClick={() => toggle(s.id)}>
                            {showcase.includes(s.id) ? 'Retirer de ma bannière' : 'Équiper sur ma bannière'}
                          </button>
                        )}
                        {msg && <p className="notice error small">{msg}</p>}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>}
          </section>
        )
      })}
    </div>
  )
}

/* ---------- Onglet Titres ---------- */

// Titres de position : tous temporaires (Nicolas, 2026-12-06).
const RAR_HELP: Partial<Record<string, string>> = {
  celeste: 'Temporaire : un seul joueur peut le détenir, il passe au nouveau n°1 quand quelqu’un fait mieux.',
  mythique: 'Temporaires : un seul joueur peut le détenir, il passe au nouveau n°1 quand quelqu’un fait mieux.',
}

const GROUP_HELP: Record<string, string> = {
  'Classement général': '',
  'Sur un circuit': '',
  Circuits: 'Un titre par circuit, à acheter en boutique après avoir posté un temps dessus.',
}

/** « 3 nov. » (avec l'année si ce n'est pas l'année en cours). */
function shortDate(iso: string): string {
  const d = new Date(iso)
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }), timeZone: 'Europe/Paris' })
}

export function TitleList({ unlocks, isMe, current, onWear, lost = [] }: {
  unlocks: Unlocks
  isMe: boolean
  current: string | null
  onWear?: (id: string | null) => void
  /** Titres de classement perdus : gardés en souvenir, grisés (Nicolas, 2026-12-04). */
  lost?: { title: string; since: string; until: string }[]
}) {
  const [sel, setSel] = useState<string | null>(null)
  // Titres rangés par rareté, chaque rareté se déplie en la touchant (Nicolas, 2026-12-04).
  const [open, setOpen] = useState<Set<string>>(new Set())
  const toggle = (r: string) => setOpen((o) => { const n = new Set(o); if (n.has(r)) n.delete(r); else n.add(r); return n })
  return (
    <div className="trophy-list">
      {isMe && <p className="muted small">Touche une rareté pour voir ses titres, puis un titre pour savoir comment l’obtenir. Le titre que tu portes s’affiche sous ton pseudo. Les titres de place se perdent si quelqu’un te dépasse (les titres de circuit restent à toi).</p>}
      {[...RARITY_ORDER].reverse().map((r) => {
        const list = TITLES.filter((t) => t.rar === r)
        if (!list.length) return null
        const n = list.filter((t) => unlocks.titles.has(t.id)).length
        const isOpen = open.has(r)
        const groups = TITLE_GROUPS.filter((g) => list.some((t) => t.group === g))
        return (
          <section key={r} className={`trophy-group tr-rar${isOpen ? ' open' : ''}`}>
            <button type="button" className="tr-rar-head" aria-expanded={isOpen} onClick={() => toggle(r)}>
              <span className={`rar-chip r-${r}`}>{RARITY_NAME[r]}s</span>
              <span className="muted small">{n}/{list.length}</span>
              <span className="tr-chev" aria-hidden>▾</span>
            </button>
            {isOpen && RAR_HELP[r] && <p className="muted small">{RAR_HELP[r]}</p>}
            {isOpen && groups.map((g) => {
              const items = list.filter((t) => t.group === g)
              return (
            <Fragment key={g}>
            {groups.length > 1 && <p className="title-sub muted small">{g}{GROUP_HELP[g] ? ` · ${GROUP_HELP[g]}` : ''}</p>}
            {groups.length === 1 && GROUP_HELP[g] && r !== 'celeste' && r !== 'mythique' && r !== 'legendaire' && <p className="muted small">{GROUP_HELP[g]}</p>}
            <div className="title-chips">
              {items.map((t) => {
                const got = unlocks.titles.has(t.id)
                const holds = got ? [] : lost.filter((h) => h.title === t.id)
                const ghost = holds[0]
                return (
                  <Fragment key={t.id}>
                    <button className={`title-chip${got ? '' : ghost ? ' ghost' : ' locked'}${sel === t.id ? ' on' : ''}${current === t.id ? ' worn' : ''}`} onClick={() => setSel(sel === t.id ? null : t.id)}>
                      {got ? <TitleText t={t} /> : ghost ? (
                        <span className="ttl-ghost">{t.name}<small>détenu du {shortDate(ghost.since)} au {shortDate(ghost.until)}</small></span>
                      ) : <span className="ttl-locked">🔒 {t.name}</span>}
                      {current === t.id && <span className="worn-tag">équipé</span>}
                    </button>
                    {sel === t.id && (
                      <div className="trophy-detail title-detail">
                        <span className={`rar-chip r-${t.rar}`}>{RARITY_NAME[t.rar]}{t.temp ? ' · temporaire' : ''}</span>
                        <p>{t.how}</p>
                        <p className={got ? 'ok small' : 'muted small'}>{got ? '✓ Débloqué' : ghost ? 'Perdu : gardé en souvenir' : '🔒 Pas encore débloqué'}</p>
                        {holds.length > 0 && (
                          <ul className="ghost-list">
                            {holds.map((h) => <li key={h.since}>Détenu du {shortDate(h.since)} au {shortDate(h.until)}</li>)}
                          </ul>
                        )}
                        {isMe && onWear && got && (
                          <button className="btn btn-small" onClick={() => { onWear(current === t.id ? null : t.id); setSel(null) }}>
                            {current === t.id ? 'Retirer ce titre' : 'Équiper ce titre'}
                          </button>
                        )}
                      </div>
                    )}
                  </Fragment>
                )
              })}
            </div>
            </Fragment>
              )
            })}
          </section>
        )
      })}
    </div>
  )
}

/* ---------- Titre sur la bannière : même bulle d'explication que les exploits (Nicolas, 2026-12-04) ---------- */
export function TitleTip({ t, style }: { t: TitleDef; style?: React.CSSProperties }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  const hover = useRef(false)
  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])
  return (
    <span className="title-tip-wrap" ref={ref} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setOpen(false) }}>
      <button
        type="button"
        className={`hp-title hp-title-btn r-${t.rar}`}
        style={style}
        aria-expanded={open}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOpen(true) }}
        onPointerDown={(e) => { hover.current = e.pointerType === 'mouse' }}
        onClick={() => setOpen((o) => (o && !hover.current ? false : true))}
      >
        <TitleText t={t} />
      </button>
      {open && (
        <div className="case-tip title-tip" role="tooltip">
          <span className={`rar-chip r-${t.rar}`}>{RARITY_NAME[t.rar]}{t.temp ? ' · temporaire' : ''}</span>
          <b>{t.name}</b>
          <p>{t.how}</p>
        </div>
      )}
    </span>
  )
}
