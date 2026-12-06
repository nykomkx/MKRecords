import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { detectScreen } from '../lib/screenCrop';
// Fenêtre de recadrage : le site propose un cadre sur l'écran, le joueur peut tirer les 4 coins.
export function CropEditor({ img, url, onDone, onCancel }) {
    const [first] = useState(() => detectScreen(img));
    const [quad, setQuad] = useState(first.quad);
    const found = first.found;
    const box = useRef(null);
    const drag = useRef(null);
    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = prev; };
    }, []);
    function at(e) {
        const r = box.current.getBoundingClientRect();
        return {
            x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
            y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
        };
    }
    function down(i, e) {
        e.preventDefault();
        drag.current = i;
        e.target.setPointerCapture(e.pointerId);
    }
    function move(e) {
        const i = drag.current;
        if (i === null)
            return;
        const p = at(e);
        setQuad((q) => q.map((c, k) => (k === i ? p : c)));
    }
    function up() {
        drag.current = null;
    }
    const pts = quad.map((p) => `${p.x * 100},${p.y * 100}`).join(' ');
    const ratio = img.width / img.height;
    return (_jsx("div", { className: "crop-modal", role: "dialog", "aria-label": "Recadrer la photo", children: _jsxs("div", { className: "crop-card", children: [_jsx("p", { className: "crop-title", children: found ? 'Écran trouvé : ajuste les coins si besoin' : 'Place les 4 coins sur les bords de l’écran' }), _jsxs("div", { className: "crop-stage", ref: box, style: { aspectRatio: String(ratio), width: `min(100%, ${(70 * ratio).toFixed(2)}vh)` }, onPointerMove: move, onPointerUp: up, onPointerCancel: up, children: [_jsx("img", { src: url, alt: "", draggable: false }), _jsxs("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": true, children: [_jsx("defs", { children: _jsxs("mask", { id: "crop-hole", children: [_jsx("rect", { width: "100", height: "100", fill: "#fff" }), _jsx("polygon", { points: pts, fill: "#000" })] }) }), _jsx("rect", { width: "100", height: "100", fill: "rgba(0,0,0,.55)", mask: "url(#crop-hole)" }), _jsx("polygon", { points: pts, fill: "none", stroke: "#ff2d55", strokeWidth: "0.6", vectorEffect: "non-scaling-stroke" })] }), quad.map((p, i) => (_jsx("button", { type: "button", className: "crop-handle", style: { left: `${p.x * 100}%`, top: `${p.y * 100}%` }, onPointerDown: (e) => down(i, e), "aria-label": `Coin ${i + 1}` }, i)))] }), _jsxs("div", { className: "crop-actions", children: [_jsx("button", { type: "button", className: "btn btn-primary btn-lg", onClick: () => onDone(quad), children: "Valider le cadre" }), _jsx("button", { type: "button", className: "btn btn-ghost btn-lg", onClick: () => onDone(null), children: "Garder la photo enti\u00E8re" }), _jsx("button", { type: "button", className: "crop-cancel", onClick: onCancel, children: "Annuler" })] })] }) }));
}
