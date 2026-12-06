// @ts-nocheck
// Animations dessinées des bannières (Galaxies, Aurores, Prestige), reprises de l’atelier.
let started = false;
/* ===== Galaxies : Soleil en orbite ===== */
export function startBannerFx() {
    if (started)
        return;
    started = true;
    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, R = Math.random, ST = new WeakMap();
    const hex = (h) => { h = (h || '#fff').trim().replace('#', ''); if (h.length === 3)
        h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
    const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
    function init(cv) {
        const cs = getComputedStyle(cv.parentElement);
        const s = { ctx: cv.getContext('2d'), A: hex(cs.getPropertyValue('--b')), B: hex(cs.getPropertyValue('--c')), w: 0, h: 0,
            bg: Array.from({ length: 90 }, () => ({ x: R(), y: R(), r: R() * 1.2 + .2, p: R() * 6.28, s: R() * 2 + .5 })),
            P: Array.from({ length: 520 }, () => ({ r: 42 + Math.pow(R(), 1.5) * 150, a: R() * 6.28, z: R() })) };
        ST.set(cv, s);
        return s;
    }
    function draw(cv, s, t) {
        const d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
        if (!w || !h)
            return;
        if (w !== s.w || h !== s.h) {
            s.w = w;
            s.h = h;
            cv.width = w * d;
            cv.height = h * d;
        }
        const ctx = s.ctx, k = h / 112, A = s.A, B = s.B, cx = w * .58, cy = h * .5, pulse = 1 + (RM ? 0 : Math.sin(t * 2.2) * .05);
        ctx.setTransform(d, 0, 0, d, 0, 0);
        ctx.fillStyle = '#050104';
        ctx.fillRect(0, 0, w, h);
        for (const p of s.bg) {
            ctx.globalAlpha = .35 + .65 * Math.abs(Math.sin(p.p + t * p.s));
            ctx.fillStyle = '#fff';
            ctx.fillRect(p.x * w, p.y * h, p.r, p.r);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'lighter';
        let g = ctx.createRadialGradient(cx, cy, 10 * k, cx, cy, 220 * k);
        g.addColorStop(0, rgba(B, .32));
        g.addColorStop(.35, rgba(A, .16));
        g.addColorStop(1, rgba(A, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        const orbit = (front) => { for (const p of s.P) {
            if ((Math.sin(p.a) > 0) !== front)
                continue;
            const x = cx + Math.cos(p.a) * p.r * k, y = cy + Math.sin(p.a) * p.r * .24 * k;
            ctx.fillStyle = rgba(p.z > .5 ? B : A, front ? .7 : .55);
            ctx.fillRect(x, y, front ? 1.8 : 1.6, front ? 1.3 : 1.2);
        } };
        orbit(false);
        orbit(true);
        ctx.globalCompositeOperation = 'source-over';
    }
    function sprite(A, B) {
        const c = document.createElement('canvas');
        c.width = 1;
        c.height = 128;
        const x = c.getContext('2d'), g = x.createLinearGradient(0, 128, 0, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(.04, rgba(A, .95));
        g.addColorStop(.12, rgba(A, .7));
        g.addColorStop(.45, rgba(B, .45));
        g.addColorStop(1, rgba(B, 0));
        x.fillStyle = g;
        x.fillRect(0, 0, 1, 128);
        return c;
    }
    function initA(cv) {
        const cs = getComputedStyle(cv.parentElement), A = hex(cs.getPropertyValue('--b')), B = hex(cs.getPropertyValue('--c')), D = hex(cs.getPropertyValue('--a'));
        const s = { ctx: cv.getContext('2d'), A, B, D, w: 0, h: 0, spA: sprite(A, B), spB: sprite(B, A),
            bg: Array.from({ length: 70 }, () => ({ x: R(), y: R() * .7, r: R() * 1.1 + .3, p: R() * 6.28, s: R() * 2 + .5 })),
            C: [0, 1, 2].map((i) => ({ f: .006 + R() * .006, f2: .017 + R() * .01, sp: .25 + R() * .25, ph: R() * 6.28, base: .62 + i * .08, len: .55 - i * .1, alt: i === 1 })),
            hills: Array.from({ length: 9 }, () => R()) };
        ST.set(cv, s);
        return s;
    }
    function drawA(cv, s, t) {
        const d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
        if (!w || !h)
            return;
        if (w !== s.w || h !== s.h) {
            s.w = w;
            s.h = h;
            cv.width = w * d;
            cv.height = h * d;
        }
        const ctx = s.ctx;
        ctx.setTransform(d, 0, 0, d, 0, 0);
        let g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#010106');
        g.addColorStop(1, rgba(s.D, 1));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        for (const p of s.bg) {
            ctx.globalAlpha = .3 + .6 * Math.abs(Math.sin(p.p + t * p.s));
            ctx.fillStyle = '#fff';
            ctx.fillRect(p.x * w, p.y * h, p.r, p.r);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'lighter';
        g = ctx.createRadialGradient(w * .5, h, 0, w * .5, h, w * .6);
        g.addColorStop(0, rgba(s.A, .28));
        g.addColorStop(1, rgba(s.A, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        const step = 2, k = h / 112;
        for (const c of s.C) {
            const sp = c.alt ? s.spB : s.spA;
            for (let x = -4; x < w + 4; x += step) {
                const u = x / k, wave = Math.sin(u * c.f + t * c.sp + c.ph) * .1 + Math.sin(u * c.f2 - t * c.sp * 1.7) * .05;
                const y = h * (c.base + wave), L = h * c.len * (.75 + .35 * Math.sin(u * c.f2 * 1.3 + t * .9 + c.ph));
                const ray = .5 + .5 * Math.sin(u * .23 + t * 2.1 + c.ph) * Math.sin(u * .071 - t * 1.3);
                ctx.globalAlpha = Math.max(0, .18 + .5 * ray) * (c.alt ? .7 : 1);
                ctx.drawImage(sp, x, y - L, step + .6, L);
            }
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        // collines sombres
        ctx.fillStyle = '#010104';
        ctx.beginPath();
        ctx.moveTo(0, h);
        s.hills.forEach((v, i) => ctx.lineTo(i / (s.hills.length - 1) * w, h * (.86 + v * .1)));
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
    }
    const hsl = (h, l) => { h = ((h % 360) + 360) % 360 / 60; const c = 1 - Math.abs(2 * l - 1), x = c * (1 - Math.abs(h % 2 - 1)), m = l - c / 2; const [r, g, b] = h < 1 ? [c, x, 0] : h < 2 ? [x, c, 0] : h < 3 ? [0, c, x] : h < 4 ? [0, x, c] : h < 5 ? [x, 0, c] : [c, 0, x]; return [(r + m) * 255 | 0, (g + m) * 255 | 0, (b + m) * 255 | 0]; };
    function initD(cv) {
        const cs = getComputedStyle(cv.parentElement), rb = cv.parentElement.className.includes('rainbow');
        const s = { ctx: cv.getContext('2d'), rb, D: rb ? [20, 6, 40] : hex(cs.getPropertyValue('--a')), A: rb ? [255, 60, 200] : hex(cs.getPropertyValue('--b')), B: rb ? [255, 255, 255] : hex(cs.getPropertyValue('--c')), w: 0, h: 0,
            G: Array.from({ length: 10 }, () => ({ x: R(), y: R(), p: R() * 6.28, s: .6 + R() * 1.2, z: .6 + R() * .8 })) };
        ST.set(cv, s);
        return s;
    }
    function glint(ctx, x, y, r, c, a) {
        ctx.globalAlpha = a;
        ctx.fillStyle = '#fff';
        ctx.shadowColor = rgba(c, 1);
        ctx.shadowBlur = r * 2.5;
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.quadraticCurveTo(x, y, x + r * .9, y);
        ctx.quadraticCurveTo(x, y, x, y + r);
        ctx.quadraticCurveTo(x, y, x - r * .9, y);
        ctx.quadraticCurveTo(x, y, x, y - r);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
    }
    function drawD(cv, s, t) {
        const d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
        if (!w || !h)
            return;
        if (w !== s.w || h !== s.h) {
            s.w = w;
            s.h = h;
            cv.width = w * d;
            cv.height = h * d;
        }
        const ctx = s.ctx, k = h / 112, ox = w * .64, oy = h * 1.08, col = (i) => s.rb ? hsl(i * 28 + t * 50, .6) : (i % 2 ? s.A : s.B);
        ctx.setTransform(d, 0, 0, d, 0, 0);
        let g = ctx.createRadialGradient(ox, oy, 0, ox, oy, w * .75);
        g.addColorStop(0, rgba(s.rb ? hsl(t * 50, .35) : s.A, .9));
        g.addColorStop(.45, rgba(s.D, 1));
        g.addColorStop(1, '#030205');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'lighter';
        const maxR = Math.hypot(w * .64, h * 1.08), wave = (t * 45 * k) % (maxR + 40 * k), N = Math.ceil(maxR / (24 * k));
        // rayons de l'éventail
        for (let j = 0; j <= 8; j++) {
            const a = Math.PI + j / 8 * Math.PI;
            ctx.strokeStyle = rgba(col(j), .05);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(ox, oy);
            ctx.lineTo(ox + Math.cos(a) * maxR, oy + Math.sin(a) * maxR);
            ctx.stroke();
        }
        // arcs concentriques + vague de lumière
        for (let i = 1; i <= N; i++) {
            const r = i * 24 * k, e = Math.exp(-Math.pow((r - wave) / (34 * k), 2)), c = col(i);
            ctx.strokeStyle = rgba(c, .1 + .5 * e);
            ctx.lineWidth = (i % 3 === 0 ? 2 : 1) * (1 + e);
            if (e > .2) {
                ctx.shadowColor = rgba(c, 1);
                ctx.shadowBlur = 10 * e;
            }
            ctx.beginPath();
            ctx.arc(ox, oy, r, Math.PI, 2 * Math.PI);
            ctx.stroke();
            ctx.shadowBlur = 0;
            if (e > .15)
                for (let j = 1; j < 12; j += 2) {
                    const a = Math.PI + j / 12 * Math.PI;
                    ctx.fillStyle = rgba(c, e);
                    ctx.beginPath();
                    ctx.arc(ox + Math.cos(a) * r, oy + Math.sin(a) * r, 1.8 * k, 0, 6.28);
                    ctx.fill();
                }
        }
        // onde continue et douce
        {
            const fade = Math.min(1, wave / (30 * k)) * Math.max(0, 1 - wave / (maxR + 40 * k)), wc = s.rb ? hsl(t * 50 + 40, .6) : s.B, r0 = Math.max(0, wave - 34 * k);
            g = ctx.createRadialGradient(ox, oy, r0, ox, oy, wave + 34 * k);
            g.addColorStop(0, rgba(wc, 0));
            g.addColorStop(.5, rgba(wc, .32 * fade));
            g.addColorStop(1, rgba(wc, 0));
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = rgba(wc, .85 * fade);
            ctx.lineWidth = 1.6;
            ctx.shadowColor = rgba(wc, 1);
            ctx.shadowBlur = 12 * k;
            ctx.beginPath();
            ctx.arc(ox, oy, Math.max(0, wave), Math.PI, 2 * Math.PI);
            ctx.stroke();
            ctx.shadowBlur = 0;
        }
        // reflet qui balaie
        const sx = ((t * .22) % 1.6 - .3) * w;
        g = ctx.createLinearGradient(sx - 60 * k, 0, sx + 60 * k, h);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(.5, 'rgba(255,255,255,.13)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        // éclats de joyau
        for (const p of s.G) {
            const v = Math.max(0, Math.sin(p.p + t * p.s));
            if (v < .05)
                continue;
            glint(ctx, p.x * w, p.y * h, (2.5 + 4.5 * v) * p.z * k, s.rb ? hsl(p.p * 60 + t * 50, .6) : s.B, v);
        }
        ctx.globalCompositeOperation = 'source-over';
        // cadre art déco
        ctx.strokeStyle = rgba(s.rb ? hsl(t * 50, .7) : s.B, .55);
        ctx.lineWidth = 1;
        ctx.strokeRect(4.5, 4.5, w - 9, h - 9);
        ctx.strokeStyle = rgba(s.rb ? hsl(t * 50 + 120, .7) : s.A, .35);
        ctx.strokeRect(7.5, 7.5, w - 15, h - 15);
    }
    let T = 0, last = performance.now();
    function loop(now) {
        const dt = Math.min(.05, (now - last) / 1000);
        last = now;
        T += dt;
        if (!document.hidden) {
            const vh = innerHeight;
            document.querySelectorAll('canvas.fx-sun, canvas.fx-aurora, canvas.fx-deco').forEach((cv) => {
                try {
                    const r = cv.getBoundingClientRect();
                    if (r.bottom < 0 || r.top > vh || !r.width)
                        return;
                    if (cv.classList.contains('fx-deco')) {
                        drawD(cv, ST.get(cv) || initD(cv), RM ? 0 : T);
                        return;
                    }
                    if (cv.classList.contains('fx-aurora')) {
                        drawA(cv, ST.get(cv) || initA(cv), RM ? 0 : T);
                        return;
                    }
                    const s = ST.get(cv) || init(cv);
                    if (!RM)
                        for (const p of s.P)
                            p.a += dt * 60 * .8 / Math.pow(p.r, 1.05);
                    draw(cv, s, T);
                }
                catch (e) { /* une bannière qui rate ne doit pas arrêter les autres */ }
            });
        }
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
}
