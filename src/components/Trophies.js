import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Fragment, useEffect, useRef, useState } from 'react';
import { RARITY_NAME, RARITY_ORDER, SUCCESS_BY_ID, SUCCESS_COINS, SUCCESSES, SUCCESS_CATS, TITLES, TITLE_GROUPS, } from '../lib/achievements';
import { ICONS } from '../lib/icons';
/* ---------- Médaille de succès ----------
   Style « néon » validé par Nicolas le 2026-12-04 : cœur sombre + contour fluo.
   Commun : rond, contour argenté. Rare : rond, contour bleu électrique.
   Épique : hexagone bleu nuit, contour cyan-violet-rose.
   Légendaire : étoile pleine d'or, petit cœur sombre.
   Mythique : étoile pleine arc-en-ciel qui tourne, rayons, petit cœur cosmique. */
function burst(n, R, r) {
    let d = '';
    for (let i = 0; i < n * 2; i++) {
        const a = (Math.PI * i) / n - Math.PI / 2, rad = i % 2 ? r : R;
        d += (i ? 'L' : 'M') + (32 + rad * Math.cos(a)).toFixed(2) + ' ' + (32 + rad * Math.sin(a)).toFixed(2);
    }
    return d + 'z';
}
const pt = (deg, r) => (32 + r * Math.cos((deg * Math.PI) / 180)).toFixed(1) + ' ' + (32 + r * Math.sin((deg * Math.PI) / 180)).toFixed(1);
const STAR12 = burst(12, 31, 25.5);
const STAR16 = burst(16, 31.5, 26.5);
const HEX = 'M32 3 57 17.5v29L32 61 7 46.5v-29z', HEX_IN = 'M32 9 52 20.5v23L32 55 12 43.5v-23z';
const RAINBOW = '<stop offset="0" stop-color="#ff2a6d"/><stop offset=".17" stop-color="#ff9f1c"/><stop offset=".33" stop-color="#ffe94a"/><stop offset=".5" stop-color="#3dff8a"/><stop offset=".67" stop-color="#22d3ff"/><stop offset=".83" stop-color="#8b5cff"/><stop offset="1" stop-color="#ff2a6d"/>';
let gid = 0;
const shineDef = (id, o = 0.6) => `<linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${o}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
const shine = (id, anim, dur = 2.6) => `<rect y="-10" x="4" width="10" height="84" fill="url(#${id}s)" transform="rotate(20 32 32)">${anim ? `<animate attributeName="x" from="-40" to="80" dur="${dur}s" repeatCount="indefinite"/>` : ''}</rect>`;
function twinkle(x, y, r, delay) {
    return `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z" fill="#fff" opacity="0"><animate attributeName="opacity" values="0;1;0" dur="1.8s" begin="${delay}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="rotate" values="0 ${x} ${y};90 ${x} ${y}" dur="1.8s" begin="${delay}s" repeatCount="indefinite"/></path>`;
}
/* icône blanche, avec une lueur colorée dessous (taille normale ou réduite pour les étoiles) */
function glyph(icon, glow, small = false) {
    const t = small ? 'translate(21.6 21.4) scale(.87)' : 'translate(18.2 17.8) scale(1.15)';
    const w = small ? [5.2, 2.6] : [4.6, 2.2];
    return (glow ? `<g transform="${t}" fill="none" stroke="${glow}" stroke-width="${w[0]}" stroke-linecap="round" stroke-linejoin="round" opacity=".85">${icon}</g>` : '')
        + `<g transform="${t}" fill="none" stroke="#fff" stroke-width="${w[1]}" stroke-linecap="round" stroke-linejoin="round">${icon}</g>`;
}
function roundSvg(id, icon, rare) {
    const [stops, c1, c2, c3, w, inner] = rare
        ? ['<stop offset="0" stop-color="#b8fbff"/><stop offset=".45" stop-color="#3fd0ff"/><stop offset="1" stop-color="#2f6bff"/>', '#1f4fd8', '#0d2470', '#050d33', 2.8, 1]
        : ['<stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#c3cad8"/><stop offset="1" stop-color="#8a93a8"/>', '#4a5468', '#2a3142', '#151a26', 2.4, 0.8];
    return `<defs>
      <linearGradient id="${id}n" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient>
      <radialGradient id="${id}b" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="${c1}"/><stop offset=".6" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></radialGradient>
      ${shineDef(id, 0.55)}<clipPath id="${id}c"><circle cx="32" cy="32" r="24"/></clipPath>
    </defs>
    <circle class="base" cx="32" cy="32" r="28.5" fill="${c3}" stroke="url(#${id}n)" stroke-width="${w}"/>
    <circle cx="32" cy="32" r="24" fill="url(#${id}b)" stroke="url(#${id}n)" stroke-width="${inner}" opacity=".95"/>
    ${rare ? `<g clip-path="url(#${id}c)">${shine(id, false)}</g>` : ''}
    ${glyph(icon, rare ? '#3fb8ff' : null)}`;
}
function epicSvg(id, icon, anim) {
    return `<defs>
      <linearGradient id="${id}n" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7df9ff"/><stop offset=".5" stop-color="#b06bff"/><stop offset="1" stop-color="#ff5cf0"/></linearGradient>
      <radialGradient id="${id}b" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="#3b2bb8"/><stop offset=".6" stop-color="#160c5c"/><stop offset="1" stop-color="#07042a"/></radialGradient>
      ${shineDef(id)}<clipPath id="${id}c"><path d="${HEX_IN}"/></clipPath>
    </defs>
    <path class="base" d="${HEX}" fill="#0b0733" stroke="url(#${id}n)" stroke-width="3" stroke-linejoin="round"/>
    <path d="${HEX_IN}" fill="url(#${id}b)" stroke="url(#${id}n)" stroke-width="1" opacity=".95"/>
    <g clip-path="url(#${id}c)">${shine(id, anim)}</g>
    <g transform="translate(18.2 17.8) scale(1.15)" fill="none" stroke="url(#${id}n)" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" opacity=".8">${icon}</g>
    ${glyph(icon, null)}`;
}
function legendSvg(id, icon, anim) {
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
    ${anim ? twinkle(53, 9, 4.6, 0) + twinkle(11, 50, 3.2, 1) : ''}`;
}
function mythSvg(id, icon, anim) {
    const spin = (from, to) => anim ? `<animateTransform attributeName="gradientTransform" type="rotate" from="${from} .5 .5" to="${to} .5 .5" dur="3s" repeatCount="indefinite"/>` : '';
    const rays = Array.from({ length: 12 }, (_, i) => `<path d="M32 32L${pt(i * 30 - 4, 38)}L${pt(i * 30 + 4, 38)}z" fill="url(#${id}r)"/>`).join('');
    const dots = [[25, 25], [40, 24], [38, 40], [26, 39]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".6" fill="#fff" opacity=".8"/>`).join('');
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
    ${anim ? twinkle(53, 8, 5, 0) + twinkle(10, 13, 3.4, 0.6) + twinkle(11, 52, 4, 1.1) + twinkle(55, 49, 3, 1.6) : ''}`;
}
/* Céleste (Nicolas, 2026-12-06) : au-dessus de Mythique, pour les exploits quasi impossibles.
   Étoile blanc éclatant, halo doré qui pulse doucement, cœur bleu nuit étoilé. */
const STAR24 = burst(24, 31.5, 27.5);
function celestSvg(id, icon, anim) {
    const pulse = (a, b, attr) => anim ? `<animate attributeName="${attr}" values="${a};${b};${a}" dur="2.4s" repeatCount="indefinite"/>` : '';
    const rays = Array.from({ length: 8 }, (_, i) => `<path d="M32 32L${pt(i * 45 - 2.5, 40)}L${pt(i * 45 + 2.5, 40)}z" fill="url(#${id}r)"/>`).join('');
    return `<defs>
      <radialGradient id="${id}h" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#ffd84a" stop-opacity=".9"/><stop offset="1" stop-color="#ffb800" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#fffbea"/><stop offset=".7" stop-color="#ffffff"/><stop offset="1" stop-color="#ffe9a6"/></linearGradient>
      <radialGradient id="${id}r" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(32 32) scale(40)"><stop offset=".3" stop-color="#fff6c8" stop-opacity=".95"/><stop offset="1" stop-color="#ffd84a" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}b" cx=".5" cy=".38" r=".8"><stop offset="0" stop-color="#2a3b8f"/><stop offset=".6" stop-color="#0e1650"/><stop offset="1" stop-color="#050828"/></radialGradient>
      ${shineDef(id, 1)}<clipPath id="${id}c"><path d="${STAR24}"/></clipPath>
    </defs>
    <circle cx="32" cy="32" r="31.5" fill="url(#${id}h)" opacity=".55">${pulse('.35', '.95', 'opacity')}</circle>
    ${anim ? `<g opacity=".85">${rays}<animateTransform attributeName="transform" type="rotate" from="0 32 32" to="360 32 32" dur="20s" repeatCount="indefinite"/></g>` : ''}
    <path class="base" d="${STAR24}" fill="url(#${id}w)" stroke="#ffc400" stroke-width="1.4" stroke-linejoin="round"/>
    <g clip-path="url(#${id}c)">${shine(id, anim, 2)}</g>
    <circle cx="32" cy="32" r="17.5" fill="url(#${id}b)" stroke="#ffd84a" stroke-width="2"/>
    <circle cx="32" cy="32" r="19.5" fill="none" stroke="#fff" stroke-width="1" opacity=".9"/>
    ${[[25, 25], [40, 24], [38, 40], [26, 39], [33, 21]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".7" fill="#fff" opacity=".85"/>`).join('')}
    ${glyph(icon, '#ffd84a', true)}
    ${anim ? twinkle(54, 8, 5, 0) + twinkle(9, 12, 3.6, 0.5) + twinkle(10, 53, 4.2, 1) + twinkle(55, 50, 3.2, 1.5) + twinkle(32, 3, 3, 0.8) : ''}`;
}
/* Exploits secrets (Nicolas, 2026-12-04) : leur propre couleur, rose fluo, en losange néon.
   La rareté reste cachée : elle ne sert qu'à compter les jetons. */
const RHOMB = 'M32 2.5Q34 2.5 35.5 4L60 28.5Q61.5 30 61.5 32 61.5 34 60 35.5L35.5 60Q34 61.5 32 61.5 30 61.5 28.5 60L4 35.5Q2.5 34 2.5 32 2.5 30 4 28.5L28.5 4Q30 2.5 32 2.5z';
const RHOMB_IN = 'M32 9.5 54.5 32 32 54.5 9.5 32z';
function secretSvg(id, icon, anim) {
    return `<defs>
      <linearGradient id="${id}n" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd1f3"/><stop offset=".45" stop-color="#ff2bd6"/><stop offset="1" stop-color="#ff1f7a"/></linearGradient>
      <radialGradient id="${id}b" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="#8a0f73"/><stop offset=".6" stop-color="#3d0436"/><stop offset="1" stop-color="#1a0118"/></radialGradient>
      ${shineDef(id, 0.7)}<clipPath id="${id}c"><path d="${RHOMB_IN}"/></clipPath>
    </defs>
    <path class="base" d="${RHOMB}" fill="#1a0118" stroke="url(#${id}n)" stroke-width="3" stroke-linejoin="round"/>
    <path d="${RHOMB_IN}" fill="url(#${id}b)" stroke="url(#${id}n)" stroke-width="1" stroke-linejoin="round" opacity=".95"/>
    <g clip-path="url(#${id}c)">${shine(id, anim)}</g>
    <g transform="translate(21.6 21.4) scale(.87)" fill="none" stroke="#ff2bd6" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" opacity=".85">${icon}</g>
    ${glyph(icon, null, true)}`;
}
function medalSvg(rar, id, icon, anim) {
    switch (rar) {
        case 'secret': return secretSvg(id, icon, anim);
        case 'celeste': return celestSvg(id, icon, anim);
        case 'mythique': return mythSvg(id, icon, anim);
        case 'legendaire': return legendSvg(id, icon, anim);
        case 'epique': return epicSvg(id, icon, anim);
        case 'rare': return roundSvg(id, icon, true);
        default: return roundSvg(id, icon, false);
    }
}
/* Pause des animations hors de l'écran (Nicolas, 2026-12-06 : la page des exploits ramait sur téléphone).
   Un seul observateur pour toutes les médailles : celles qu'on ne voit pas s'arrêtent de bouger. */
let watcher = null;
function medalWatcher() {
    if (!watcher && typeof IntersectionObserver !== 'undefined') {
        watcher = new IntersectionObserver((entries) => {
            for (const e of entries) {
                const el = e.target;
                const svg = el.querySelector('svg');
                el.classList.toggle('off', !e.isIntersecting);
                if (svg) {
                    if (e.isIntersecting)
                        svg.unpauseAnimations();
                    else
                        svg.pauseAnimations();
                }
            }
        }, { rootMargin: '80px' });
    }
    return watcher;
}
export function SuccessMedal({ s, locked, hidden, size = 56 }) {
    const [id] = useState(() => 'sm' + ++gid);
    const ref = useRef(null);
    const rar = s.secret ? 'secret' : s.rar;
    const icon = ICONS[hidden ? 'question' : s.icon] ?? ICONS.star;
    const anim = !locked;
    const svg = `<svg viewBox="0 0 64 64" aria-hidden="true">${medalSvg(rar, id, icon, anim)}</svg>`;
    useEffect(() => {
        const el = ref.current, w = anim ? medalWatcher() : null;
        if (!el || !w)
            return;
        w.observe(el);
        return () => w.unobserve(el);
    }, [anim, svg]);
    return (_jsx("span", { ref: ref, className: `smd r-${rar}${locked ? ' locked' : ''}`, style: { width: size, height: size }, title: s.name, dangerouslySetInnerHTML: { __html: svg } }));
}
export function TitleText({ t, className = '' }) {
    return _jsx("span", { className: `ttl r-${t.rar} ${className}`, children: t.name });
}
/* ---------- Onglet Succès ---------- */
/* ---------- Vitrine sur la bannière : bulle d'explication au survol (ou au toucher) ---------- */
export function ShowcaseBar({ items, onRemove }) {
    const [tip, setTip] = useState(null);
    const ref = useRef(null);
    const hover = useRef(false);
    useEffect(() => {
        if (!tip)
            return;
        const close = (e) => { if (!ref.current?.contains(e.target))
            setTip(null); };
        document.addEventListener('pointerdown', close);
        return () => document.removeEventListener('pointerdown', close);
    }, [tip]);
    const cur = items.find((s) => s.id === tip);
    return (_jsxs("div", { className: "showcase", "aria-label": "Exploits sur la banni\u00E8re", ref: ref, onPointerLeave: (e) => { if (e.pointerType === 'mouse')
            setTip(null); }, children: [items.map((s) => (_jsx("button", { type: "button", className: `case-btn${tip === s.id ? ' on' : ''}`, "aria-label": s.name, 
                // Au toucher, le téléphone envoie aussi « survol » et « focus » juste avant le clic : on ne garde que le clic,
                // sinon la bulle s'ouvrait puis se refermait aussitôt (signalé par Nicolas, 2026-12-04).
                onPointerEnter: (e) => { if (e.pointerType === 'mouse')
                    setTip(s.id); }, onClick: () => setTip((t) => (t === s.id && !hover.current ? null : s.id)), onPointerDown: (e) => { hover.current = e.pointerType === 'mouse'; }, children: _jsx(SuccessMedal, { s: s, size: 44 }) }, s.id))), cur && (_jsxs("div", { className: "case-tip", role: "tooltip", children: [_jsx("span", { className: `rar-chip r-${cur.secret ? 'secret' : cur.rar}`, children: cur.secret ? 'Secret' : RARITY_NAME[cur.rar] }), _jsx("b", { children: cur.name }), _jsx("p", { children: cur.secret ? 'Exploit secret : à toi de trouver comment le débloquer !' : cur.how }), onRemove && (_jsx("button", { type: "button", className: "btn btn-small case-remove", onClick: () => { onRemove(cur.id); setTip(null); }, children: "Retirer de la banni\u00E8re" }))] }))] }));
}
/* ---------- Ordre de la vitrine : on fait glisser les succès pour les ranger ---------- */
function ShowcaseOrder({ ids, onChange }) {
    const [order, setOrder] = useState(ids);
    const [drag, setDrag] = useState(null);
    const slots = useRef([]);
    const key = ids.join(',');
    useEffect(() => setOrder(ids), [key]); // eslint-disable-line react-hooks/exhaustive-deps
    const move = (x) => {
        if (!drag)
            return;
        const to = slots.current.findIndex((el) => {
            const r = el?.getBoundingClientRect();
            return !!r && x >= r.left && x <= r.right;
        });
        const from = order.indexOf(drag);
        if (to < 0 || to === from)
            return;
        const next = order.filter((i) => i !== drag);
        next.splice(to, 0, drag);
        setOrder(next);
    };
    const drop = () => {
        if (!drag)
            return;
        setDrag(null);
        if (order.join(',') !== key)
            onChange(order);
    };
    return (_jsxs("div", { className: "case-order", children: [_jsx("h3", { children: "Sur ta banni\u00E8re" }), _jsx("p", { className: "muted small", children: "Fais glisser un exploit pour changer sa place sur ta banni\u00E8re." }), _jsx("div", { className: "case-slots", children: order.map((id, i) => {
                    const s = SUCCESS_BY_ID[id];
                    if (!s)
                        return null;
                    return (_jsxs("div", { ref: (el) => { slots.current[i] = el; }, className: `case-slot${drag === id ? ' dragging' : ''}`, onPointerDown: (e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(id); }, onPointerMove: (e) => move(e.clientX), onPointerUp: drop, onPointerCancel: drop, children: [_jsx("span", { className: "case-num", children: i + 1 }), _jsx(SuccessMedal, { s: s, size: 48 }), _jsx("span", { className: "case-name", children: s.name })] }, id));
                }) })] }));
}
/* Dans une famille : du Commun en haut jusqu'au Céleste en bas (Nicolas, 2026-12-06).
   Les secrets gardent leur ordre : leur rareté reste cachée. */
const byRarity = (list) => list.map((s, i) => ({ s, i })).sort((a, b) => (a.s.secret || b.s.secret ? 0 : RARITY_ORDER.indexOf(a.s.rar) - RARITY_ORDER.indexOf(b.s.rar)) || a.i - b.i).map((x) => x.s);
export function SuccessGrid({ unlocks, isMe, showcase, onShowcase }) {
    const [sel, setSel] = useState(null);
    const [msg, setMsg] = useState(null);
    // Familles fermées, chacune se déplie en la touchant (Nicolas, 2026-12-06 : 130 exploits d'un coup, ça ramait).
    const [open, setOpen] = useState(new Set());
    // Rangement au choix : par rareté (par défaut) ou par famille (Nicolas, 2026-12-06), mémorisé sur l'appareil.
    const [by, setBy] = useState(() => (localStorage.getItem('mk-exploits-tri') === 'famille' ? 'famille' : 'rarete'));
    const pick = (v) => { setBy(v); setOpen(new Set()); localStorage.setItem('mk-exploits-tri', v); };
    const groups = by === 'famille'
        ? SUCCESS_CATS.map((cat) => ({ key: cat, head: _jsx("b", { className: "tr-fam", children: cat }), list: byRarity(SUCCESSES.filter((s) => s.cat === cat)) }))
        : [
            ...[...RARITY_ORDER].reverse().map((r) => ({
                key: r, head: _jsx("span", { className: `rar-chip r-${r}`, children: RARITY_NAME[r] }), list: SUCCESSES.filter((s) => !s.secret && s.rar === r),
            })),
            { key: 'secret', head: _jsx("span", { className: "rar-chip r-secret", children: "Secrets" }), list: SUCCESSES.filter((s) => s.secret) },
        ].filter((g) => g.list.length > 0);
    const fold = (c) => setOpen((o) => { const n = new Set(o); if (n.has(c))
        n.delete(c);
    else
        n.add(c); return n; });
    const got = (s) => unlocks.successes.has(s.id);
    const toggle = (id) => {
        if (!onShowcase)
            return;
        setMsg(null);
        if (showcase.includes(id))
            onShowcase(showcase.filter((x) => x !== id));
        else if (showcase.length >= 3)
            setMsg('Ta bannière est pleine : retires-en un d’abord.');
        else
            onShowcase([...showcase, id]);
    };
    return (_jsxs("div", { className: "trophy-list", children: [isMe && (_jsx("p", { className: "muted small", children: "Touche une raret\u00E9 ou une famille pour voir ses exploits, puis un exploit pour savoir comment l\u2019obtenir. Tu peux en \u00E9quiper 3 sur ta banni\u00E8re." })), isMe && onShowcase && showcase.length > 1 && _jsx(ShowcaseOrder, { ids: showcase, onChange: onShowcase }), _jsxs("div", { className: "sort-by", role: "radiogroup", "aria-label": "Ranger les exploits", children: [_jsx("span", { className: "muted small", children: "Ranger par" }), _jsx("button", { type: "button", role: "radio", "aria-checked": by === 'rarete', onClick: () => pick('rarete'), children: "Raret\u00E9" }), _jsx("button", { type: "button", role: "radio", "aria-checked": by === 'famille', onClick: () => pick('famille'), children: "Famille" })] }), groups.map(({ key: cat, head, list }) => {
                const n = list.filter(got).length;
                const isOpen = open.has(cat);
                return (_jsxs("section", { className: `trophy-group tr-rar${isOpen ? ' open' : ''}`, children: [_jsxs("button", { type: "button", className: "tr-rar-head", "aria-expanded": isOpen, onClick: () => fold(cat), children: [head, _jsxs("span", { className: "muted small", children: [n, "/", list.length] }), _jsx("span", { className: "tr-chev", "aria-hidden": true, children: "\u25BE" })] }), isOpen && _jsx("div", { className: "success-grid", children: list.map((s) => {
                                const hidden = !!s.secret && !got(s);
                                const on = sel === s.id;
                                return (_jsxs("div", { className: `success-cell${on ? ' on' : ''}`, children: [_jsxs("button", { className: `success-tile${showcase.includes(s.id) && got(s) ? ' in-banner' : ''}`, onClick: () => { setSel(on ? null : s.id); setMsg(null); }, "aria-expanded": on, children: [_jsx(SuccessMedal, { s: s, locked: !got(s), hidden: hidden }), _jsx("span", { className: "success-name", children: s.name }), showcase.includes(s.id) && got(s) && _jsxs("span", { className: "in-case", title: "Sur ta banni\u00E8re", children: ["Banni\u00E8re ", showcase.indexOf(s.id) + 1] })] }), on && (_jsxs("div", { className: "trophy-detail", children: [_jsx("span", { className: `rar-chip r-${s.secret ? 'secret' : s.rar}`, children: s.secret ? 'Secret' : RARITY_NAME[s.rar] }), _jsx("p", { children: hidden ? 'Exploit secret : à toi de trouver comment le débloquer !' : s.how }), _jsxs("p", { className: got(s) ? 'ok small' : 'muted small', children: [got(s) ? '✓ Débloqué' : '🔒 Pas encore débloqué', " \u00B7 ", _jsx("span", { className: "coin" }), " ", SUCCESS_COINS[s.rar], " jetons"] }), isMe && got(s) && onShowcase && (_jsx("button", { className: "btn btn-small", onClick: () => toggle(s.id), children: showcase.includes(s.id) ? 'Retirer de ma bannière' : 'Équiper sur ma bannière' })), msg && _jsx("p", { className: "notice error small", children: msg })] }))] }, s.id));
                            }) })] }, cat));
            })] }));
}
/* ---------- Onglet Titres ---------- */
// Titres de position : tous temporaires (Nicolas, 2026-12-06).
const RAR_HELP = {
    celeste: 'Temporaire : un seul joueur peut le détenir, il passe au nouveau n°1 quand quelqu’un fait mieux.',
    mythique: 'Temporaires : un seul joueur peut le détenir, il passe au nouveau n°1 quand quelqu’un fait mieux.',
};
const GROUP_HELP = {
    'Classement général': '',
    'Sur un circuit': '',
    Circuits: 'Un titre par circuit, à acheter en boutique après avoir posté un temps dessus.',
};
/** « 3 nov. » (avec l'année si ce n'est pas l'année en cours). */
function shortDate(iso) {
    const d = new Date(iso);
    const sameYear = d.getFullYear() === new Date().getFullYear();
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }), timeZone: 'Europe/Paris' });
}
export function TitleList({ unlocks, isMe, current, onWear, lost = [] }) {
    const [sel, setSel] = useState(null);
    // Titres rangés par rareté, chaque rareté se déplie en la touchant (Nicolas, 2026-12-04).
    const [open, setOpen] = useState(new Set());
    const toggle = (r) => setOpen((o) => { const n = new Set(o); if (n.has(r))
        n.delete(r);
    else
        n.add(r); return n; });
    return (_jsxs("div", { className: "trophy-list", children: [isMe && _jsx("p", { className: "muted small", children: "Touche une raret\u00E9 pour voir ses titres, puis un titre pour savoir comment l\u2019obtenir. Le titre que tu portes s\u2019affiche sous ton pseudo. Les titres de place se perdent si quelqu\u2019un te d\u00E9passe (les titres de circuit restent \u00E0 toi)." }), [...RARITY_ORDER].reverse().map((r) => {
                const list = TITLES.filter((t) => t.rar === r);
                if (!list.length)
                    return null;
                const n = list.filter((t) => unlocks.titles.has(t.id)).length;
                const isOpen = open.has(r);
                const groups = TITLE_GROUPS.filter((g) => list.some((t) => t.group === g));
                return (_jsxs("section", { className: `trophy-group tr-rar${isOpen ? ' open' : ''}`, children: [_jsxs("button", { type: "button", className: "tr-rar-head", "aria-expanded": isOpen, onClick: () => toggle(r), children: [_jsxs("span", { className: `rar-chip r-${r}`, children: [RARITY_NAME[r], "s"] }), _jsxs("span", { className: "muted small", children: [n, "/", list.length] }), _jsx("span", { className: "tr-chev", "aria-hidden": true, children: "\u25BE" })] }), isOpen && RAR_HELP[r] && _jsx("p", { className: "muted small", children: RAR_HELP[r] }), isOpen && groups.map((g) => {
                            const items = list.filter((t) => t.group === g);
                            return (_jsxs(Fragment, { children: [groups.length > 1 && _jsxs("p", { className: "title-sub muted small", children: [g, GROUP_HELP[g] ? ` · ${GROUP_HELP[g]}` : ''] }), groups.length === 1 && GROUP_HELP[g] && r !== 'celeste' && r !== 'mythique' && r !== 'legendaire' && _jsx("p", { className: "muted small", children: GROUP_HELP[g] }), _jsx("div", { className: "title-chips", children: items.map((t) => {
                                            const got = unlocks.titles.has(t.id);
                                            const holds = got ? [] : lost.filter((h) => h.title === t.id);
                                            const ghost = holds[0];
                                            return (_jsxs(Fragment, { children: [_jsxs("button", { className: `title-chip${got ? '' : ghost ? ' ghost' : ' locked'}${sel === t.id ? ' on' : ''}${current === t.id ? ' worn' : ''}`, onClick: () => setSel(sel === t.id ? null : t.id), children: [got ? _jsx(TitleText, { t: t }) : ghost ? (_jsxs("span", { className: "ttl-ghost", children: [t.name, _jsxs("small", { children: ["d\u00E9tenu du ", shortDate(ghost.since), " au ", shortDate(ghost.until)] })] })) : _jsxs("span", { className: "ttl-locked", children: ["\uD83D\uDD12 ", t.name] }), current === t.id && _jsx("span", { className: "worn-tag", children: "\u00E9quip\u00E9" })] }), sel === t.id && (_jsxs("div", { className: "trophy-detail title-detail", children: [_jsxs("span", { className: `rar-chip r-${t.rar}`, children: [RARITY_NAME[t.rar], t.temp ? ' · temporaire' : ''] }), _jsx("p", { children: t.how }), _jsx("p", { className: got ? 'ok small' : 'muted small', children: got ? '✓ Débloqué' : ghost ? 'Perdu : gardé en souvenir' : '🔒 Pas encore débloqué' }), holds.length > 0 && (_jsx("ul", { className: "ghost-list", children: holds.map((h) => _jsxs("li", { children: ["D\u00E9tenu du ", shortDate(h.since), " au ", shortDate(h.until)] }, h.since)) })), isMe && onWear && got && (_jsx("button", { className: "btn btn-small", onClick: () => { onWear(current === t.id ? null : t.id); setSel(null); }, children: current === t.id ? 'Retirer ce titre' : 'Équiper ce titre' }))] }))] }, t.id));
                                        }) })] }, g));
                        })] }, r));
            })] }));
}
/* ---------- Titre sur la bannière : même bulle d'explication que les exploits (Nicolas, 2026-12-04) ---------- */
export function TitleTip({ t, style }) {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    const hover = useRef(false);
    useEffect(() => {
        if (!open)
            return;
        const close = (e) => { if (!ref.current?.contains(e.target))
            setOpen(false); };
        document.addEventListener('pointerdown', close);
        return () => document.removeEventListener('pointerdown', close);
    }, [open]);
    return (_jsxs("span", { className: "title-tip-wrap", ref: ref, onPointerLeave: (e) => { if (e.pointerType === 'mouse')
            setOpen(false); }, children: [_jsx("button", { type: "button", className: `hp-title hp-title-btn r-${t.rar}`, style: style, "aria-expanded": open, onPointerEnter: (e) => { if (e.pointerType === 'mouse')
                    setOpen(true); }, onPointerDown: (e) => { hover.current = e.pointerType === 'mouse'; }, onClick: () => setOpen((o) => (o && !hover.current ? false : true)), children: _jsx(TitleText, { t: t }) }), open && (_jsxs("div", { className: "case-tip title-tip", role: "tooltip", children: [_jsxs("span", { className: `rar-chip r-${t.rar}`, children: [RARITY_NAME[t.rar], t.temp ? ' · temporaire' : ''] }), _jsx("b", { children: t.name }), _jsx("p", { children: t.how })] }))] }));
}
