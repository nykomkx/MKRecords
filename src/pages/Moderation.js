import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Loading, PlayerLink, useData, useSession } from '../components/common';
import { api } from '../lib/api';
import { COURSE_BY_ID } from '../lib/courses';
import { refreshNotifs } from '../components/Notifs';
import { formatDate, formatTime } from '../lib/rules';
export default function Moderation() {
    const { session, loading } = useSession();
    const isAdmin = !!session?.profile?.isAdmin;
    const staff = isAdmin || !!session?.profile?.isModerator;
    const { data, error, reload } = useData(() => (staff ? api.listPending() : Promise.resolve([])), [staff]);
    const [notes, setNotes] = useState({});
    const [busy, setBusy] = useState(null);
    const [msg, setMsg] = useState(null);
    const videos = useData(() => (staff ? api.listVideos() : Promise.resolve([])), [staff]);
    const fb = useData(() => (session?.profile?.isAdmin ? api.listFeedback() : Promise.resolve([])), [session?.profile?.isAdmin]);
    const [fbDone, setFbDone] = useState([]);
    const players = useData(() => (staff ? api.getGlobalRanking(2000) : Promise.resolve([])), [staff]);
    const [q, setQ] = useState('');
    const [confirmId, setConfirmId] = useState(null);
    const [confirmBan, setConfirmBan] = useState(null);
    const bans = useData(() => (staff ? api.listBans() : Promise.resolve([])), [staff]);
    const mods = useData(() => (staff ? api.listModerators() : Promise.resolve([])), [staff]);
    const [reason, setReason] = useState('');
    const [renamed, setRenamed] = useState({});
    if (loading)
        return _jsx(Loading, {});
    if (!staff)
        return _jsx(Navigate, { to: "/", replace: true });
    async function review(id, ok) {
        setBusy(id);
        setMsg(null);
        try {
            await api.reviewTime(id, ok, notes[id]?.trim() || null);
            reload();
            refreshNotifs();
        }
        catch (e) {
            setMsg(e.message);
        }
        finally {
            setBusy(null);
        }
    }
    async function act(fn) {
        setMsg(null);
        try {
            await fn();
            setConfirmBan(null);
            setConfirmId(null);
            setReason('');
            refreshNotifs();
            players.reload();
            bans.reload();
            mods.reload();
        }
        catch (e) {
            setMsg(e.message);
        }
    }
    async function reviewVideo(id, ok) {
        setBusy(id);
        setMsg(null);
        try {
            await api.reviewVideo(id, ok);
            videos.reload();
            refreshNotifs();
        }
        catch (e) {
            setMsg(e.message);
        }
        finally {
            setBusy(null);
        }
    }
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "page-head", children: [_jsx("h1", { children: "Mod\u00E9ration" }), _jsx("p", { className: "lead", children: "Temps du top 10 qui attendent une v\u00E9rification de la photo, du plus rapide au plus lent sur chaque circuit." })] }), msg && _jsx("p", { className: "notice error", children: msg }), !data ? (_jsx(Loading, { error: error })) : data.length === 0 ? (_jsx("p", { className: "empty", children: "Rien \u00E0 v\u00E9rifier. \uD83C\uDF89" })) : (_jsx("div", { className: "pending-list", children: data.map((t) => (_jsxs("article", { className: "card pending", children: [t.proofUrl ? (_jsx("a", { href: t.proofUrl, target: "_blank", rel: "noreferrer", className: "pending-photo", children: _jsx("img", { src: t.proofUrl, alt: "Photo de preuve" }) })) : (_jsx("div", { className: "pending-photo empty", children: "Pas de photo" })), _jsxs("div", { className: "pending-info", children: [_jsx("p", { className: "eyebrow", children: COURSE_BY_ID[t.courseId]?.name }), _jsx("p", { className: "mono big", children: formatTime(t.timeMs) }), _jsx(PlayerLink, { id: t.playerId, pseudo: t.pseudo, country: t.country }), _jsxs("p", { className: "muted small", children: ["Envoy\u00E9 le ", formatDate(t.createdAt)] }), t.videoUrl && _jsx("a", { href: t.videoUrl, target: "_blank", rel: "noreferrer", children: "\uD83C\uDFA5 Voir la vid\u00E9o" }), _jsx("input", { placeholder: "Note pour le joueur (facultatif)", value: notes[t.id] ?? '', onChange: (e) => setNotes({ ...notes, [t.id]: e.target.value }) }), _jsxs("div", { className: "row", children: [_jsx("button", { className: "btn btn-primary", disabled: busy === t.id, onClick: () => review(t.id, true), children: "Valider" }), _jsx("button", { className: "btn btn-danger", disabled: busy === t.id, onClick: () => review(t.id, false), children: "Refuser" })] })] })] }, t.id))) })), isAdmin && _jsxs(_Fragment, { children: [_jsx("h2", { className: "shop-title", children: "Retours des testeurs" }), _jsx("p", { className: "lead", children: "Envoy\u00E9s avec le bouton \u00AB Un souci ? \u00BB. \u00AB C\u2019est lu \u00BB les retire de la liste." }), !fb.data ? (_jsx(Loading, { error: fb.error })) : fb.data.filter((f) => !fbDone.includes(f.id)).length === 0 ? (_jsx("p", { className: "empty", children: "Aucun retour pour l\u2019instant." })) : (_jsx("div", { className: "fb-list", children: fb.data.filter((f) => !fbDone.includes(f.id)).map((f) => (_jsxs("article", { className: "card fb-row", children: [_jsxs("div", { children: [_jsxs("p", { children: [_jsx("span", { className: `fb-kind ${f.kind}`, children: f.kind === 'bug' ? 'Bug' : f.kind === 'idee' ? 'Idée' : 'Autre' }), f.message] }), _jsxs("p", { className: "fb-meta", children: [f.pseudo ?? 'Visiteur', " \u00B7 page ", f.page, " \u00B7 ", formatDate(f.createdAt)] })] }), _jsx("button", { className: "btn btn-ghost", onClick: () => { setFbDone((d) => [...d, f.id]); void api.closeFeedback(f.id).then(refreshNotifs); }, children: "C\u2019est lu" })] }, f.id))) }))] }), _jsx("h2", { className: "shop-title", children: "Vid\u00E9os \u00E0 v\u00E9rifier" }), _jsx("p", { className: "lead", children: "Le lien n'est montr\u00E9 aux autres joueurs qu'une fois valid\u00E9. Valider donne 10 jetons au joueur ; refuser retire le lien." }), !videos.data ? (_jsx(Loading, { error: videos.error })) : videos.data.length === 0 ? (_jsx("p", { className: "empty", children: "Aucune vid\u00E9o \u00E0 v\u00E9rifier." })) : (_jsx("div", { className: "video-list", children: videos.data.map((v) => (_jsxs("article", { className: "card video-row", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: COURSE_BY_ID[v.courseId]?.name }), _jsx("p", { className: "mono strong", children: formatTime(v.timeMs) }), _jsx(PlayerLink, { id: v.playerId, pseudo: v.pseudo, country: v.country })] }), _jsxs("a", { href: v.videoUrl, target: "_blank", rel: "noreferrer", className: "video-link", children: ["\uD83C\uDFA5 ", v.videoUrl] }), _jsxs("div", { className: "row", children: [_jsx("button", { className: "btn btn-primary", disabled: busy === v.id, onClick: () => reviewVideo(v.id, true), children: "Valider (+10)" }), _jsx("button", { className: "btn btn-danger", disabled: busy === v.id, onClick: () => reviewVideo(v.id, false), children: "Refuser" })] })] }, v.id))) })), _jsx("h2", { className: "shop-title", children: "Joueurs" }), _jsxs("p", { className: "lead", children: [_jsx("b", { children: "Renommer" }), " : pour un pseudo inappropri\u00E9 qui a pass\u00E9 le filtre. Il devient \u00AB Pilote-\u2026 \u00BB tout de suite et le joueur doit en choisir un nouveau (ses temps et ses jetons ne bougent pas).", _jsx("br", {}), _jsx("b", { children: "Bannir" }), " : pour un tricheur (bug, glitch, faux temps, double compte). Le joueur dispara\u00EEt des classements tout de suite et ne peut plus rien envoyer ni acheter. ", isAdmin
                        ? 'Quand un modérateur bannit quelqu’un, c’est toi qui décides ensuite : garder ou annuler.'
                        : 'Nyko confirme ensuite ou annule ton bannissement.', " Rien n'est effac\u00E9."] }), _jsx("input", { className: "mod-search", placeholder: "Chercher un pseudo\u2026", value: q, onChange: (e) => { setQ(e.target.value); setConfirmId(null); setConfirmBan(null); } }), Object.keys(renamed).length > 0 && _jsxs("p", { className: "notice", children: ["Renomm\u00E9 : ", Object.values(renamed).join(', '), "."] }), q.trim().length >= 2 && players.data && (() => {
                const found = players.data.filter((pl) => pl.pseudo.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 10);
                const isMod = (id) => !!mods.data?.some((m) => m.id === id);
                if (found.length === 0)
                    return _jsx("p", { className: "empty", children: "Aucun joueur trouv\u00E9." });
                return (_jsx("div", { className: "fb-list", children: found.map((pl) => (_jsxs("article", { className: "card fb-row mod-row", children: [_jsxs("div", { children: [_jsx(PlayerLink, { id: pl.id, pseudo: pl.pseudo, country: pl.country }), isMod(pl.id) && _jsx("span", { className: "mod-tag", children: "Mod\u00E9rateur" })] }), confirmId === pl.id ? (_jsxs("div", { className: "row", children: [_jsx("button", { className: "btn btn-danger", onClick: () => act(async () => { await api.forceRename(pl.id); setRenamed((r) => ({ ...r, [pl.id]: pl.pseudo })); }), children: "Oui, renommer" }), _jsx("button", { className: "btn btn-ghost", onClick: () => setConfirmId(null), children: "Annuler" })] })) : confirmBan === pl.id ? (_jsxs("div", { className: "ban-form", children: [_jsx("input", { placeholder: "Pourquoi ? (ex. glitch sur Plage Koopa, voir sa vid\u00E9o)", value: reason, maxLength: 300, onChange: (e) => setReason(e.target.value), autoFocus: true }), _jsxs("div", { className: "row", children: [_jsxs("button", { className: "btn btn-danger", disabled: !reason.trim(), onClick: () => act(() => api.banPlayer(pl.id, reason)), children: ["Bannir ", pl.pseudo] }), _jsx("button", { className: "btn btn-ghost", onClick: () => setConfirmBan(null), children: "Annuler" })] })] })) : (_jsxs("div", { className: "row", children: [_jsx("button", { className: "btn btn-ghost", onClick: () => { setConfirmBan(null); setConfirmId(pl.id); }, children: "Renommer" }), (isAdmin || !isMod(pl.id)) && _jsx("button", { className: "btn btn-ghost btn-ban", onClick: () => { setConfirmId(null); setReason(''); setConfirmBan(pl.id); }, children: "Bannir" }), isAdmin && (isMod(pl.id)
                                        ? _jsx("button", { className: "btn btn-ghost", onClick: () => act(() => api.setModerator(pl.id, false)), children: "Retirer mod\u00E9rateur" })
                                        : _jsx("button", { className: "btn btn-ghost", onClick: () => act(() => api.setModerator(pl.id, true)), children: "Nommer mod\u00E9rateur" }))] }))] }, pl.id))) }));
            })(), _jsx("h3", { className: "mod-sub", children: "Bannissements" }), !bans.data ? (_jsx(Loading, { error: bans.error })) : bans.data.length === 0 ? (_jsx("p", { className: "empty", children: "Personne n\u2019est banni." })) : (_jsx("div", { className: "fb-list", children: bans.data.map((b) => (_jsxs("article", { className: `card fb-row mod-row${b.confirmed ? '' : ' ban-pending'}`, children: [_jsxs("div", { children: [_jsx(PlayerLink, { id: b.id, pseudo: b.pseudo, country: "FR" }), _jsx("span", { className: `mod-tag ${b.confirmed ? 'done' : 'wait'}`, children: b.confirmed ? 'Définitif' : isAdmin ? 'À confirmer' : 'En attente de Nyko' }), b.reason && _jsxs("p", { className: "fb-meta", children: ["\u00AB ", b.reason, " \u00BB"] }), _jsxs("p", { className: "fb-meta", children: ["Banni par ", b.byPseudo ?? '?', b.bannedAt ? ` · ${formatDate(b.bannedAt)}` : ''] })] }), isAdmin && (b.confirmed ? (_jsx("button", { className: "btn btn-ghost", onClick: () => act(() => api.decideBan(b.id, false)), children: "D\u00E9bannir" })) : (_jsxs("div", { className: "row", children: [_jsx("button", { className: "btn btn-danger", onClick: () => act(() => api.decideBan(b.id, true)), children: "Confirmer" }), _jsx("button", { className: "btn btn-ghost", onClick: () => act(() => api.decideBan(b.id, false)), children: "Annuler le bannissement" })] })))] }, b.id))) })), isAdmin && (_jsxs(_Fragment, { children: [_jsx("h3", { className: "mod-sub", children: "Mod\u00E9rateurs" }), !mods.data ? (_jsx(Loading, { error: mods.error })) : mods.data.length === 0 ? (_jsx("p", { className: "empty", children: "Aucun mod\u00E9rateur. Cherche un joueur ci-dessus et touche \u00AB Nommer mod\u00E9rateur \u00BB." })) : (_jsx("div", { className: "fb-list", children: mods.data.map((m) => (_jsxs("article", { className: "card fb-row mod-row", children: [_jsx(PlayerLink, { id: m.id, pseudo: m.pseudo, country: "FR" }), _jsx("button", { className: "btn btn-ghost", onClick: () => act(() => api.setModerator(m.id, false)), children: "Retirer" })] }, m.id))) })), _jsx("p", { className: "muted small", children: "Les mod\u00E9rateurs voient cette page (sauf les retours des testeurs) : ils valident photos et vid\u00E9os, renomment et bannissent. Leurs bannissements attendent ta d\u00E9cision." })] }))] }));
}
