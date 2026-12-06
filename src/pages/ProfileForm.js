import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Loading, useSession } from '../components/common';
import { DISCORD_URL } from '../components/Layout';
import { api } from '../lib/api';
import { pseudoIsClean } from '../lib/pseudoFilter';
import { PSEUDO_MAX, formatFriendCodeInput, nextPseudoChange, normalizeFriendCode } from '../lib/rules';
export default function ProfileForm() {
    const { session, loading, refresh } = useSession();
    const nav = useNavigate();
    const isWelcome = useLocation().pathname === '/bienvenue';
    const p = session?.profile;
    const [pseudo, setPseudo] = useState(p?.pseudo ?? '');
    const country = p?.country ?? 'FR'; // drapeaux retirés (Nicolas, 2026-12-04) : champ gardé en base, plus demandé
    const [friendCode, setFriendCode] = useState(p?.friendCode ?? '');
    const [youtube, setYoutube] = useState(p?.youtubeUrl ?? '');
    const [twitch, setTwitch] = useState(p?.twitchUrl ?? '');
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const mustChange = !!p?.pseudoMustChange;
    const pseudoLocked = p && !mustChange ? nextPseudoChange(p.pseudoChangedAt) : null;
    if (loading)
        return _jsx(Loading, {});
    if (!session)
        return _jsx(Navigate, { to: "/connexion", replace: true });
    if (isWelcome && p)
        return _jsx(Navigate, { to: `/joueur/${p.id}`, replace: true });
    async function onSubmit(e) {
        e.preventDefault();
        setError(null);
        const name = pseudo.trim();
        if (name.length < 2 || name.length > PSEUDO_MAX)
            return setError(`Le pseudo doit faire entre 2 et ${PSEUDO_MAX} caractères.`);
        if (!/^[\p{L}\p{N}_ .-]+$/u.test(name))
            return setError('Le pseudo peut contenir des lettres, chiffres, espaces, points, tirets et _.');
        if (!pseudoIsClean(name))
            return setError('Ce pseudo n’est pas accepté. Choisis-en un autre.');
        if (mustChange && name.toLowerCase() === p.pseudo.toLowerCase())
            return setError('Choisis un nouveau pseudo.');
        const fc = p ? p.friendCode : normalizeFriendCode(friendCode);
        if (!fc)
            return setError('Le code ami doit contenir 12 chiffres (SW-1234-5678-9012).');
        const check = (v, re, label) => {
            const t = v.trim();
            if (t && !re.test(t))
                throw new Error(`Le lien ${label} n'a pas l'air correct.`);
            return t || null;
        };
        setBusy(true);
        try {
            await api.saveProfile({
                pseudo: name,
                country,
                friendCode: fc,
                youtubeUrl: check(youtube, /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//, 'YouTube'),
                twitchUrl: check(twitch, /^https:\/\/(www\.)?twitch\.tv\//, 'Twitch'),
                mkcUrl: null,
            });
            await refresh();
            nav(isWelcome ? '/poster' : `/joueur/${session.userId}`);
        }
        catch (err) {
            setError(err.message);
        }
        finally {
            setBusy(false);
        }
    }
    return (_jsxs("div", { className: "narrow", children: [_jsxs("div", { className: "page-head center", children: [_jsx("h1", { children: isWelcome ? 'Bienvenue sur MK Records !' : 'Paramètres' }), isWelcome && _jsx("p", { className: "lead", children: "Encore trois infos et tu peux poster tes temps." })] }), _jsxs("form", { className: "card form", onSubmit: onSubmit, children: [_jsxs("label", { className: "field", children: [_jsx("span", { children: "Pseudo" }), _jsx("input", { value: pseudo, onChange: (e) => setPseudo(e.target.value), maxLength: PSEUDO_MAX, placeholder: "Ton pseudo de pilote", required: true, disabled: !!pseudoLocked }), _jsx("small", { children: mustChange
                                    ? _jsx("b", { className: "pseudo-must", children: "Ton ancien pseudo a \u00E9t\u00E9 jug\u00E9 inappropri\u00E9 par la mod\u00E9ration. Choisis-en un nouveau (ce changement ne compte pas dans la limite des 3 mois)." })
                                    : pseudoLocked
                                        ? _jsxs(_Fragment, { children: ["Tu as chang\u00E9 de pseudo r\u00E9cemment. Prochain changement possible le ", pseudoLocked.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }), "."] })
                                        : p
                                            ? 'Tu peux changer de pseudo une fois tous les 3 mois.'
                                            : 'Choisis-le bien : tu pourras le changer ensuite une fois tous les 3 mois.' })] }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "Code ami Switch" }), _jsx("input", { className: "mono", value: p ? p.friendCode : friendCode, onChange: (e) => setFriendCode(formatFriendCodeInput(e.target.value)), inputMode: "numeric", autoComplete: "off", maxLength: 17, placeholder: "SW-1234-5678-9012", disabled: !!p, required: true }), _jsx("small", { children: p
                                    ? _jsxs(_Fragment, { children: ["Le code ami ne peut pas \u00EAtre chang\u00E9 ici. En cas d\u2019erreur, \u00E9cris \u00E0 Nyko sur ", _jsx("a", { href: DISCORD_URL, target: "_blank", rel: "noreferrer", children: "Discord" }), "."] })
                                    : 'Il reste privé. Un même code ne peut servir qu’à un seul compte. Tu le trouves dans le menu de la Switch, en touchant ton icône de profil.' })] }), _jsxs("details", { className: "optional", open: !isWelcome, children: [_jsx("summary", { children: "Liens facultatifs (YouTube, Twitch)" }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "Ma cha\u00EEne YouTube" }), _jsx("input", { type: "url", value: youtube, onChange: (e) => setYoutube(e.target.value), placeholder: "https://www.youtube.com/@\u2026" })] }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "Ma cha\u00EEne Twitch" }), _jsx("input", { type: "url", value: twitch, onChange: (e) => setTwitch(e.target.value), placeholder: "https://www.twitch.tv/\u2026" })] })] }), error && _jsx("p", { className: "notice error", children: error }), _jsx("button", { className: "btn btn-primary btn-lg", disabled: busy, children: busy ? 'Enregistrement…' : isWelcome ? 'C’est parti !' : 'Enregistrer' })] })] }));
}
