import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Coin, showProfileWave, useSession, useWallet } from './common';
import { api } from '../lib/api';
import { formatShort, shopClock, TITLE_PRICE, titleSlots } from '../lib/banners';
import { COURSE_BY_ID, courseGroups, GROUP_COLORS, RECORD_TITLES } from '../lib/courses';
import { RARITY_NAME, TITLES } from '../lib/achievements';
import { play } from '../lib/sound';
/* Coin « Titres » de la boutique (Nicolas, 2026-12-04) :
   poster un temps sur un circuit débloque son titre, qu'on achète ensuite avec des jetons.
   4 titres à la fois, les mêmes pour tous, renouvelés à chaque heure pile (titleSlots). */
export function TitleShop({ now }) {
    const { session } = useSession();
    const { wallet } = useWallet();
    const played = new Set(wallet?.played ?? []);
    const owned = new Set(wallet?.titles ?? []);
    const slots = titleSlots(now).map((id) => COURSE_BY_ID[id]);
    const left = shopClock(now).left;
    return (_jsxs("div", { className: "tshop", children: [session?.profile && (_jsx("div", { className: "timers", children: _jsxs("span", { className: "tshop-count", children: [_jsx("b", { children: owned.size }), "/48 titres"] }) })), _jsxs("h2", { className: "shop-title", children: ["Arrivage ", _jsx(Timer, { ms: left })] }), _jsx("div", { className: "tgrid tgrid-4", children: slots.map((c) => {
                    const g = groupOf(c);
                    const [c1, c2] = GROUP_COLORS[g];
                    return (_jsx("div", { style: { '--c1': c1, '--c2': c2 }, children: _jsx(TitleCard, { c: c, cup: g, played: played.has(c.id), owned: owned.has(c.id) }) }, c.id));
                }) })] }));
}
function groupOf(c) {
    return courseGroups().find((g) => g.courses.includes(c))?.name ?? c.cup;
}
function TitleCard({ c, cup, played, owned }) {
    const { session } = useSession();
    const navigate = useNavigate();
    const { wallet, refreshWallet } = useWallet();
    const [confirm, setConfirm] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const [justBought, setJustBought] = useState(false);
    const [equipped, setEquipped] = useState(false);
    const logged = !!session?.profile;
    const locked = logged && !played && !owned;
    const miss = wallet ? TITLE_PRICE - wallet.coins : 0;
    const rar = TITLES.find((t) => t.id === 'c:' + c.id)?.rar ?? 'commun';
    async function buy() {
        setBusy(true);
        setError(null);
        try {
            await api.buyTitle(c.id);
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
            await api.setTitle('c:' + c.id);
            play('title');
            setEquipped(true);
            if (session?.profile)
                navigate(`/joueur/${session.profile.id}`);
        }
        catch (e) {
            play('nope');
            setError(e.message);
        }
    }
    return (_jsxs("article", { className: `tcard r-${rar} ${owned ? 'own' : ''} ${locked ? 'lock' : ''} ${logged && played && !owned ? 'ready' : ''}`, children: [_jsxs("div", { className: "tplate", children: [_jsx("span", { className: "tplate-name", children: RECORD_TITLES[c.id] }), _jsx("span", { className: `rar-chip tplate-rar r-${rar}`, children: RARITY_NAME[rar] }), owned && _jsx("span", { className: "tplate-tag yes", children: "\u2713 Poss\u00E9d\u00E9" }), logged && played && !owned && _jsx("span", { className: "tplate-tag new", children: "D\u00E9bloqu\u00E9" }), locked && _jsx("span", { className: "tplate-tag lockd", children: "\uD83D\uDD12 Poste un temps sur ce circuit" })] }), _jsxs("div", { className: "tfoot", children: [_jsxs(Link, { to: `/circuit/${c.id}`, className: "tcourse", children: [c.name, _jsx("small", { children: cup })] }), owned ? (_jsx("span", { className: "tdone", children: "Dans tes titres" })) : locked ? (_jsxs(Link, { to: `/circuit/${c.id}`, className: "price-pill buy-pill poor tlock", title: "Poste un temps sur ce circuit pour d\u00E9bloquer ce titre", children: ["\uD83D\uDD12 ", TITLE_PRICE] })) : !logged ? (_jsxs("span", { className: "price-pill", children: [_jsx(Coin, { size: 14 }), " ", TITLE_PRICE] })) : confirm ? (_jsxs("span", { className: "confirm", children: [_jsx("button", { className: "buy", disabled: busy, onClick: buy, children: busy ? '…' : _jsxs(_Fragment, { children: ["Acheter ", _jsx(Coin, { size: 14 }), " ", TITLE_PRICE] }) }), _jsx("button", { className: "btn btn-ghost", onClick: () => setConfirm(false), children: "Annuler" })] })) : (_jsxs("button", { className: `price-pill buy-pill ${miss > 0 ? 'poor' : ''}`, disabled: miss > 0, onClick: () => setConfirm(true), title: miss > 0 ? `Il te manque ${miss} jetons` : undefined, children: [_jsx(Coin, { size: 14 }), " ", TITLE_PRICE] }))] }), error && _jsx("p", { className: "miss", children: error }), justBought && owned && (_jsx("div", { className: "equip-now", children: equipped ? _jsx("span", { className: "equip-done", children: "\u2713 \u00C9quip\u00E9" }) : _jsxs("button", { className: "equip-btn", onClick: equipNow, children: ["\u00C9quiper", _jsx("span", { className: "eq-long", children: " maintenant" })] }) }))] }));
}
/** Minuteur sobre : petite horloge, ce qui change, et dans combien de temps (Nicolas, 2026-12-05). */
export function Timer({ label = '', ms }) {
    return (_jsxs("span", { className: "timer", title: `${label ? label + ' : renouvelées' : 'Change'} dans ${formatShort(ms)}`, children: [_jsxs("svg", { viewBox: "0 0 24 24", width: "14", height: "14", "aria-hidden": true, children: [_jsx("circle", { cx: "12", cy: "13", r: "8", fill: "none", stroke: "currentColor", strokeWidth: "2" }), _jsx("path", { d: "M12 9v4l2.5 2M9.5 2.5h5", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round" })] }), label && _jsxs(_Fragment, { children: [label, " "] }), _jsx("b", { children: formatShort(ms) })] }));
}
