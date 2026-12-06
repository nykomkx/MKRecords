import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/* Coffre de fidélité et bouton son, en haut à côté du porte-monnaie (Nicolas, 2026-12-05).
   Le coffre brille quand les jetons du jour sont prêtes ; on le touche, une grande fenêtre s'ouvre sur place
   (pas de nouvelle page) avec la série en cours, la frise des 7 jours et les paliers. */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { chestCoins, MILESTONES, weekPos } from '../lib/loyalty';
import { play, setSoundOn, soundOn } from '../lib/sound';
import { Coin, useWallet } from './common';
export function ChestIcon({ open = false, size = 22 }) {
    return (_jsxs("svg", { className: `chest-svg${open ? ' open' : ''}`, width: size, height: size, viewBox: "0 0 48 48", "aria-hidden": true, children: [_jsxs("defs", { children: [_jsxs("linearGradient", { id: "chWood", x1: "0", y1: "0", x2: "0", y2: "1", children: [_jsx("stop", { offset: "0", stopColor: "#ff5a76" }), _jsx("stop", { offset: "1", stopColor: "#d81642" })] }), _jsxs("linearGradient", { id: "chGold", x1: "0", y1: "0", x2: "1", y2: "1", children: [_jsx("stop", { offset: "0", stopColor: "#fff3a8" }), _jsx("stop", { offset: ".5", stopColor: "#ffc81e" }), _jsx("stop", { offset: "1", stopColor: "#e89400" })] })] }), open && _jsx("ellipse", { className: "chest-light", cx: "24", cy: "22", rx: "16", ry: "8", fill: "#ffe46b" }), _jsx("rect", { x: "6", y: "22", width: "36", height: "20", rx: "4", fill: "url(#chWood)" }), _jsx("rect", { x: "6", y: "22", width: "36", height: "20", rx: "4", fill: "none", stroke: "url(#chGold)", strokeWidth: "3" }), _jsx("rect", { x: "20", y: "22", width: "8", height: "20", fill: "url(#chGold)" }), _jsxs("g", { className: "chest-lid", children: [_jsx("path", { d: "M6 22v-4a12 12 0 0 1 12-12h12a12 12 0 0 1 12 12v4z", fill: "url(#chWood)", stroke: "url(#chGold)", strokeWidth: "3", strokeLinejoin: "round" }), _jsx("rect", { x: "20", y: "7", width: "8", height: "15", fill: "url(#chGold)" })] }), _jsx("rect", { x: "21", y: "25", width: "6", height: "7", rx: "2", fill: "#7a3b00" })] }));
}
/** Petit coffre de la barre du haut + sa fenêtre. */
export function LoyaltyChest() {
    const { loyalty } = useWallet();
    const [open, setOpen] = useState(false);
    if (!loyalty)
        return null;
    const ready = !loyalty.claimedToday;
    return (_jsxs(_Fragment, { children: [_jsxs("button", { className: `chest-btn${ready ? ' ready' : ''}`, onClick: () => { play('open'); setOpen(true); }, title: ready ? 'Tes jetons du jour t’attendent !' : 'Ta fidélité', "aria-label": ready ? 'Coffre du jour : jetons à récupérer' : 'Coffre de fidélité', children: [_jsx(ChestIcon, {}), ready && _jsx("span", { className: "chest-dot", "aria-hidden": true })] }), open && createPortal(_jsx(LoyaltyWindow, { onClose: () => setOpen(false) }), document.body)] }));
}
function LoyaltyWindow({ onClose }) {
    const { loyalty, claimDaily } = useWallet();
    const [busy, setBusy] = useState(false);
    const [gain, setGain] = useState(null);
    const [error, setError] = useState(null);
    useEffect(() => {
        const k = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', k);
        return () => window.removeEventListener('keydown', k);
    }, [onClose]);
    if (!loyalty)
        return null;
    const ready = !loyalty.claimedToday;
    const coins = chestCoins(loyalty.streak, loyalty.totalDays);
    const tomorrow = chestCoins(loyalty.streak + 1, loyalty.totalDays + 1);
    // Frise des 7 jours : jours de visite de la semaine en cours (le 7e jour rapporte le bonus).
    const todayIdx = weekPos(loyalty.streak);
    const done = ready ? todayIdx - 1 : todayIdx;
    // Palier en cours : celui d'aujourd'hui tant que les jetons ne sont pas pris, sinon le suivant.
    const goal = MILESTONES.find((m) => (ready ? m.days >= loyalty.totalDays : m.days > loyalty.totalDays)) ?? MILESTONES[MILESTONES.length - 1];
    const pct = Math.min(100, (loyalty.totalDays / goal.days) * 100);
    async function claim() {
        setBusy(true);
        setError(null);
        try {
            const d = await claimDaily();
            if (d && d.coins > 0) {
                play('coins');
                setGain(d.coins);
            }
        }
        catch (e) {
            play('nope');
            setError(e.message);
        }
        finally {
            setBusy(false);
        }
    }
    return (_jsx("div", { className: "loy-overlay", role: "dialog", "aria-modal": "true", "aria-labelledby": "loy-title", onClick: onClose, children: _jsxs("div", { className: "loy", onClick: (e) => e.stopPropagation(), children: [_jsx("button", { className: "loy-x", "aria-label": "Fermer", onClick: onClose, children: "\u00D7" }), _jsxs("div", { className: `loy-chest${gain ? ' burst' : ''}`, children: [_jsx(ChestIcon, { open: !ready, size: 104 }), gain !== null && (_jsx(_Fragment, { children: Array.from({ length: 8 }, (_, i) => _jsx("span", { className: "loy-coin", style: { ['--a']: `${i * 45}deg` }, children: _jsx(Coin, { size: 18 }) }, i)) }))] }), _jsx("h2", { id: "loy-title", children: ready ? 'Coffre du jour' : gain ? _jsxs("span", { className: "loy-won", children: [_jsx(Coin, { size: 26 }), " +", gain, " jetons"] }) : 'À demain !' }), _jsxs("p", { className: "loy-sub", children: [_jsxs("b", { children: [loyalty.streak, " jour", loyalty.streak > 1 ? 's' : ''] }), " de suite"] }), _jsx("ol", { className: "loy-week", "aria-label": "Ta semaine", children: Array.from({ length: 7 }, (_, i) => {
                        const n = i + 1;
                        const st = n <= done ? 'done' : n === todayIdx && ready ? 'today' : 'next';
                        return (_jsxs("li", { className: `${st}${n === 7 ? ' big' : ''}`, children: [_jsx("span", { className: "loy-day", children: st === 'done' ? '✓' : n }), n === 7 && _jsx("small", { children: "+60" })] }, n));
                    }) }), ready ? (_jsxs("button", { className: "btn loy-claim", onClick: claim, disabled: busy, children: [_jsx(Coin, { size: 20 }), " R\u00E9cup\u00E9rer ", coins, " jetons"] })) : (_jsxs("p", { className: "loy-next", children: ["Reviens demain pour ", _jsxs("b", { children: ["+", tomorrow, " jetons"] })] })), error && _jsx("p", { className: "notice error", children: error }), _jsxs("div", { className: "loy-goal", children: [_jsxs("div", { className: "loy-goal-top", children: [_jsxs("span", { children: ["Bonus des ", goal.days, " jours : ", _jsxs("b", { children: ["+", goal.coins] })] }), _jsxs("span", { className: "loy-num", children: [Math.min(loyalty.totalDays, goal.days), "/", goal.days] })] }), _jsx("div", { className: "loy-bar", children: _jsx("i", { style: { width: `${pct}%` } }) })] })] }) }));
}
/** Haut-parleur : son activé ou coupé (retenu sur cet appareil). */
export function SoundToggle() {
    const [on, setOn] = useState(soundOn);
    return (_jsx("button", { className: `sound-btn${on ? '' : ' off'}`, onClick: () => {
            setSoundOn(!on);
            setOn(!on);
            if (!on)
                play('tab');
        }, title: on ? 'Couper le son' : 'Activer le son', "aria-label": on ? 'Couper le son' : 'Activer le son', "aria-pressed": on, children: _jsxs("svg", { viewBox: "0 0 24 24", width: "18", height: "18", "aria-hidden": true, children: [_jsx("path", { d: "M4 9h4l5-4v14l-5-4H4z", fill: "currentColor" }), on ? _jsx("path", { d: "M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round" })
                    : _jsx("path", { d: "M16.5 9.5l5 5M21.5 9.5l-5 5", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round" })] }) }));
}
