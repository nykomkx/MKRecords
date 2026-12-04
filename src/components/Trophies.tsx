import { Fragment, useState } from 'react'
import {
  RARITY_NAME, SUCCESSES, SUCCESS_CATS, TITLES, TITLE_GROUPS,
  type Rarity, type SuccessDef, type TitleDef, type Unlocks,
} from '../lib/achievements'
import { ICONS } from '../lib/icons'

/* ---------- Médaille de succès ---------- */

const RAR_COL: Record<Rarity, [string, string]> = {
  commun: ['#eef1f6', '#6b7280'], rare: ['#9ae6ff', '#2457ff'], epique: ['#e0c3ff', '#7c3aed'],
  legendaire: ['#ffe066', '#ff3d00'], mythique: ['#ffe3fb', '#d100ff'],
}
const SHAPE: Record<Rarity, string> = { commun: 'round', rare: 'round', epique: 'shield', legendaire: 'burst', mythique: 'burst' }
function burst(n: number, R: number, r: number) {
  let d = ''
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n - Math.PI / 2, rad = i % 2 ? r : R
    d += (i ? 'L' : 'M') + (32 + rad * Math.cos(a)).toFixed(2) + ' ' + (32 + rad * Math.sin(a)).toFixed(2)
  }
  return d + 'z'
}
const SHAPES: Record<string, [string, string]> = {
  round: ['M32 4a28 28 0 1 1 0 56 28 28 0 1 1 0-56z', 'M32 10a22 22 0 1 1 0 44 22 22 0 1 1 0-44z'],
  shield: ['M32 3 57 11v19c0 16-11 26-25 31C18 56 7 46 7 30V11z', 'M32 9 51 15v15c0 12.5-8.5 20.5-19 24.5C21.5 50.5 13 42.5 13 30V15z'],
  burst: [burst(12, 30, 25), burst(12, 24, 20)],
}
function shade(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.max(0, Math.round(v * 0.55)).toString(16).padStart(2, '0')
  return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255)
}
let gid = 0

/* Légendaire : médaille en or brillant (validée par Nicolas le 2026-12-04) */
const GOLD_OUT = burst(16, 31.5, 27.5), GOLD_RIM = burst(16, 28.6, 25)
function sparkle(x: number, y: number, r: number, delay: number, anim: boolean) {
  const tw = anim ? `<animate attributeName="opacity" values="0;1;0" dur="2.2s" begin="${delay}s" repeatCount="indefinite"/>` : ''
  return `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z" fill="#fff">${tw}</path>`
}
function goldSvg(id: string, icon: string, anim: boolean) {
  return `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".22" stop-color="#ffe36b"/><stop offset=".45" stop-color="#f7b500"/><stop offset=".62" stop-color="#ffe680"/><stop offset=".8" stop-color="#d48a00"/><stop offset="1" stop-color="#8a5200"/></linearGradient>
      <radialGradient id="${id}b" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fff6b8"/><stop offset=".35" stop-color="#ffd23a"/><stop offset=".75" stop-color="#e59a00"/><stop offset="1" stop-color="#9c5c00"/></radialGradient>
      <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <clipPath id="${id}c"><circle cx="32" cy="32" r="22.6"/></clipPath>
    </defs>
    <path class="base" d="${GOLD_OUT}" fill="url(#${id}a)" stroke="#7a4300" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="${GOLD_RIM}" fill="none" stroke="#fff3a8" stroke-width="1" opacity=".9"/>
    <circle cx="32" cy="32" r="23.6" fill="#8a5200"/>
    <circle cx="32" cy="32" r="22.6" fill="url(#${id}b)"/>
    <circle cx="32" cy="32" r="20.8" fill="none" stroke="#fff1a0" stroke-width="1" opacity=".85"/>
    <g clip-path="url(#${id}c)"><ellipse cx="27" cy="18" rx="20" ry="9" fill="#fff" opacity=".35"/>
    ${anim ? `<rect y="-10" width="11" height="84" fill="url(#${id}s)" transform="rotate(25 32 32)"><animate attributeName="x" from="-40" to="80" dur="2.6s" repeatCount="indefinite"/></rect>` : ''}</g>
    <g transform="translate(18.2 19.2) scale(1.15)" fill="none" stroke="#6b3a00" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" opacity=".8">${icon}</g>
    <g transform="translate(18.2 18.2) scale(1.15)" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${icon}</g>
    ${anim ? sparkle(50, 12, 5.5, 0, true) + sparkle(13, 49, 3.8, 0.8, true) + sparkle(55, 46, 2.6, 1.5, true) : ''}
  </svg>`
}

/* Mythique : médaille arc-en-ciel animée, disque cosmique (validée par Nicolas le 2026-12-04) */
const MYTH_OUT = burst(20, 31.5, 27.8), MYTH_RIM = burst(20, 28.8, 25.6)
const RAINBOW = '<stop offset="0" stop-color="#ff2a6d"/><stop offset=".17" stop-color="#ff9f1c"/><stop offset=".33" stop-color="#ffe94a"/><stop offset=".5" stop-color="#3dff8a"/><stop offset=".67" stop-color="#22d3ff"/><stop offset=".83" stop-color="#8b5cff"/><stop offset="1" stop-color="#ff2a6d"/>'
const pt = (deg: number, r: number) => (32 + r * Math.cos((deg * Math.PI) / 180)).toFixed(1) + ' ' + (32 + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)
const MYTH_DOTS = [[22, 24, 0.7], [44, 22, 0.6], [40, 44, 0.8], [24, 42, 0.5], [30, 15, 0.5], [49, 34, 0.6], [15, 33, 0.5]]
  .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".85"/>`).join('')
function twinkle(x: number, y: number, r: number, delay: number) {
  return `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z" fill="#fff" opacity="0"><animate attributeName="opacity" values="0;1;0" dur="1.8s" begin="${delay}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="rotate" values="0 ${x} ${y};90 ${x} ${y}" dur="1.8s" begin="${delay}s" repeatCount="indefinite"/></path>`
}
function mythSvg(id: string, icon: string, anim: boolean) {
  const rays = Array.from({ length: 12 }, (_, i) => `<path d="M32 32 L${pt(i * 30 - 4, 36)} L${pt(i * 30 + 4, 36)}z" fill="url(#${id}r)" opacity=".8"/>`).join('')
  const spin = (from: number, to: number, dur: number) =>
    anim ? `<animateTransform attributeName="gradientTransform" type="rotate" from="${from} .5 .5" to="${to} .5 .5" dur="${dur}s" repeatCount="indefinite"/>` : ''
  return `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1">${RAINBOW}${spin(0, 360, 4)}</linearGradient>
      <radialGradient id="${id}r" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(32 32) scale(36)"><stop offset=".3" stop-color="#ffe6ff"/><stop offset="1" stop-color="#b9f3ff" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}b" cx=".4" cy=".32" r=".85"><stop offset="0" stop-color="#4a1fb8"/><stop offset=".55" stop-color="#1a0650"/><stop offset="1" stop-color="#050018"/></radialGradient>
      <linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="1">${RAINBOW}${spin(360, 0, 5)}</linearGradient>
      <linearGradient id="${id}i" x1="0" y1="0" x2="1" y2="1">${RAINBOW}${spin(360, 0, 3)}</linearGradient>
      <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <clipPath id="${id}c"><circle cx="32" cy="32" r="21.6"/></clipPath>
    </defs>
    ${anim ? `<g>${rays}<animateTransform attributeName="transform" type="rotate" from="0 32 32" to="360 32 32" dur="12s" repeatCount="indefinite"/></g>` : ''}
    <path class="base" d="${MYTH_OUT}" fill="url(#${id}a)" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="${MYTH_RIM}" fill="none" stroke="#fff" stroke-width=".8" opacity=".7"/>
    <circle cx="32" cy="32" r="22.8" fill="#fff"/>
    <circle cx="32" cy="32" r="21.6" fill="url(#${id}b)"/>
    <g clip-path="url(#${id}c)"><circle cx="32" cy="32" r="21.6" fill="none" stroke="url(#${id}h)" stroke-width="5" opacity=".55"/>${MYTH_DOTS}
    <ellipse cx="27" cy="17" rx="20" ry="8" fill="#fff" opacity=".28"/>
    ${anim ? `<rect y="-10" width="11" height="84" fill="url(#${id}s)" transform="rotate(25 32 32)"><animate attributeName="x" from="-40" to="80" dur="2.2s" repeatCount="indefinite"/></rect>` : ''}</g>
    <g transform="translate(18.2 18.2) scale(1.15)" fill="none" stroke="url(#${id}i)" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" opacity=".9">${icon}</g>
    <g transform="translate(18.2 18.2) scale(1.15)" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${icon}</g>
    ${anim ? twinkle(52, 10, 5.5, 0) + twinkle(10, 14, 3.5, 0.6) + twinkle(12, 51, 4.2, 1.1) + twinkle(55, 48, 3, 1.6) + twinkle(33, 2.5, 2.6, 0.3) : ''}
  </svg>`
}

export function SuccessMedal({ s, locked, hidden, size = 56 }: { s: SuccessDef; locked?: boolean; hidden?: boolean; size?: number }) {
  const [id] = useState(() => 'sm' + ++gid)
  const rar = hidden ? 'commun' : s.rar
  const [c1, c2] = RAR_COL[rar]
  const [d, din] = SHAPES[SHAPE[rar]]
  const icon = ICONS[hidden ? 'question' : s.icon] ?? ICONS.star
  const shiny = !locked && (rar === 'epique' || rar === 'legendaire' || rar === 'mythique')
  const svg = rar === 'mythique' ? mythSvg(id, icon, !locked) : rar === 'legendaire' ? goldSvg(id, icon, !locked) : `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="${id}" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".55" stop-color="${c2}"/><stop offset="1" stop-color="${shade(c2)}"/></linearGradient>
      <clipPath id="${id}c"><path d="${d}"/></clipPath>
      <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    </defs>
    <path class="base" d="${d}" fill="url(#${id})"/>
    <path d="${d}" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="2.5"/>
    <path d="${din}" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="1.4"/>
    <g clip-path="url(#${id}c)"><ellipse cx="32" cy="10" rx="30" ry="14" fill="#fff" opacity=".22"/>
    ${shiny ? `<rect y="-10" width="18" height="84" fill="url(#${id}s)" transform="rotate(20 32 32)"><animate attributeName="x" from="-50" to="80" dur="2.6s" repeatCount="indefinite"/></rect>` : ''}</g>
    <g transform="translate(17.6 18.5) scale(1.2)" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${icon}</g>
    <g transform="translate(17.6 17.6) scale(1.2)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon}</g>
  </svg>`
  return (
    <span
      className={`smd r-${rar}${locked ? ' locked' : ''}`}
      style={{ width: size, height: size }}
      title={hidden ? 'Succès secret' : s.name}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}

export function TitleText({ t, className = '' }: { t: TitleDef; className?: string }) {
  return <span className={`ttl r-${t.rar} ${className}`}>{t.name}</span>
}

/* ---------- Onglet Succès ---------- */

export function SuccessGrid({ unlocks, isMe, showcase, onShowcase }: {
  unlocks: Unlocks
  isMe: boolean
  showcase: string[]
  onShowcase?: (ids: string[]) => void
}) {
  const [sel, setSel] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const got = (s: SuccessDef) => unlocks.successes.has(s.id)
  const toggle = (id: string) => {
    if (!onShowcase) return
    setMsg(null)
    if (showcase.includes(id)) onShowcase(showcase.filter((x) => x !== id))
    else if (showcase.length >= 3) setMsg('Ta vitrine est pleine : retires-en un d’abord.')
    else onShowcase([...showcase, id])
  }
  return (
    <div className="trophy-list">
      {isMe && (
        <p className="muted small">
          Touche un succès pour voir comment l’obtenir. Tu peux en mettre 3 en vitrine sur ta bannière.
        </p>
      )}
      {SUCCESS_CATS.map((cat) => {
        const list = SUCCESSES.filter((s) => s.cat === cat)
        const n = list.filter(got).length
        return (
          <section key={cat} className="trophy-group">
            <h3>{cat} <span className="muted small">{n}/{list.length}</span></h3>
            <div className="success-grid">
              {list.map((s) => {
                const hidden = !!s.secret && !got(s)
                const on = sel === s.id
                return (
                  <div key={s.id} className={`success-cell${on ? ' on' : ''}`}>
                    <button className="success-tile" onClick={() => { setSel(on ? null : s.id); setMsg(null) }} aria-expanded={on}>
                      <SuccessMedal s={s} locked={!got(s)} hidden={hidden} />
                      <span className="success-name">{hidden ? '???' : s.name}</span>
                      {showcase.includes(s.id) && got(s) && <span className="in-case" title="En vitrine">★</span>}
                    </button>
                    {on && (
                      <div className="trophy-detail">
                        <span className={`rar-chip r-${hidden ? 'commun' : s.rar}`}>{hidden ? 'Secret' : RARITY_NAME[s.rar]}</span>
                        <p>{hidden ? 'Succès secret : à toi de trouver comment le débloquer !' : s.how}</p>
                        <p className={got(s) ? 'ok small' : 'muted small'}>{got(s) ? '✓ Débloqué' : '🔒 Pas encore débloqué'}</p>
                        {isMe && got(s) && onShowcase && (
                          <button className="btn btn-small" onClick={() => toggle(s.id)}>
                            {showcase.includes(s.id) ? 'Retirer de la vitrine' : 'Mettre en vitrine'}
                          </button>
                        )}
                        {msg && <p className="notice error small">{msg}</p>}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}

/* ---------- Onglet Titres ---------- */

const GROUP_HELP: Record<string, string> = {
  Classement: 'Titres légendaires : ils passent au nouveau n°1 quand quelqu’un fait mieux.',
  Progression: '',
  'Maîtres de coupe': '',
  Circuits: 'Un titre par circuit, débloqué en postant un temps dessus.',
}

export function TitleList({ unlocks, isMe, current, onWear }: {
  unlocks: Unlocks
  isMe: boolean
  current: string | null
  onWear?: (id: string | null) => void
}) {
  const [sel, setSel] = useState<string | null>(null)
  return (
    <div className="trophy-list">
      {isMe && <p className="muted small">Touche un titre pour voir comment l’obtenir, puis porte celui que tu préfères : il s’affiche sous ton pseudo.</p>}
      {TITLE_GROUPS.map((g) => {
        const list = TITLES.filter((t) => t.group === g)
        const n = list.filter((t) => unlocks.titles.has(t.id)).length
        return (
          <section key={g} className="trophy-group">
            <h3>{g} <span className="muted small">{n}/{list.length}</span></h3>
            {GROUP_HELP[g] && <p className="muted small">{GROUP_HELP[g]}</p>}
            <div className="title-chips">
              {list.map((t) => {
                const got = unlocks.titles.has(t.id)
                return (
                  <Fragment key={t.id}>
                    <button className={`title-chip${got ? '' : ' locked'}${sel === t.id ? ' on' : ''}${current === t.id ? ' worn' : ''}`} onClick={() => setSel(sel === t.id ? null : t.id)}>
                      {got ? <TitleText t={t} /> : <span className="ttl-locked">🔒 {t.name}</span>}
                      {current === t.id && <span className="worn-tag">porté</span>}
                    </button>
                    {sel === t.id && (
                      <div className="trophy-detail title-detail">
                        <span className={`rar-chip r-${t.rar}`}>{RARITY_NAME[t.rar]}{t.temp ? ' · temporaire' : ''}</span>
                        <p>{t.how}</p>
                        <p className={got ? 'ok small' : 'muted small'}>{got ? '✓ Débloqué' : '🔒 Pas encore débloqué'}</p>
                        {isMe && onWear && got && (
                          <button className="btn btn-small" onClick={() => { onWear(current === t.id ? null : t.id); setSel(null) }}>
                            {current === t.id ? 'Ne plus porter ce titre' : 'Porter ce titre'}
                          </button>
                        )}
                      </div>
                    )}
                  </Fragment>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
