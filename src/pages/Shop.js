import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Banner } from '../components/Banner';
import { Coin, showProfileWave, useSession, useWallet } from '../components/common';
import { api } from '../lib/api';
import { MIN_COURSES, PRICE, RARITY_LABEL, shopClock, shopItems } from '../lib/banners';
import { Champi } from '../components/Secrets';
import { Timer, TitleShop } from '../components/TitleShop';
import { play } from '../lib/sound';
const nf = (n) => n.toLocaleString('fr-FR');
const RANK = { commun: 0, rare: 1, epique: 2, legendaire: 3, mythique: 4 };
export default function Shop() {
    const { session } = useSession();
    const { wallet } = useWallet();
    const [now, setNow] = useState(Date.now());
    const [tab, setTab] = useState(() => (location.hash.includes('titres') ? 'titles' : 'banners'));
    useEffect(() => {
        const t = setInterval(() => setNow(Date.now()), 30000);
        return () => clearInterval(t);
    }, []);
    const meId = session?.profile?.id;
    useEffect(() => {
        if (meId)
            void api.trackEvent('shop_day');
    }, [meId]);
    const { featured, slots, mythic } = shopItems(now);
    const clock = shopClock(now);
    return (_jsxs("div", { className: "shop", children: [_jsxs("div", { className: "page-head shop-top", children: [_jsx("div", { children: _jsxs("h1", { children: ["Boutique ", _jsx(Champi, { spot: "boutique" })] }) }), wallet ? (_jsxs("span", { className: "wallet-big", title: "Tes jetons", children: [_jsx(Coin, { size: 18 }), " ", _jsx("span", { className: "wnum", children: nf(wallet.coins) })] })) : (!session?.profile && _jsx(Link, { to: "/connexion", className: "btn btn-primary", children: "Connecte-toi pour acheter" }))] }), _jsxs("div", { className: "shop-tabs", role: "tablist", children: [_jsxs("button", { role: "tab", "aria-selected": tab === 'banners', onClick: () => setTab('banners'), children: [_jsx("span", { className: "st-ico st-banner", "aria-hidden": true }), "Banni\u00E8res"] }), _jsxs("button", { role: "tab", "aria-selected": tab === 'titles', onClick: () => setTab('titles'), children: [_jsx("span", { className: "st-ico st-title", "aria-hidden": true }), "Titres"] })] }), tab === 'titles' ? _jsx(TitleShop, { now: now }) : _jsxs(_Fragment, { children: [mythic && (_jsx("div", { className: "timers", children: _jsx("a", { className: "myth-pill", href: "#mythique", onClick: (e) => { e.preventDefault(); document.getElementById('mythique')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, children: "\u2726 Une mythique est en vente en ce moment \u2193" }) })), _jsxs("h2", { className: "shop-title", children: ["Arrivage ", _jsx(Timer, { ms: clock.left })] }), _jsx("div", { className: "shop-grid", children: [...slots].sort((x, y) => RANK[x.rar] - RANK[y.rar]).map((b) => (_jsx(ShopCard, { b: b }, b.id))) }), _jsxs("h2", { className: "shop-title", children: ["\u2605 Tr\u00E9sors ", _jsx(Timer, { ms: clock.left })] }), _jsx("div", { className: "shop-feat", children: [...featured].sort((x, y) => RANK[x.rar] - RANK[y.rar]).map((b) => (_jsx(ShopCard, { b: b, big: true }, b.id))) }), mythic && (_jsxs(_Fragment, { children: [_jsxs("h2", { className: "shop-title mythic-title", id: "mythique", children: ["\u2726 Mythique ", _jsx(Timer, { ms: clock.left })] }), _jsx("div", { className: "shop-feat", children: _jsx(ShopCard, { b: mythic, big: true }) })] }))] })] }));
}
function ShopCard({ b, big = false }) {
    const { session } = useSession();
    const navigate = useNavigate();
    const { wallet, refreshWallet } = useWallet();
    const [confirm, setConfirm] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const [justBought, setJustBought] = useState(false);
    const [equipped, setEquipped] = useState(false);
    const price = PRICE[b.rar];
    const owned = !!wallet?.owned.includes(b.id);
    const need = MIN_COURSES[b.rar];
    const locked = !!wallet && wallet.coursesPlayed < need;
    const miss = wallet ? price - wallet.coins : 0;
    async function buy() {
        setBusy(true);
        setError(null);
        try {
            await api.buyBanner(b.id);
            play('buy');
            await refreshWallet();
            setConfirm(false);
            setJustBought(true);
            showProfileWave();
        }
        catch (e) {
            play('nope');
            setError(e.message);
        }
        finally {
            setBusy(false);
        }
    }
    async function equipNow() {
        setError(null);
        try {
            await api.equipBanner(b.id);
            play('banner');
            await refreshWallet();
            setEquipped(true);
            if (session?.profile)
                navigate(`/joueur/${session.profile.id}`);
        }
        catch (e) {
            play('nope');
            setError(e.message);
        }
    }
    return (_jsxs("article", { className: `shop-card r-${b.rar} ${big ? 'featured' : ''} ${owned ? 'owned' : ''}`, children: [session?.profile && _jsx("span", { className: `own-tag ${owned ? 'yes' : 'no'}`, children: owned ? '✓ Possédée' : 'Nouveau' }), _jsxs("div", { className: "sc-art", children: [_jsx(Banner, { id: b.id }), _jsx("h3", { className: "shop-h", children: b.name })] }), _jsxs("div", { className: "shop-info", children: [_jsx("span", { className: `rar-chip r-${b.rar}`, children: RARITY_LABEL[b.rar] }), owned ? (_jsx(Link, { to: "/collection", className: "shop-owned", children: "Dans tes banni\u00E8res" })) : !session?.profile ? (_jsxs("span", { className: "price-pill", children: [_jsx(Coin, { size: 14 }), " ", nf(price)] })) : (_jsxs("button", { className: `price-pill buy-pill ${miss > 0 || locked ? 'poor' : ''}${confirm ? ' on' : ''}`, disabled: miss > 0 || locked, onClick: () => setConfirm((c) => !c), title: locked ? `Il faut un temps sur ${need} circuits` : miss > 0 ? `Il te manque ${nf(miss)} jetons` : 'Acheter', children: [locked ? '🔒' : _jsx(Coin, { size: 14 }), " ", nf(price)] }))] }), need > 0 && !owned && locked && (_jsxs("p", { className: `cond ${locked ? 'locked' : 'ok'}`, children: [locked ? '🔒' : '✓', " Un temps sur ", need === 48 ? 'les 48' : need, " circuits", wallet ? ` (toi : ${wallet.coursesPlayed})` : ''] })), !owned && session?.profile && miss > 0 && _jsxs("p", { className: "miss", children: ["Il te manque ", nf(miss), " jetons"] }), error && _jsx("p", { className: "miss", children: error }), justBought && owned && (_jsx("div", { className: "equip-now", children: equipped ? _jsx("span", { className: "equip-done", children: "\u2713 \u00C9quip\u00E9e" }) : _jsxs("button", { className: "equip-btn", onClick: equipNow, children: ["\u00C9quiper", _jsx("span", { className: "eq-long", children: " maintenant" })] }) })), confirm && !owned && (_jsxs("div", { className: "confirm shop-confirm", children: [_jsx("button", { className: "buy", disabled: busy, onClick: buy, children: busy ? '…' : _jsxs(_Fragment, { children: ["Acheter ", _jsx(Coin, { size: 14 }), " ", nf(price)] }) }), _jsx("button", { className: "btn btn-ghost", onClick: () => setConfirm(false), children: "Annuler" })] }))] }));
}
