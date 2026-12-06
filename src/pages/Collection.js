import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Fragment, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Banner } from '../components/Banner';
import { Loading, useSession, useWallet } from '../components/common';
import { api } from '../lib/api';
import { BANNERS, RARITY_LABEL } from '../lib/banners';
import { Champi } from '../components/Secrets';
import { play } from '../lib/sound';
// Raretés de la plus rare à la plus commune, comme les onglets Titres et Exploits (Nicolas, 2026-12-06).
const RARS = ['mythique', 'legendaire', 'epique', 'rare', 'commun'].filter((r) => BANNERS.some((b) => b.rar === r));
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
    // Chaque rareté est fermée et se déplie en la touchant, comme les titres (Nicolas, 2026-12-06).
    const [open, setOpen] = useState(new Set());
    const toggle = (r) => setOpen((o) => { const n = new Set(o); if (n.has(r))
        n.delete(r);
    else
        n.add(r); return n; });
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
    return (_jsxs("div", { className: "trophy-list", children: [_jsxs("p", { className: "muted small", children: ["Touche une raret\u00E9 pour voir ses banni\u00E8res, puis une banni\u00E8re que tu as pour l\u2019\u00E9quiper. Les autres s\u2019ach\u00E8tent en ", _jsx(Link, { to: "/boutique", children: "boutique" }), ". ", _jsx(Champi, { spot: "collection" })] }), error && _jsx("p", { className: "notice error", children: error }), RARS.map((r) => {
                const list = BANNERS.filter((b) => b.rar === r);
                const n = list.filter((b) => wallet.owned.includes(b.id)).length;
                const isOpen = open.has(r);
                const cats = [...new Set(list.map((b) => b.cat))];
                return (_jsxs("section", { className: `trophy-group tr-rar${isOpen ? ' open' : ''}`, children: [_jsxs("button", { type: "button", className: "tr-rar-head", "aria-expanded": isOpen, onClick: () => toggle(r), children: [_jsxs("span", { className: `rar-chip r-${r}`, children: [RARITY_LABEL[r], "s"] }), _jsxs("span", { className: "muted small", children: [n, "/", list.length] }), _jsx("span", { className: "tr-chev", "aria-hidden": true, children: "\u25BE" })] }), isOpen && cats.map((cat) => (_jsxs(Fragment, { children: [cats.length > 1 && _jsx("p", { className: "title-sub muted small", children: cat }), _jsx("div", { className: "collection-grid", children: list.filter((b) => b.cat === cat).map((b) => {
                                        const own = wallet.owned.includes(b.id);
                                        const on = wallet.equipped === b.id;
                                        return (_jsxs("button", { className: `coll-card ${own ? 'own' : 'missing'} ${on ? 'on' : ''}`, disabled: !own || on, onClick: () => equip(b.id), children: [own ? _jsx(Banner, { id: b.id }) : _jsx("div", { className: `bn-hidden r-${b.rar}`, "aria-hidden": true, children: _jsx("span", { children: "?" }) }), _jsx("span", { className: "coll-name", children: b.name }), on ? _jsx("span", { className: "coll-state on", children: "\u2713 \u00C9quip\u00E9e" }) : own ? _jsx("span", { className: "coll-state", children: "\u00C9quiper" }) : _jsx("span", { className: "coll-state", children: "\uD83D\uDD12 \u00C0 la boutique" })] }, b.id));
                                    }) })] }, cat)))] }, r));
            })] }));
}
