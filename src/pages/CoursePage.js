import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Link, Navigate, useParams } from 'react-router-dom';
import { Loading, PlayerLink, RankCell, useData, useSession, useWallet } from '../components/common';
import { api } from '../lib/api';
import { COURSE_BY_ID, RECORD_TITLES } from '../lib/courses';
import { formatShortDate, formatTime } from '../lib/rules';
import { MEDALS, medalFor, medalLimit } from '../lib/medals';
import { Fragment, useEffect, useState } from 'react';
import { Champi } from '../components/Secrets';
export default function CoursePage() {
    const { id = '' } = useParams();
    const course = COURSE_BY_ID[id];
    const { session } = useSession();
    const { data, error } = useData(() => api.getCourseLeaderboard(id), [id]);
    const { wallet } = useWallet();
    if (!course)
        return _jsx(Navigate, { to: "/circuits", replace: true });
    const leader = data?.[0];
    const titleOwned = !!wallet?.titles?.includes(id);
    const titlePlayed = !!wallet?.played?.includes(id);
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "course-head", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: course.cup }), _jsxs("h1", { children: [course.name, " ", _jsx(Champi, { spot: "circuit" })] }), _jsxs("p", { className: "record-title", title: "Titre gagn\u00E9 pour toujours d\u00E8s que tu postes un temps sur ce circuit", children: [_jsx("span", { className: "cup-emoji", "aria-hidden": true, children: "\uD83C\uDFF7\uFE0F " }), "Titre du circuit : ", _jsx("b", { children: RECORD_TITLES[id] }), ' ', titleOwned ? '(dans tes titres)' : titlePlayed ? '(débloqué : achète-le quand il passe en boutique)' : '(poste un temps ici pour pouvoir l’acheter en boutique)'] }), leader && (_jsxs("p", { className: "lead", children: ["Record : ", _jsx("span", { className: "mono strong", children: formatTime(leader.timeMs) }), " par ", _jsx(Link, { to: `/joueur/${leader.playerId}`, className: "strong", children: leader.pseudo })] }))] }), _jsx(Link, { to: `/poster?circuit=${id}`, className: "btn btn-primary", children: "Poster un temps ici" })] }), !data ? (_jsx(Loading, { error: error })) : data.length === 0 ? (_jsx("p", { className: "empty", children: "Aucun temps sur ce circuit. Le record est \u00E0 prendre !" })) : (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { className: "num", children: "#" }), _jsx("th", { children: "Joueur" }), _jsx("th", { className: "num", children: "Temps" }), _jsx("th", { className: "num hide-sm", children: "\u00C9cart" }), _jsx("th", { className: "num", children: "M\u00E9daille" }), _jsx("th", { className: "proof-h", children: _jsx("span", { className: "hide-sm", children: "Preuves" }) }), _jsx("th", { className: "hide-sm", children: "Date" })] }) }), _jsxs("tbody", { children: [data.map((e, i) => (_jsxs(Fragment, { children: [sepsBetween(id, i === 0 ? 0 : tierOf(id, data[i - 1].timeMs), tierOf(id, e.timeMs)), _jsxs("tr", { className: e.playerId === session?.userId ? 'is-me' : '', children: [_jsx("td", { className: "num", children: _jsx(RankCell, { rank: e.rank }) }), _jsx("td", { children: _jsx(PlayerLink, { id: e.playerId, pseudo: e.pseudo, country: e.country }) }), _jsx("td", { className: "num mono strong", children: formatTime(e.timeMs) }), _jsx("td", { className: "num mono muted hide-sm", children: leader && e.rank > 1 ? `+${((e.timeMs - leader.timeMs) / 1000).toFixed(3)}` : '' }), _jsx("td", { className: "num", children: _jsxs("span", { className: "medal-chip", children: [_jsx("span", { className: "medal-dot", style: { background: medalFor(e.courseId, e.timeMs).color } }), " ", medalFor(e.courseId, e.timeMs).name] }) }), _jsx("td", { className: "proofs", children: _jsx(ProofPills, { photo: e.proofUrl, video: e.videoUrl, time: formatTime(e.timeMs), pseudo: e.pseudo, onVideo: () => void api.trackEvent('video_watch', String(e.timeId)) }) }), _jsx("td", { className: "hide-sm muted date-cell", children: formatShortDate(e.createdAt) })] })] }, e.timeId))), data.length > 0 && sepsBetween(id, tierOf(id, data[data.length - 1].timeMs), MEDALS.length - 1)] })] }) }))] }));
}
function tierOf(courseId, ms) {
    return MEDALS.indexOf(medalFor(courseId, ms));
}
/* Lignes des médailles de from à to - 1 (Cuivre n'a pas de ligne : c'est tout temps validé). */
function sepsBetween(courseId, from, to) {
    return MEDALS.slice(from, to).filter((m) => m.pct !== Infinity).map((m) => _jsx(MedalSep, { courseId: courseId, m: m }, m.id));
}
function MedalSep({ courseId, m }) {
    const lim = medalLimit(courseId, m);
    return (_jsx("tr", { className: `msep m-${m.id}`, style: { ['--mc']: m.color }, children: _jsx("td", { colSpan: 7, children: _jsx("span", { className: "msep-in", children: _jsxs("span", { className: "msep-label", children: [_jsx("span", { className: "medal-dot", style: { background: m.color } }), _jsx("b", { children: m.name }), _jsx("span", { className: "msep-t", children: lim ? _jsxs(_Fragment, { children: ["\u00E0 partir de ", _jsx("span", { className: "mono", children: formatTime(lim) })] }) : 'pour tout temps validé' })] }) }) }) }));
}
/* Pastille de preuve (Nicolas, 2026-12-04) : une seule par ligne, la vidéo remplace la photo. Grises, discrètes. */
function ProofPills({ photo, video, time, pseudo, onVideo }) {
    const [open, setOpen] = useState(false);
    useEffect(() => {
        if (!open)
            return;
        const k = (ev) => { if (ev.key === 'Escape')
            setOpen(false); };
        window.addEventListener('keydown', k);
        return () => window.removeEventListener('keydown', k);
    }, [open]);
    if (!photo && !video)
        return null;
    return (_jsxs("span", { className: "pp-row", children: [photo && !video && (_jsxs("span", { className: "pp-wrap", children: [_jsx("button", { type: "button", className: "pp pp-photo", onClick: () => setOpen(true), "aria-label": `Photo du temps de ${pseudo}`, children: _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": true, children: [_jsx("path", { d: "M4 7h3l2-2.5h6L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z" }), _jsx("circle", { cx: "12", cy: "13", r: "3.6" })] }) }), _jsxs("span", { className: "pp-pop", "aria-hidden": true, children: [_jsx("img", { src: photo, alt: "", loading: "lazy" }), _jsx("small", { children: "Clique pour agrandir" })] })] })), video && (_jsxs("span", { className: "pp-wrap", children: [_jsx("a", { className: "pp pp-video", href: video, target: "_blank", rel: "noreferrer", onClick: onVideo, "aria-label": `Vidéo du temps de ${pseudo} sur YouTube`, children: _jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": true, children: _jsx("path", { d: "M8 5.5v13l10.5-6.5z" }) }) }), _jsx("span", { className: "pp-tip", "aria-hidden": true, children: "Voir la vid\u00E9o sur YouTube \u2197" })] })), open && photo && (_jsx("span", { className: "pp-lightbox", role: "dialog", "aria-label": "Photo de preuve", onClick: () => setOpen(false), children: _jsxs("span", { className: "pp-lb-in", onClick: (ev) => ev.stopPropagation(), children: [_jsx("img", { src: photo, alt: `Photo du temps ${time} de ${pseudo}` }), _jsxs("span", { className: "pp-lb-cap", children: [_jsx("b", { children: pseudo }), " \u00B7 ", _jsx("span", { className: "mono", children: time })] }), _jsx("button", { type: "button", className: "pp-lb-x", onClick: () => setOpen(false), "aria-label": "Fermer", children: "\u2715" })] }) }))] }));
}
