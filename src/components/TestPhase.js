import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../lib/api';
const KINDS = [['bug', 'Un bug'], ['idee', 'Une idée'], ['autre', 'Autre chose']];
const SEEN = 'mk-test-welcome';
/** Message d'accueil des testeurs, montré une seule fois par appareil. */
export function TesterWelcome() {
    const [open, setOpen] = useState(() => {
        try {
            return !localStorage.getItem(SEEN);
        }
        catch {
            return true;
        }
    });
    if (!open)
        return null;
    const ok = () => {
        try {
            localStorage.setItem(SEEN, '1');
        }
        catch { /* rien */ }
        setOpen(false);
    };
    return (_jsx("div", { className: "tp-overlay", role: "dialog", "aria-modal": "true", "aria-labelledby": "tp-w-title", children: _jsxs("div", { className: "tp-card tp-welcome", children: [_jsx("p", { className: "tp-tag", children: "Phase de test" }), _jsx("h2", { id: "tp-w-title", children: "Merci de tester MK Records !" }), _jsxs("ul", { children: [_jsxs("li", { children: [_jsx("b", { children: "Joue normalement :" }), " poste tes temps, gagne des jetons, ach\u00E8te des banni\u00E8res et des titres."] }), _jsxs("li", { children: [_jsx("b", { children: "Tout sera remis \u00E0 z\u00E9ro" }), " le jour de l\u2019ouverture officielle. Ton compte, lui, est gard\u00E9."] }), _jsxs("li", { children: [_jsx("b", { children: "Ton profil :" }), " touche ton pseudo en haut de l\u2019\u00E9cran pour \u00E9quiper ta banni\u00E8re, ton titre et tes exploits."] }), _jsxs("li", { children: [_jsx("b", { children: "Un bug, une id\u00E9e ?" }), " Touche le petit bouton ", _jsx("span", { className: "tp-mini", children: "?" }), " en bas \u00E0 droite de l\u2019\u00E9cran, sur n\u2019importe quelle page."] })] }), _jsx("button", { className: "btn btn-primary btn-lg", onClick: ok, children: "C\u2019est parti" })] }) }));
}
/** Petit bouton flottant pour signaler un souci ou proposer une idée. La page est jointe toute seule. */
export function FeedbackButton() {
    const loc = useLocation();
    const [open, setOpen] = useState(false);
    // Sur téléphone, le rond « ? » passait par-dessus les temps : il se cache quand on descend et revient quand on remonte
    // ou en bas de page (Nicolas, 2026-12-04).
    const [hide, setHide] = useState(false);
    useEffect(() => {
        let last = window.scrollY;
        const onScroll = () => {
            const y = window.scrollY;
            const atEnd = y + window.innerHeight >= document.documentElement.scrollHeight - 40;
            if (Math.abs(y - last) < 6)
                return;
            setHide(y > last && y > 80 && !atEnd);
            last = y;
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);
    const [kind, setKind] = useState('bug');
    const [text, setText] = useState('');
    const [state, setState] = useState('idle');
    useEffect(() => {
        if (!open)
            return;
        const k = (e) => { if (e.key === 'Escape')
            setOpen(false); };
        window.addEventListener('keydown', k);
        return () => window.removeEventListener('keydown', k);
    }, [open]);
    async function send(e) {
        e.preventDefault();
        if (text.trim().length < 3)
            return;
        setState('busy');
        try {
            await api.sendFeedback(kind, text.trim(), loc.pathname);
            setState('sent');
            setText('');
        }
        catch {
            setState('error');
        }
    }
    const close = () => { setOpen(false); setState('idle'); };
    return (_jsxs(_Fragment, { children: [_jsx("button", { className: `tp-fab${hide ? ' tp-hide' : ''}`, onClick: () => setOpen(true), "aria-haspopup": "dialog", "aria-label": "Un souci ?", title: "Un souci, une id\u00E9e ?", children: "?" }), open && (_jsx("div", { className: "tp-overlay", role: "dialog", "aria-modal": "true", "aria-labelledby": "tp-f-title", onClick: close, children: _jsxs("form", { className: "tp-card", onClick: (e) => e.stopPropagation(), onSubmit: send, children: [_jsx("button", { type: "button", className: "tp-x", onClick: close, "aria-label": "Fermer", children: "\u2715" }), state === 'sent' ? (_jsxs("div", { className: "tp-thanks", children: [_jsx("h2", { id: "tp-f-title", children: "Merci, c\u2019est envoy\u00E9 !" }), _jsx("p", { children: "Nyko le lira tr\u00E8s vite." }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: close, children: "Fermer" })] })) : (_jsxs(_Fragment, { children: [_jsx("h2", { id: "tp-f-title", children: "Un souci, une id\u00E9e ?" }), _jsx("div", { className: "tp-kinds", role: "radiogroup", "aria-label": "Type de retour", children: KINDS.map(([k, label]) => (_jsx("button", { type: "button", role: "radio", "aria-checked": kind === k, className: kind === k ? 'on' : '', onClick: () => setKind(k), children: label }, k))) }), _jsx("textarea", { value: text, onChange: (e) => setText(e.target.value), maxLength: 1000, rows: 5, autoFocus: true, placeholder: kind === 'bug' ? 'Qu’est-ce qui ne marche pas ? Ce que tu faisais aide beaucoup.' : kind === 'idee' ? 'Ton idée pour améliorer le site…' : 'Dis-nous tout…' }), _jsx("p", { className: "tp-hint", children: "La page o\u00F9 tu es est jointe toute seule." }), state === 'error' && _jsx("p", { className: "notice error", children: "L\u2019envoi n\u2019a pas march\u00E9. R\u00E9essaie dans un instant." }), _jsx("button", { className: "btn btn-primary", disabled: state === 'busy' || text.trim().length < 3, children: state === 'busy' ? 'Envoi…' : 'Envoyer' })] }))] }) }))] }));
}
