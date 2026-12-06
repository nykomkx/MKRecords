import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Banner } from '../components/Banner';
import { Loading, useSession, useWallet } from '../components/common';
import { api } from '../lib/api';
import { BANNERS, RARITY_LABEL } from '../lib/banners';
import { Champi } from '../components/Secrets';
import { play } from '../lib/sound';
// Familles rangées de la plus commune à la plus rare (commune → mythique).
const RANK = { commun: 0, rare: 1, epique: 2, legendaire: 3, mythique: 4 };
const CATS = [...new Set(BANNERS.map((b) => b.cat))].sort((a, b) => RANK[BANNERS.find((x) => x.cat === a).rar] - RANK[BANNERS.find((x) => x.cat === b).rar]);
/* Bannières : onglet du profil du joueur (Nicolas, 2026-12-04). L'ancienne page /collection y renvoie. */
export default function Collection() {
    const { session, loading } = useSession();
    if (loading)
        return _jsx(Loading, {});
    if (!session)
        return _jsx(Navigate, { to: "/connexion", replace: true });
    if (!session.profile)
        return _jsx(Navigate, { to: "/bienvenue", replace: true });
    return _jsx(Navigate, { to: `/joueur/${session.profile.id}?onglet=bannieres`, replace: true });
}
export function BannerCollection() {
    const { wallet, refreshWallet } = useWallet();
    const [error, setError] = useState(null);
    if (!wallet)
        return _jsx(Loading, {});
    async function equip(id) {
        setError(null);
        try {
            await api.equipBanner(id);
            play('banner');
            await refreshWallet();
        }
        catch (e) {
            play('nope');
            setError(e.message);
        }
    }
    return (_jsxs("div", { className: "trophy-list", children: [_jsxs("p", { className: "muted small", children: ["Touche une banni\u00E8re que tu as pour l\u2019\u00E9quiper. Les autres s\u2019ach\u00E8tent en ", _jsx(Link, { to: "/boutique", children: "boutique" }), ". ", _jsx(Champi, { spot: "collection" })] }), error && _jsx("p", { className: "notice error", children: error }), CATS.map((cat) => (_jsxs("section", { className: "trophy-group", children: [_jsxs("h3", { children: [cat, " ", _jsx("span", { className: `rar-chip r-${BANNERS.find((b) => b.cat === cat).rar}`, children: RARITY_LABEL[BANNERS.find((b) => b.cat === cat).rar] })] }), _jsx("div", { className: "collection-grid", children: BANNERS.filter((b) => b.cat === cat).map((b) => {
                            const own = wallet.owned.includes(b.id);
                            const on = wallet.equipped === b.id;
                            return (_jsxs("button", { className: `coll-card ${own ? 'own' : 'missing'} ${on ? 'on' : ''}`, disabled: !own || on, onClick: () => equip(b.id), children: [own ? _jsx(Banner, { id: b.id }) : _jsx("div", { className: `bn-hidden r-${b.rar}`, "aria-hidden": true, children: _jsx("span", { children: "?" }) }), _jsx("span", { className: "coll-name", children: b.name }), _jsx("span", { className: `rar-chip r-${b.rar}`, children: RARITY_LABEL[b.rar] }), on ? _jsx("span", { className: "coll-state on", children: "\u2713 \u00C9quip\u00E9e" }) : own ? _jsx("span", { className: "coll-state", children: "\u00C9quiper" }) : _jsx("span", { className: "coll-state", children: "\uD83D\uDD12 \u00C0 la boutique" })] }, b.id));
                        }) })] }, cat)))] }));
}
