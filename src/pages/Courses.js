import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Link } from 'react-router-dom';
import { CourseThumb, useData, useSession } from '../components/common';
import { api } from '../lib/api';
import { medalFor } from '../lib/medals';
import { courseGroups } from '../lib/courses';
import { Champi } from '../components/Secrets';
export default function Courses() {
    // Ta médaille sur chaque circuit, pour voir d'un coup d'œil où progresser (Nicolas, 2026-12-04).
    const { session } = useSession();
    const me = session?.profile?.id;
    const mine = useData(async () => (me ? await api.getPlayer(me) : null), [me]);
    const best = new Map((mine.data?.entries ?? []).map((e) => [e.courseId, e.timeMs]));
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "page-head", children: [_jsxs("h1", { children: ["Circuits ", _jsx(Champi, { spot: "circuits" })] }), _jsx("p", { className: "lead", children: "Choisis un circuit pour voir son classement et poster ton temps." })] }), courseGroups().map((g) => (_jsxs("section", { className: "cup", children: [_jsxs("h2", { className: "cup-title", children: [_jsx("span", { "aria-hidden": true, className: "cup-emoji", children: g.emoji }), " ", g.name] }), _jsx("div", { className: "course-grid", children: g.courses.map((c) => (_jsxs(Link, { to: `/circuit/${c.id}`, className: "course-card", children: [_jsx(CourseThumb, { id: c.id }), _jsx("span", { className: "course-name", children: c.name }), best.has(c.id) && (() => {
                                    const m = medalFor(c.id, best.get(c.id));
                                    return _jsx("span", { className: "course-medal", title: `Ta médaille : ${m.name}`, style: { ['--mc']: m.color }, children: m.name });
                                })()] }, c.id))) })] }, g.name)))] }));
}
