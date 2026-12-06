import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect } from 'react';
import { BANNER_BY_ID, DEFAULT_BANNER } from '../lib/banners';
import { startBannerFx } from '../lib/bannerFx';
/** Une bannière, dessinée en CSS (et en canvas pour les plus animées), exactement comme dans l'atelier. */
export function Banner({ id, className = '' }) {
    useEffect(() => startBannerFx(), []);
    const b = BANNER_BY_ID[id ?? ''] ?? BANNER_BY_ID[DEFAULT_BANNER];
    const [a, bb, c] = b.cols.split('|');
    const style = { ...(a ? { '--a': a } : {}), ...(bb ? { '--b': bb } : {}), ...(c ? { '--c': c } : {}) };
    const p = b.pat;
    return (_jsxs("div", { className: `bn p-${p} ${className}`, style: style, "aria-hidden": true, children: [_jsx("i", {}), p.startsWith('nova') && (_jsxs(_Fragment, { children: [_jsx("b", {}), _jsx("s", {}), _jsx("u", {})] })), p === 'stars' && _jsx("canvas", { className: "fx-sun" }), p.startsWith('aurora') && _jsx("canvas", { className: "fx-aurora" }), (p === 'luxe' || p.startsWith('rainbow')) && _jsx("canvas", { className: "fx-deco" })] }));
}
