import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Banner } from '../components/Banner';
import { CourseThumb, Loading, RankCell, useData, useSession, useWallet } from '../components/common';
import { Champi, useSecrets } from '../components/Secrets';
import { ShowcaseBar, SuccessGrid, TitleList, TitleTip } from '../components/Trophies';
import { completion, computeUnlocks, shownShowcase, shownTitle, SUCCESSES, TITLES } from '../lib/achievements';
import { api } from '../lib/api';
import { COURSE_BY_ID } from '../lib/courses';
import { formatTotal } from '../lib/rankings';
import { useRankings } from './Ranking';
import { formatDate, formatTime } from '../lib/rules';
import { medalFor } from '../lib/medals';
import { BANNERS } from '../lib/banners';
import { BannerCollection } from './Collection';
import { play } from '../lib/sound';
const STATUS = { approved: 'Validé', pending: 'En vérification', rejected: 'Refusé' };
function MedalChip({ courseId, timeMs }) {
    const m = medalFor(courseId, timeMs);
    return _jsxs("span", { className: "medal-chip", title: m.name, children: [_jsx("span", { className: "medal-dot", style: { background: m.color } }), " ", _jsx("span", { className: "mc-long", children: m.name })] });
}
export default function Player() {
    const { id = '' } = useParams();
    const { session } = useSession();
    const { unlock } = useSecrets();
    const [params] = useSearchParams();
    const askTab = params.get('onglet') === 'bannieres' ? 'bannieres' : 'temps';
    const [tab, setTab] = useState(askTab);
    const { data: res, error } = useData(async () => ({ d: await api.getPlayer(id) }), [id, session?.profile?.score]);
    const prog = useData(() => api.getProgress(id), [id]);
    const { rankings, entries: allEntries } = useRankings();
    const progress = prog.data;
    const d = res?.d;
    const unlocks = useMemo(() => (progress && d ? computeUnlocks({ playerId: id, progress, entries: d.entries, allEntries: allEntries ?? undefined, rankings }) : null), [progress, d, id, allEntries, rankings]);
    // Jetons des succès : encaissées quand le joueur regarde son propre profil (une seule fois par succès).
    const { wallet, refreshWallet } = useWallet();
    const [gain, setGain] = useState(0);
    useEffect(() => {
        if (!unlocks || !session?.profile || session.profile.id !== id)
            return;
        let alive = true;
        api.claimSuccesses([...unlocks.successes]).then((n) => {
            if (alive && n > 0) {
                setGain(n);
                play('exploit');
                void refreshWallet();
                setTimeout(() => alive && setGain(0), 6000);
            }
        }).catch(() => { });
        return () => { alive = false; };
    }, [unlocks, session?.profile, id, refreshWallet]);
    // Petits secrets : profils regardés, profil de Nyko, profil de l'Empereur, son propre profil.
    const meId = session?.profile?.id;
    // Tant que le nouveau profil charge, on garde l'ancien à l'écran : on attend le bon.
    const pseudo = d?.player.id === id ? d.player.pseudo : undefined;
    useEffect(() => setTab(askTab), [id, askTab]);
    const isEmperor = !!pseudo && rankings?.temps[0]?.playerId === id;
    useEffect(() => {
        if (!meId || !pseudo)
            return;
        if (meId === id)
            void api.trackEvent('self_view');
        else {
            void api.trackEvent('profile', id);
            if (pseudo.toLowerCase() === 'nyko')
                unlock('chez-nyko');
        }
    }, [meId, id, pseudo]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
        if (meId && meId !== id && isEmperor)
            unlock('fan');
    }, [meId, id, isEmperor, unlock]);
    if (!res)
        return _jsx(Loading, { error: error });
    if (!d)
        return _jsx("p", { className: "empty", children: "Ce joueur n'existe pas." });
    const { player, entries, myTimes } = d;
    const pos = (k) => rankings?.[k].find((r) => r.playerId === player.id);
    const tTotal = pos('temps');
    const isMe = session?.userId === player.id;
    const nRecords = entries.filter((e) => e.rank === 1).length;
    const medalPts = entries.reduce((a, e) => a + medalFor(e.courseId, e.timeMs).value, 0);
    const sorted = [...entries].sort((a, b) => a.rank - b.rank || a.courseId.localeCompare(b.courseId));
    const title = progress && unlocks ? shownTitle(progress, unlocks) : null;
    const showcase = progress && unlocks ? shownShowcase(progress, unlocks) : [];
    const pct = progress && unlocks ? completion(progress, unlocks) : null;
    const rank = tTotal ? { n: tTotal.position, label: 'Place au classement temps total' }
        : pos('medailles') ? { n: pos('medailles').position, label: 'Place au classement des rangs' } : null;
    const wear = async (tid) => {
        await api.setTitle(tid);
        play(tid ? 'title' : 'remove');
        prog.reload();
    };
    const setCase = async (ids) => {
        const before = progress?.showcase.length ?? 0;
        await api.setShowcase(ids);
        play(ids.length > before ? 'title' : ids.length < before ? 'remove' : 'tab');
        prog.reload();
    };
    return (_jsxs(_Fragment, { children: [gain > 0 && _jsxs("div", { className: "daily-toast", role: "status", children: [_jsx("span", { className: "coin" }), " ", _jsxs("span", { children: [_jsxs("b", { children: ["+", gain, " jetons"] }), " \u00B7 exploits d\u00E9bloqu\u00E9s"] })] }), _jsxs("section", { className: "pcard", children: [_jsxs("div", { className: `hero-profile${showcase.length ? ' has-case' : ''}`, children: [_jsx(Banner, { id: isMe && wallet?.equipped ? wallet.equipped : player.bannerId, className: "hp-banner" }), _jsx("div", { className: "hp-shade" }), _jsxs("div", { className: "hp-content", children: [_jsx("div", { className: "hp-avatar", "aria-hidden": true, children: _jsx("b", { children: player.avatarUrl ? _jsx("img", { src: player.avatarUrl, alt: "", referrerPolicy: "no-referrer" }) : player.pseudo.slice(0, 1).toUpperCase() }) }), _jsxs("div", { className: "hp-who", children: [_jsxs("h1", { children: [_jsx("span", { className: "hp-name", style: { ['--len']: Math.max(player.pseudo.length, 6) }, children: player.pseudo }), rank && _jsxs("span", { className: "hp-rank", title: rank.label, children: ["#", rank.n] }), _jsx(Champi, { spot: "profil" })] }), title ? _jsx(TitleTip, { t: title, style: { ['--n']: title.name.length } })
                                                : isMe ? _jsx("button", { className: "hp-title hp-title-empty", onClick: () => setTab('titres'), children: "+ \u00C9quiper un titre" }) : null] })] }), showcase.length > 0 && (_jsx(ShowcaseBar, { items: showcase, onRemove: isMe && progress ? (id) => setCase(progress.showcase.filter((x) => x !== id)) : undefined }))] }), _jsxs("div", { className: "pstats", children: [_jsxs("div", { className: pos('medailles')?.position === 1 ? 'top1' : '', children: [_jsx("b", { children: pos('medailles') ? `#${pos('medailles').position}` : '–' }), _jsxs("span", { children: ["Rangs", _jsxs("small", { children: [medalPts, " point", medalPts > 1 ? 's' : ''] })] })] }), _jsxs("div", { className: pos('records')?.position === 1 ? 'top1' : '', children: [_jsx("b", { children: pos('records') ? `#${pos('records').position}` : '–' }), _jsxs("span", { children: ["Records", _jsxs("small", { children: [nRecords, " record", nRecords > 1 ? 's' : ''] })] })] }), _jsxs("div", { className: tTotal?.position === 1 ? 'top1' : '', children: [_jsx("b", { children: tTotal ? `#${tTotal.position}` : '–' }), _jsxs("span", { children: ["Temps total", _jsx("small", { children: tTotal ? formatTotal(tTotal.totalMs) : `${entries.length}/48 circuits` })] })] }), _jsxs("div", { className: `pstats-pct${pct !== null && pct >= 100 ? ' pct-done' : ''}`, children: [_jsx("b", { children: pct === null ? '–' : `${pct} %` }), pct !== null && _jsx("span", { className: "pbar", "aria-hidden": true, children: _jsx("i", { style: { width: `${Math.min(100, pct)}%` } }) }), _jsxs("span", { children: ["Compl\u00E9tion", pct !== null && pct > 100 ? _jsx("small", { children: "Exploits cach\u00E9s : bonus" }) : null] })] })] }), _jsxs("div", { className: "pmeta", children: [_jsxs("span", { className: "pmeta-id", children: ["Inscrit le ", formatDate(player.createdAt)] }), _jsxs("span", { className: "pmeta-links", children: [player.youtubeUrl && _jsx("a", { href: player.youtubeUrl, target: "_blank", rel: "noreferrer", className: "pill yt", children: "YouTube" }), player.twitchUrl && _jsx("a", { href: player.twitchUrl, target: "_blank", rel: "noreferrer", className: "pill tw", children: "Twitch" }), isMe && _jsx(Link, { to: "/mon-profil", className: "pill", children: "Param\u00E8tres" }), isMe && _jsx("button", { className: "pill pill-quiet", onClick: () => api.signOut(), children: "Se d\u00E9connecter" })] })] })] }), _jsxs("div", { className: "seg", role: "tablist", children: [_jsx("button", { role: "tab", "aria-selected": tab === 'temps', onClick: () => setTab('temps'), children: "Meilleurs temps" }), _jsxs("button", { role: "tab", "aria-selected": tab === 'succes', onClick: () => setTab('succes'), children: ["Exploits ", unlocks && _jsxs("small", { children: [unlocks.successes.size, "/", SUCCESSES.length] })] }), isMe && (_jsxs("button", { role: "tab", "aria-selected": tab === 'bannieres', onClick: () => setTab('bannieres'), children: ["Banni\u00E8res ", wallet && _jsxs("small", { children: [wallet.owned.length, "/", BANNERS.length] })] })), _jsxs("button", { role: "tab", "aria-selected": tab === 'titres', onClick: () => setTab('titres'), children: ["Titres ", unlocks && _jsxs("small", { children: [unlocks.titles.size, "/", TITLES.length] })] })] }), tab === 'temps' && (_jsx("section", { className: "card", children: sorted.length === 0 ? (_jsx("p", { className: "empty", children: isMe ? _jsxs(_Fragment, { children: ["Aucun temps valid\u00E9 pour l'instant. ", _jsx(Link, { to: "/poster", children: "Poste ton premier temps" }), " !"] }) : 'Aucun temps validé pour l’instant.' })) : (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Circuit" }), _jsx("th", { className: "num", children: "Place" }), _jsx("th", { className: "num", children: "Temps" }), _jsx("th", { className: "num", children: _jsx("span", { className: "mc-long", children: "Rang" }) })] }) }), _jsx("tbody", { children: sorted.map((e) => (_jsxs("tr", { children: [_jsx("td", { children: _jsxs(Link, { to: `/circuit/${e.courseId}`, className: "record-course", children: [_jsx(CourseThumb, { id: e.courseId, size: "sm" }), " ", COURSE_BY_ID[e.courseId]?.name] }) }), _jsx("td", { className: "num", children: _jsx(RankCell, { rank: e.rank }) }), _jsx("td", { className: "num mono strong", children: formatTime(e.timeMs) }), _jsx("td", { className: "num", children: _jsx(MedalChip, { courseId: e.courseId, timeMs: e.timeMs }) })] }, e.courseId))) })] }) })) })), tab === 'succes' && (_jsx("section", { className: "card", children: unlocks && progress ? (_jsx(SuccessGrid, { unlocks: unlocks, isMe: isMe, showcase: progress.showcase.filter((x) => unlocks.successes.has(x)), onShowcase: isMe ? setCase : undefined })) : _jsx(Loading, { error: prog.error }) })), tab === 'bannieres' && isMe && (_jsx("section", { className: "card", children: _jsx(BannerCollection, {}) })), tab === 'titres' && (_jsx("section", { className: "card", children: unlocks && progress ? (_jsx(TitleList, { unlocks: unlocks, isMe: isMe, current: title?.id ?? null, onWear: isMe ? wear : undefined, lost: progress?.lostTitles ?? [] })) : _jsx(Loading, { error: prog.error }) })), tab === 'temps' && isMe && myTimes && myTimes.length > 0 && (_jsxs("section", { className: "card", children: [_jsx("h2", { children: "Mes derniers envois" }), _jsx("ul", { className: "sent-list", children: myTimes.filter((t) => t.status !== 'approved' || myTimes.filter((o) => o.status === 'approved').indexOf(t) < 5).map((t) => (_jsxs("li", { children: [_jsx("span", { children: COURSE_BY_ID[t.courseId]?.name }), _jsx("span", { className: "mono", children: formatTime(t.timeMs) }), _jsx("span", { className: `status ${t.status}`, children: STATUS[t.status] }), _jsxs("span", { className: "muted small", children: [formatDate(t.createdAt), t.reviewNote ? ` · ${t.reviewNote}` : ''] })] }, t.id))) })] }))] }));
}
