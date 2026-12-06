import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useSession } from '../components/common';
import { api } from '../lib/api';
export default function Login() {
    const { session } = useSession();
    const [email, setEmail] = useState('');
    const [sent, setSent] = useState(false);
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    if (session)
        return _jsx(Navigate, { to: session.profile ? '/' : '/bienvenue', replace: true });
    async function discord() {
        setError(null);
        try {
            await api.signInWithDiscord();
        }
        catch (e) {
            setError(e.message);
        }
    }
    async function byEmail(e) {
        e.preventDefault();
        setError(null);
        setBusy(true);
        try {
            await api.signInWithEmail(email.trim());
            setSent(true);
        }
        catch (err) {
            setError(err.message);
        }
        finally {
            setBusy(false);
        }
    }
    return (_jsxs("div", { className: "narrow", children: [_jsxs("div", { className: "page-head center", children: [_jsx("h1", { children: "Connexion" }), _jsx("p", { className: "lead", children: "Pas de mot de passe \u00E0 retenir. Un seul compte par joueur." })] }), _jsxs("div", { className: "card form", children: [_jsxs("button", { className: "btn btn-discord btn-lg", onClick: discord, children: [_jsx("svg", { width: "22", height: "22", viewBox: "0 0 24 24", "aria-hidden": true, fill: "currentColor", children: _jsx("path", { d: "M20.3 4.4A19.6 19.6 0 0 0 15.4 3l-.6 1.3a18 18 0 0 0-5.5 0L8.7 3a19.5 19.5 0 0 0-4.9 1.5C.7 9.1-.2 13.6.3 18a19.7 19.7 0 0 0 6 3l1.3-2a12.7 12.7 0 0 1-2-1l.5-.4a14 14 0 0 0 12 0l.5.4-2 1 1.3 2a19.6 19.6 0 0 0 6-3c.5-5.1-.8-9.6-3.6-13.6ZM8.3 15.3c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Zm7.4 0c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Z" }) }), "Se connecter avec Discord"] }), _jsx("div", { className: "or", children: _jsx("span", { children: "ou par e-mail" }) }), sent ? (_jsxs("p", { className: "notice ok", children: ["C'est envoy\u00E9 ! Ouvre l'e-mail re\u00E7u \u00E0 ", _jsx("b", { children: email }), " et clique sur le lien pour te connecter."] })) : (_jsxs("form", { onSubmit: byEmail, className: "form-inline", children: [_jsx("input", { type: "email", placeholder: "ton@email.fr", value: email, onChange: (e) => setEmail(e.target.value), required: true }), _jsx("button", { className: "btn btn-ghost", disabled: busy, children: busy ? 'Envoi…' : 'Recevoir un lien' })] })), error && _jsx("p", { className: "notice error", children: error })] })] }));
}
