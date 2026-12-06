import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
// Succès secrets qu'on débloque en cliquant : Boo caché, champignons cachés, logo, page introuvable…
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../lib/api';
import { SUCCESS_BY_ID } from '../lib/achievements';
import { useSession } from './common';
import { play } from '../lib/sound';
const Ctx = createContext({ unlock: () => { }, champiSpots: [], findChampi: () => { }, toast: () => { } });
export const useSecrets = () => useContext(Ctx);
/** Réglages de rareté des surprises (Nicolas, 2026-12-05 : « très très rare », on peut même ne jamais les voir). */
export const CHAMPI_PER_DAY = 1;
export const CHAMPI_DAY_CHANCE = 1 / 3;
export const BOO_CHANCE = 1 / 500;
export const CHAMPI_SPOTS = ['accueil', 'classement', 'circuits', 'circuit', 'regles', 'boutique', 'collection', 'profil', 'poster', 'pied'];
const parisToday = () => new Date().toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' });
function seeded(str) {
    let h = 2166136261;
    for (const ch of str)
        h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296);
}
const store = {
    get(k) { try {
        return localStorage.getItem(k);
    }
    catch {
        return null;
    } },
    set(k, v) { try {
        localStorage.setItem(k, v);
    }
    catch { /* rien */ } },
};
export function SecretsProvider({ children }) {
    const { session } = useSession();
    const me = session?.profile?.id ?? null;
    const [found, setFound] = useState(new Set());
    const [champis, setChampis] = useState(3);
    const [loaded, setLoaded] = useState(false);
    const [msg, setMsg] = useState(null);
    const [todayFound, setTodayFound] = useState([]);
    const day = parisToday();
    useEffect(() => {
        if (!me)
            return;
        let alive = true;
        api.getProgress(me).then((p) => {
            if (!alive || !p)
                return;
            setFound(new Set(p.secrets));
            setChampis(p.events.champi ?? 0);
            setLoaded(true);
        }).catch(() => { });
        setTodayFound((store.get(`mkr-champi-${me}-${day}`) ?? '').split(',').filter(Boolean));
        return () => { alive = false; };
    }, [me, day]);
    useEffect(() => {
        if (!msg)
            return;
        const t = setTimeout(() => setMsg(null), 5000);
        return () => clearTimeout(t);
    }, [msg]);
    const unlock = useCallback((id) => {
        if (!me || !loaded || found.has(id))
            return;
        setFound((s) => new Set(s).add(id));
        void api.trackEvent('secret', id);
        setMsg(`Exploit secret débloqué : ${SUCCESS_BY_ID[id]?.name ?? id} !`);
        play('exploit');
    }, [me, loaded, found]);
    // Rareté (Nicolas, 2026-12-05 : « beaucoup plus rare ») : 1 seul champignon caché par jour, à une place différente chaque jour,
    // et seulement certains jours (CHAMPI_DAY_CHANCE), tant que les 3 champignons ne sont pas trouvés.
    const champiSpots = useMemo(() => {
        if (!me || champis >= 3 || todayFound.length >= CHAMPI_PER_DAY)
            return [];
        const r = seeded(me + day);
        if (r() >= CHAMPI_DAY_CHANCE)
            return [];
        const pool = [...CHAMPI_SPOTS];
        const picked = [];
        while (picked.length < CHAMPI_PER_DAY && pool.length)
            picked.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
        return picked.filter((s) => !todayFound.includes(s));
    }, [me, day, champis, todayFound]);
    const findChampi = useCallback((spot) => {
        if (!me)
            return;
        const next = [...todayFound, spot];
        setTodayFound(next);
        store.set(`mkr-champi-${me}-${day}`, next.join(','));
        void api.trackEvent('champi');
        const n = champis + 1;
        setChampis(n);
        setMsg(n >= 3 ? 'Exploit secret débloqué : Chasse aux champis !' : `Champignon caché trouvé : ${n}/3`);
        play(n >= 3 ? 'exploit' : 'coins');
    }, [me, day, todayFound, champis]);
    return (_jsxs(Ctx.Provider, { value: { unlock, champiSpots, findChampi, toast: setMsg }, children: [children, msg && (_jsxs("div", { className: "secret-toast", role: "status", children: [_jsxs("span", { children: ["\uD83E\uDD2B ", msg] }), _jsx("button", { "aria-label": "Fermer", onClick: () => setMsg(null), children: "\u00D7" })] })), _jsx(Boo, {})] }));
}
/** Petit champignon caché : n'apparaît que si c'est une des cachettes du jour du joueur. */
export function Champi({ spot }) {
    const { champiSpots, findChampi } = useSecrets();
    if (!champiSpots.includes(spot))
        return null;
    return (_jsx("button", { className: "champi", "aria-label": "Champignon cach\u00E9", onClick: () => findChampi(spot), children: _jsxs("svg", { viewBox: "0 0 24 24", width: "18", height: "18", "aria-hidden": true, children: [_jsx("path", { d: "M3 12a9 8 0 0 1 18 0z", fill: "#ff3b3b" }), _jsx("circle", { cx: "8.5", cy: "8.5", r: "1.8", fill: "#fff" }), _jsx("circle", { cx: "15", cy: "7.5", r: "1.5", fill: "#fff" }), _jsx("path", { d: "M8 12v4.5a4 4 0 0 0 8 0V12z", fill: "#fff3e0", stroke: "#d9b38c", strokeWidth: ".8" })] }) }));
}
/** Boo : apparaît rarement (BOO_CHANCE par page) pour les joueurs connectés. */
function Boo() {
    const { unlock } = useSecrets();
    const { session } = useSession();
    const loc = useLocation();
    const [show, setShow] = useState(null);
    useEffect(() => {
        if (!session?.profile)
            return setShow(null);
        setShow(Math.random() < BOO_CHANCE ? { x: 8 + Math.random() * 80, y: 30 + Math.random() * 50 } : null);
    }, [loc.pathname, session?.profile]);
    if (!show)
        return null;
    return (_jsx("button", { className: "boo", style: { left: `${show.x}%`, top: `${show.y}%` }, "aria-label": "Boo", onClick: () => { unlock('coucou'); setShow(null); }, children: _jsxs("svg", { viewBox: "0 0 24 24", width: "34", height: "34", "aria-hidden": true, children: [_jsx("path", { d: "M5 20V11a7 7 0 0 1 14 0v9l-2.3-1.6L14.4 20l-2.4-1.6L9.6 20l-2.3-1.6z", fill: "#fff", stroke: "#c9d1e6", strokeWidth: ".8" }), _jsx("ellipse", { cx: "9.5", cy: "11", rx: "1.1", ry: "1.6", fill: "#121a33" }), _jsx("ellipse", { cx: "14.5", cy: "11", rx: "1.1", ry: "1.6", fill: "#121a33" }), _jsx("path", { d: "M10 15c1.2 1 2.8 1 4 0", stroke: "#ff2e7e", strokeWidth: "1.2", fill: "none", strokeLinecap: "round" })] }) }));
}
/** Logo : 10 clics de suite débloquent « Clic clic clic ». */
export function useLogoClicks() {
    const { unlock } = useSecrets();
    const clicks = useRef([]);
    return () => {
        const now = Date.now();
        clicks.current = [...clicks.current.filter((t) => now - t < 5000), now];
        if (clicks.current.length >= 10)
            unlock('clic');
    };
}
export function NotFound() {
    return (_jsxs("section", { className: "card", children: [_jsx("h1", { children: "Page introuvable" }), _jsx("p", { children: "Tu as pris un mauvais raccourci : cette page n\u2019existe pas." }), _jsx(Link, { to: "/", className: "btn btn-primary", children: "Retour \u00E0 l\u2019accueil" })] }));
}
/** Page cachée /urlbug : débloque l'exploit secret « URLbug » (id gardé : egare). */
export function UrlBug() {
    const { unlock } = useSecrets();
    useEffect(() => unlock('egare'), [unlock]);
    return (_jsxs("section", { className: "card", children: [_jsx("h1", { children: "URLbug" }), _jsx("p", { children: "Bien jou\u00E9, tu as trouv\u00E9 l\u2019adresse secr\u00E8te\u00A0!" }), _jsx(Link, { to: "/", className: "btn btn-primary", children: "Retour \u00E0 l\u2019accueil" })] }));
}
