import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Loading, PlayerLink, RankCell, useData, useSession } from '../components/common';
import { api } from '../lib/api';
import { COURSES } from '../lib/courses';
import { MEDALS } from '../lib/medals';
import { computeRankings, formatTotal, RANKING_KINDS } from '../lib/rankings';
import { Champi } from '../components/Secrets';
/** Colonnes du classement des médailles : les 5 plus belles (Diamant, Rubis, Saphir, puis Émeraude et Or sur grand écran). */
const MEDAL_COLS = MEDALS.slice(0, 5);
export function useRankings() {
    const { data, error } = useData(() => api.getAllEntries(), []);
    const rankings = useMemo(() => (data ? computeRankings(data) : null), [data]);
    return { rankings, entries: data, error };
}
export function RankingTabs({ kind, onChange }) {
    return (_jsx("div", { className: "tabs", role: "tablist", children: RANKING_KINDS.map((k) => (_jsx("button", { role: "tab", "aria-selected": kind === k.id, className: `tab tab-${k.id}`, onClick: () => onChange(k.id), children: k.label }, k.id))) }));
}
export function RankingTable({ rows, kind, compact = false }) {
    if (rows.length === 0)
        return _jsx("p", { className: "empty", children: kind === 'records' ? 'Aucun record pour l’instant.' : kind === 'medailles' ? 'Personne n’a encore de médaille Bronze ou mieux.' : 'Personne n’a encore posté de temps. Sois le premier !' });
    const leader = rows[0];
    const { session } = useSession();
    const me = session?.profile?.id;
    return (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { className: "num", children: "#" }), _jsx("th", { children: "Joueur" }), kind === 'temps' && _jsx("th", { className: "num", children: "Temps total" }), kind === 'temps' && !compact && _jsx("th", { className: "num hide-sm", children: "\u00C9cart" }), kind === 'records' && _jsx("th", { className: "num", children: "\uD83E\uDD47" }), kind === 'records' && _jsx("th", { className: "num", children: "\uD83E\uDD48" }), kind === 'records' && _jsx("th", { className: "num", children: "\uD83E\uDD49" }), kind === 'medailles' && _jsx("th", { className: "num", children: "Points" }), kind === 'medailles' && MEDAL_COLS.map((m, i) => (compact && i >= 2 ? null : (_jsx("th", { className: i >= 3 ? 'num hide-sm' : 'num', title: m.name, children: _jsx("span", { className: "medal-dot", style: { background: m.color } }) }, m.id)))), !compact && _jsx("th", { className: "num hide-sm", children: "Circuits" })] }) }), _jsx("tbody", { children: rows.map((r) => (_jsxs("tr", { className: r.playerId === me ? 'is-me' : undefined, children: [_jsx("td", { className: "num", children: _jsx(RankCell, { rank: r.position }) }), _jsx("td", { children: _jsx(PlayerLink, { id: r.playerId, pseudo: r.pseudo, country: r.country }) }), kind === 'temps' && _jsx("td", { className: "num mono strong", children: formatTotal(r.totalMs) }), kind === 'temps' && !compact && (_jsx("td", { className: "num mono muted hide-sm", children: r.position > 1 ? `+${((r.totalMs - leader.totalMs) / 1000).toFixed(3)}` : '' })), kind === 'records' && _jsx("td", { className: "num strong", children: r.firsts }), kind === 'records' && _jsx("td", { className: "num", children: r.seconds }), kind === 'records' && _jsx("td", { className: "num", children: r.thirds }), kind === 'medailles' && _jsx("td", { className: "num strong", children: r.medalScore }), kind === 'medailles' && MEDAL_COLS.map((m, i) => (compact && i >= 2 ? null : (_jsx("td", { className: i >= 3 ? 'num hide-sm' : 'num', children: r.medalCounts[i] }, m.id)))), !compact && _jsxs("td", { className: "num hide-sm", children: [r.coursesPlayed, "/", COURSES.length] })] }, r.playerId))) })] }) }));
}
export default function Ranking() {
    const [params, setParams] = useSearchParams();
    const kind = (RANKING_KINDS.find((k) => k.id === params.get('type'))?.id ?? 'temps');
    const { rankings, error } = useRankings();
    const info = RANKING_KINDS.find((k) => k.id === kind);
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "page-head", children: [_jsxs("h1", { children: ["Classements ", _jsx(Champi, { spot: "classement" })] }), _jsx(RankingTabs, { kind: kind, onChange: (k) => setParams({ type: k }, { replace: true }) }), _jsxs("p", { className: "lead", children: [info.help, " ", _jsx(Link, { to: "/regles", children: "Voir les r\u00E8gles" })] })] }), rankings ? _jsx(RankingTable, { rows: rankings[kind], kind: kind }) : _jsx(Loading, { error: error })] }));
}
