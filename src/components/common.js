import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { COURSE_BY_ID, GROUP_COLORS } from '../lib/courses';
import { levelInfo } from '../lib/rules';
const Ctx = createContext({ session: null, loading: true, refresh: async () => { } });
export function SessionProvider({ children }) {
    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(true);
    const refresh = useCallback(async () => {
        setSession(await api.getSession());
        setLoading(false);
    }, []);
    useEffect(() => {
        refresh();
        return api.onAuthChange(() => void refresh());
    }, [refresh]);
    return _jsx(Ctx.Provider, { value: { session, loading, refresh }, children: children });
}
export const useSession = () => useContext(Ctx);
const WCtx = createContext({ wallet: null, refreshWallet: async () => { }, loyalty: null, claimDaily: async () => null });
export function WalletProvider({ children }) {
    const { session } = useSession();
    const [wallet, setWallet] = useState(null);
    const [loyalty, setLoyalty] = useState(null);
    const hasProfile = !!session?.profile;
    const refreshWallet = useCallback(async () => {
        setWallet(hasProfile ? await api.getWallet().catch(() => null) : null);
    }, [hasProfile]);
    const refreshLoyalty = useCallback(async () => {
        setLoyalty(hasProfile ? await api.getLoyalty().catch(() => null) : null);
    }, [hasProfile]);
    // Les jetons du jour ne sont plus donnés tout seuls à l'ouverture : il faut toucher le coffre (Nicolas, 2026-12-05).
    useEffect(() => {
        void refreshWallet();
        void refreshLoyalty();
    }, [refreshWallet, refreshLoyalty]);
    // Le site resté ouvert après minuit : le coffre se rallume quand on revient sur l'onglet.
    useEffect(() => {
        const onShow = () => document.visibilityState === 'visible' && void refreshLoyalty();
        document.addEventListener('visibilitychange', onShow);
        return () => document.removeEventListener('visibilitychange', onShow);
    }, [refreshLoyalty]);
    const claimDaily = useCallback(async () => {
        const d = await api.claimDaily();
        await Promise.all([refreshWallet(), refreshLoyalty()]);
        return d;
    }, [refreshWallet, refreshLoyalty]);
    return _jsx(WCtx.Provider, { value: { wallet, refreshWallet, loyalty, claimDaily }, children: children });
}
export const useWallet = () => useContext(WCtx);
export function Coin({ size = 16 }) {
    return _jsx("span", { className: "coin", style: { width: size, height: size }, "aria-hidden": true });
}
/* ---------- Chargement de données ---------- */
export function useData(load, deps) {
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [n, setN] = useState(0);
    useEffect(() => {
        let alive = true;
        setError(null);
        load()
            .then((d) => alive && setData(d))
            .catch((e) => alive && setError(e.message));
        return () => {
            alive = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [...deps, n]);
    return { data, error, reload: () => setN((x) => x + 1) };
}
export function Loading({ error }) {
    if (error)
        return _jsx("p", { className: "notice error", children: error });
    return _jsx("p", { className: "loading", children: "Chargement\u2026" });
}
/* ---------- Petits éléments d'affichage ---------- */
export function LevelChip({ xp }) {
    const info = levelInfo(xp);
    return (_jsx("span", { className: "level-chip", style: { '--tier': info.tier.color }, title: `${info.tier.name} · niveau ${info.level}`, children: info.level }));
}
export function PlayerLink({ id, pseudo, country, xp }) {
    return (_jsxs(Link, { to: `/joueur/${id}`, className: "player-link", children: [_jsx("span", { className: "pseudo", title: pseudo, children: pseudo }), xp !== undefined && _jsx(LevelChip, { xp: xp })] }));
}
export function RankCell({ rank }) {
    const cls = rank === 1 ? 'gold' : rank === 2 ? 'silver' : rank === 3 ? 'bronze' : rank <= 10 ? 'top10' : '';
    return _jsx("span", { className: `rank ${cls}`, children: rank });
}
/** Petit trait à la couleur de la coupe (pas d'icône, pas d'image du jeu). */
export function CourseThumb({ id, size = 'md' }) {
    const c = COURSE_BY_ID[id];
    const [c1, c2] = (c && GROUP_COLORS[c.cup]) || ['#8a93a3', '#c8d2e6'];
    return _jsx("span", { className: `course-bar ${size}`, style: { background: `linear-gradient(180deg, ${c1}, ${c2})` }, "aria-hidden": true });
}
export function LevelBar({ xp }) {
    const info = levelInfo(xp);
    return (_jsxs("div", { className: "level-bar", style: { '--tier': info.tier.color }, children: [_jsxs("div", { className: "level-bar-head", children: [_jsxs("span", { className: "level-big", children: ["Niv. ", info.level] }), _jsx("span", { className: "tier-name", children: info.tier.name })] }), _jsx("div", { className: "bar", children: _jsx("div", { className: "fill", style: { width: `${info.progress * 100}%` } }) }), _jsx("div", { className: "level-bar-foot", children: info.nextLevelXp === null ? 'Niveau maximum atteint' : `${(info.nextLevelXp - xp).toLocaleString('fr-FR')} XP avant le niveau ${info.level + 1}` })] }));
}
/** Après un achat : une vague lumineuse passe sur la pastille de profil du haut, pour montrer où équiper ses achats (Nicolas, 2026-12-05). */
export function showProfileWave() {
    window.dispatchEvent(new Event('mk-profile-wave'));
}
