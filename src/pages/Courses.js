import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Link, useNavigate } from 'react-router-dom';
import { CourseThumb, useData, useSession } from '../components/common';
import { api } from '../lib/api';
import { medalFor } from '../lib/medals';
import { courseGroups, COURSES } from '../lib/courses';
import { Champi } from '../components/Secrets';
const BY_NAME = [...COURSES].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
export default function Courses() {
    const navigate = useNavigate();
    // Ton rang sur chaque circuit, pour voir d'un coup d'œil où progresser (Nicolas, 2026-12-04).
    const { session } = useSession();
    const me = session?.profile?.id;
    const mine = useData(async () => (me ? await api.getPlayer(me) : null), [me]);
    const best = new Map((mine.data?.entries ?? []).map((e) => [e.courseId, e.timeMs]));
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "page-head", children: [_jsxs("h1", { children: ["Circuits ", _jsx(Champi, { spot: "circuits" })] }), _jsx("p", { className: "lead", children: "Choisis un circuit pour voir son classement et poster ton temps." })] }), _jsxs("label", { className: "pick courses-pick", children: [_jsx("span", { className: "sr-only", children: "Choisir le circuit dans la liste" }), _jsxs("select", { value: "", onChange: (e) => e.target.value && navigate(`/circuit/${e.target.value}`), children: [_jsx("option", { value: "", children: "Choisis un circuit (A \u00E0 Z)\u2026" }), BY_NAME.map((c) => (_jsx("option", { value: c.id, children: c.name }, c.id)))] })] }), courseGroups().map((g) => (_jsxs("section", { className: "cup", children: [_jsxs("h2", { className: "cup-title", children: [_jsx("span", { "aria-hidden": true, className: "cup-emoji", children: g.emoji }), " ", g.name] }), _jsx("div", { className: "course-grid", children: g.courses.map((c) => (_jsxs(Link, { to: `/circuit/${c.id}`, className: "course-card", children: [_jsx(CourseThumb, { id: c.id }), _jsx("span", { className: "course-name", children: c.name }), best.has(c.id) && (() => {
                                    const m = medalFor(c.id, best.get(c.id));
                                    return _jsx("span", { className: "course-medal", title: `Ton rang : ${m.name}`, style: { ['--mc']: m.color }, children: m.name });
                                })()] }, c.id))) })] }, g.name)))] }));
}
