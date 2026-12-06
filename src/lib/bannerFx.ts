// @ts-nocheck
// Animations dessinées des bannières (Galaxies, Aurores, Prestige), reprises de l’atelier.
let started = false

/* ===== Célestes : famille « Gloire » (Nicolas, 2026-12-06) : on fonce vers une lumière blanche et dorée ===== */
const TAU = Math.PI * 2, h = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function glow(c, x, y, r, col, a) { if (r <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function flare(c, x, y, len, th, col, a) { c.save(); c.translate(x, y); c.scale(1, th / len); glow(c, 0, 0, len, col, a); c.restore(); }
function hair(c, x1, y1, x2, y2, w, c0, c1) { const g = c.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, c0); g.addColorStop(1, c1); c.strokeStyle = g; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
const GLOIRE = {
  or: { bg: [[0, '#fff6dc'], [.1, '#ffd77a'], [.28, '#a8742a'], [.55, '#1a2150'], [1, '#03071a']], r1: '255,232,170', r2: '255,255,255', g: '255,180,60', sky: '255,230,180', k: 1 },
  ciel: { bg: [[0, '#ffffff'], [.05, '#e3f2ff'], [.18, '#7cb3ee'], [.42, '#1a3a80'], [1, '#020719']], r1: '255,255,255', r2: '255,222,150', g: '255,200,110', sky: '170,215,255', k: .35 },
  blanche: { bg: [[0, '#ffffff'], [.13, '#ffffff'], [.2, '#fbf2df'], [.45, '#efdfbd'], [1, '#dcc499']], r1: '212,162,66', r2: '236,198,112', g: '232,182,88', sky: '255,255,255', k: .25, light: 1 },
};
function gloire(c,W,H,t,P){
  const K=P.k,cx=W*.7,cy=H*.5,breath=.5+.5*Math.sin(t*1.25);
  const bg=c.createRadialGradient(cx,cy,0,cx,cy,W*.8);P.bg.forEach(([o,col])=>bg.addColorStop(o,col));c.fillStyle=bg;c.fillRect(0,0,W,H);
  c.globalCompositeOperation=P.light?'source-over':'lighter';
  {const PC=['255,90,190','150,100,255','70,190,255','255,160,110','190,110,255'],L=P.light;c.globalCompositeOperation=L?'source-over':'lighter';
  for(let i=0;i<7;i++){const px=W*[.1,.28,.45,.95,.2,.38,.88][i]+W*.05*Math.sin(t*.12+i*1.9),py=H*(i%2?.02:.98)+H*.12*Math.sin(t*.09+i*2.3),r=H*(.65+.35*h(i+41));
    c.save();c.translate(px,py);c.scale(1.9,1);glow(c,0,0,r,PC[i%5],L?.22:.36);c.restore();}
  c.globalCompositeOperation=L?'source-over':'lighter';}
  for(let i=0;i<160;i++){let x,y,s,al;const tw=.6+.4*Math.sin(t*(1.2+h(i+900)*1.8)+i*2.7);
    {const an=h(i+700)*TAU,z=1-((t*(.07+h(i+900)*.07)+h(i+800))%1),d=H*(.1+.25*h(i+1000))/Math.max(z,.02);x=cx+Math.cos(an)*d;y=cy+Math.sin(an)*d*.55;if(x<-5||x>W+5||y<-5||y>H+5)continue;s=.6+(1-z)**2*2;al=Math.min(1,(1-z)*2.5)*tw;}
    c.fillStyle=P.light?`rgba(200,150,60,${al*.8})`:`rgba(255,255,255,${al})`;c.beginPath();c.arc(x,y,s/2+.2,0,TAU);c.fill();if(!P.light&&s>1.8)glow(c,x,y,s*2.5,'255,255,255',.35*al);}
  glow(c,cx,cy,H*1.7,P.g,(.3+.12*breath)*K);
  c.save();c.translate(cx,cy);c.rotate(-t*.02);
  for(let i=0;i<28;i++){const a=i/28*TAU,w=.018+.01*h(i);const rg=c.createRadialGradient(0,0,0,0,0,W*.8);rg.addColorStop(0,`rgba(${P.r2},.16)`);rg.addColorStop(1,`rgba(${P.g},0)`);c.fillStyle=rg;c.beginPath();c.moveTo(0,0);c.arc(0,0,W*.8,a-w,a+w);c.closePath();c.fill();}
  c.restore();
  for(let i=0;i<180;i++){const a=i/180*TAU+t*.04+(h(i)-.5)*.02,sh=Math.sin(t*1.1+i*1.37),L=W*(.12+.55*h(i+1)**1.5)*(.88+.12*sh),r0=H*.06,col=i%3?P.r1:P.r2,al=.35+.3*h(i+3)+.25*Math.max(0,sh);
    hair(c,cx+Math.cos(a)*r0,cy+Math.sin(a)*r0,cx+Math.cos(a)*L,cy+Math.sin(a)*L,.55+h(i+2)*.8,`rgba(${col},${al})`,`rgba(${P.g},0)`);}
  glow(c,cx,cy,H*.7,P.r2,(.45+.2*breath)*K);glow(c,cx,cy,H*.28*(1+.12*breath),'255,255,255',K);glow(c,cx,cy,H*.12,'255,255,255',1);if(P.light){const R=H*.62*(1+.06*breath),dg=c.createRadialGradient(cx,cy,0,cx,cy,R);dg.addColorStop(0,'rgba(255,255,255,1)');dg.addColorStop(.5,'rgba(255,255,255,1)');dg.addColorStop(.75,'rgba(255,252,240,.6)');dg.addColorStop(1,'rgba(255,250,235,0)');c.fillStyle=dg;c.fillRect(cx-R,cy-R,R*2,R*2);}
  flare(c,cx,cy,W*.65,H*.012,P.sky,.7);flare(c,cx,cy,W*.3,H*.006,'255,255,255',.9);
  for(let k=0;k<2;k++){const z=1-((t/3.5+k/2)%1),r=H*.12/Math.max(z,.03);if(r>W*1.1||(P.light&&r<H*.4))continue;const a=Math.sin((1-z)*Math.PI)*.55;c.lineWidth=.7+(1-z)*1.6;c.strokeStyle=`rgba(${P.r1},${a})`;c.beginPath();c.arc(cx,cy,r,0,TAU);c.stroke();}
  for(let i=0;i<170;i++){const an=h(i)*TAU,z=1-((t*(.16+h(i+1)*.14)+h(i+2))%1),r=H*.08/Math.max(z,.02);if(r>W||(P.light&&r<H*.38))continue;const r2=r*(1.04+.25*(1-z)**2),al=Math.min(1,(1-z)*1.6)*(.45+.55*h(i+3)),col=i%3?P.r2:'255,255,255',ca=Math.cos(an),sa=Math.sin(an);
    hair(c,cx+ca*r,cy+sa*r,cx+ca*r2,cy+sa*r2,.6+(1-z)*1.6,`rgba(${col},0)`,`rgba(${col},${al})`);}

  if(P.light)return;const g=c.createLinearGradient(0,0,W*.5,0);g.addColorStop(0,'rgba(1,4,15,.6)');g.addColorStop(1,'rgba(1,4,15,0)');c.globalCompositeOperation='source-over';c.fillStyle=g;c.fillRect(0,0,W*.5,H);
}

/* ===== Galaxies : Soleil en orbite ===== */
export function startBannerFx() {
  if (started) return
  started = true
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, R = Math.random, ST = new WeakMap();
  const hex = (h) => { h = (h || '#fff').trim().replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  function init(cv) {
    const cs = getComputedStyle(cv.parentElement);
    const s = { ctx: cv.getContext('2d'), A: hex(cs.getPropertyValue('--b')), B: hex(cs.getPropertyValue('--c')), w: 0, h: 0,
      bg: Array.from({ length: 90 }, () => ({ x: R(), y: R(), r: R() * 1.2 + .2, p: R() * 6.28, s: R() * 2 + .5 })),
      P: Array.from({ length: 520 }, () => ({ r: 42 + Math.pow(R(), 1.5) * 150, a: R() * 6.28, z: R() })) };
    ST.set(cv, s); return s;
  }
  function draw(cv, s, t) {
    const d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (w !== s.w || h !== s.h) { s.w = w; s.h = h; cv.width = w * d; cv.height = h * d; }
    const ctx = s.ctx, k = h / 112, A = s.A, B = s.B, cx = w * .58, cy = h * .5, pulse = 1 + (RM ? 0 : Math.sin(t * 2.2) * .05);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.fillStyle = '#050104'; ctx.fillRect(0, 0, w, h);
    for (const p of s.bg) { ctx.globalAlpha = .35 + .65 * Math.abs(Math.sin(p.p + t * p.s)); ctx.fillStyle = '#fff'; ctx.fillRect(p.x * w, p.y * h, p.r, p.r); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
    let g = ctx.createRadialGradient(cx, cy, 10 * k, cx, cy, 220 * k); g.addColorStop(0, rgba(B, .32)); g.addColorStop(.35, rgba(A, .16)); g.addColorStop(1, rgba(A, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const orbit = (front) => { for (const p of s.P) { if ((Math.sin(p.a) > 0) !== front) continue; const x = cx + Math.cos(p.a) * p.r * k, y = cy + Math.sin(p.a) * p.r * .24 * k; ctx.fillStyle = rgba(p.z > .5 ? B : A, front ? .7 : .55); ctx.fillRect(x, y, front ? 1.8 : 1.6, front ? 1.3 : 1.2); } };
    orbit(false);
    orbit(true);
    ctx.globalCompositeOperation = 'source-over';
  }
  function sprite(A, B) { const c = document.createElement('canvas'); c.width = 1; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 128, 0, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.04, rgba(A, .95)); g.addColorStop(.12, rgba(A, .7)); g.addColorStop(.45, rgba(B, .45)); g.addColorStop(1, rgba(B, 0)); x.fillStyle = g; x.fillRect(0, 0, 1, 128); return c; }
  function initA(cv) {
    const cs = getComputedStyle(cv.parentElement), A = hex(cs.getPropertyValue('--b')), B = hex(cs.getPropertyValue('--c')), D = hex(cs.getPropertyValue('--a'));
    const s = { ctx: cv.getContext('2d'), A, B, D, w: 0, h: 0, spA: sprite(A, B), spB: sprite(B, A),
      bg: Array.from({ length: 70 }, () => ({ x: R(), y: R() * .7, r: R() * 1.1 + .3, p: R() * 6.28, s: R() * 2 + .5 })),
      C: [0, 1, 2].map((i) => ({ f: .006 + R() * .006, f2: .017 + R() * .01, sp: .25 + R() * .25, ph: R() * 6.28, base: .62 + i * .08, len: .55 - i * .1, alt: i === 1 })),
      hills: Array.from({ length: 9 }, () => R()) };
    ST.set(cv, s); return s;
  }
  function drawA(cv, s, t) {
    const d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (w !== s.w || h !== s.h) { s.w = w; s.h = h; cv.width = w * d; cv.height = h * d; }
    const ctx = s.ctx; ctx.setTransform(d, 0, 0, d, 0, 0);
    let g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#010106'); g.addColorStop(1, rgba(s.D, 1)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (const p of s.bg) { ctx.globalAlpha = .3 + .6 * Math.abs(Math.sin(p.p + t * p.s)); ctx.fillStyle = '#fff'; ctx.fillRect(p.x * w, p.y * h, p.r, p.r); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
    g = ctx.createRadialGradient(w * .5, h, 0, w * .5, h, w * .6); g.addColorStop(0, rgba(s.A, .28)); g.addColorStop(1, rgba(s.A, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const step = 2, k = h / 112;
    for (const c of s.C) { const sp = c.alt ? s.spB : s.spA;
      for (let x = -4; x < w + 4; x += step) {
        const u = x / k, wave = Math.sin(u * c.f + t * c.sp + c.ph) * .1 + Math.sin(u * c.f2 - t * c.sp * 1.7) * .05;
        const y = h * (c.base + wave), L = h * c.len * (.75 + .35 * Math.sin(u * c.f2 * 1.3 + t * .9 + c.ph));
        const ray = .5 + .5 * Math.sin(u * .23 + t * 2.1 + c.ph) * Math.sin(u * .071 - t * 1.3);
        ctx.globalAlpha = Math.max(0, .18 + .5 * ray) * (c.alt ? .7 : 1);
        ctx.drawImage(sp, x, y - L, step + .6, L);
      } }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // collines sombres
    ctx.fillStyle = '#010104'; ctx.beginPath(); ctx.moveTo(0, h);
    s.hills.forEach((v, i) => ctx.lineTo(i / (s.hills.length - 1) * w, h * (.86 + v * .1))); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  }
  const hsl = (h, l) => { h = ((h % 360) + 360) % 360 / 60; const c = 1 - Math.abs(2 * l - 1), x = c * (1 - Math.abs(h % 2 - 1)), m = l - c / 2; const [r, g, b] = h < 1 ? [c, x, 0] : h < 2 ? [x, c, 0] : h < 3 ? [0, c, x] : h < 4 ? [0, x, c] : h < 5 ? [x, 0, c] : [c, 0, x]; return [(r + m) * 255 | 0, (g + m) * 255 | 0, (b + m) * 255 | 0]; };
  function initD(cv) {
    const cs = getComputedStyle(cv.parentElement), rb = cv.parentElement.className.includes('rainbow');
    const s = { ctx: cv.getContext('2d'), rb, D: rb ? [20, 6, 40] : hex(cs.getPropertyValue('--a')), A: rb ? [255, 60, 200] : hex(cs.getPropertyValue('--b')), B: rb ? [255, 255, 255] : hex(cs.getPropertyValue('--c')), w: 0, h: 0,
      G: Array.from({ length: 10 }, () => ({ x: R(), y: R(), p: R() * 6.28, s: .6 + R() * 1.2, z: .6 + R() * .8 })) };
    ST.set(cv, s); return s;
  }
  function glint(ctx, x, y, r, c, a) { ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.shadowColor = rgba(c, 1); ctx.shadowBlur = r * 2.5; ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r * .9, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r * .9, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill(); ctx.shadowBlur = 0; ctx.globalAlpha = 1; }
  function drawD(cv, s, t) {
    const d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (w !== s.w || h !== s.h) { s.w = w; s.h = h; cv.width = w * d; cv.height = h * d; }
    const ctx = s.ctx, k = h / 112, ox = w * .64, oy = h * 1.08, col = (i) => s.rb ? hsl(i * 28 + t * 50, .6) : (i % 2 ? s.A : s.B);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    let g = ctx.createRadialGradient(ox, oy, 0, ox, oy, w * .75); g.addColorStop(0, rgba(s.rb ? hsl(t * 50, .35) : s.A, .9)); g.addColorStop(.45, rgba(s.D, 1)); g.addColorStop(1, '#030205'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    const maxR = Math.hypot(w * .64, h * 1.08), wave = (t * 45 * k) % (maxR + 40 * k), N = Math.ceil(maxR / (24 * k));
    // rayons de l'éventail
    for (let j = 0; j <= 8; j++) { const a = Math.PI + j / 8 * Math.PI; ctx.strokeStyle = rgba(col(j), .05); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(a) * maxR, oy + Math.sin(a) * maxR); ctx.stroke(); }
    // arcs concentriques + vague de lumière
    for (let i = 1; i <= N; i++) { const r = i * 24 * k, e = Math.exp(-Math.pow((r - wave) / (34 * k), 2)), c = col(i);
      ctx.strokeStyle = rgba(c, .1 + .5 * e); ctx.lineWidth = (i % 3 === 0 ? 2 : 1) * (1 + e); if (e > .2) { ctx.shadowColor = rgba(c, 1); ctx.shadowBlur = 10 * e; }
      ctx.beginPath(); ctx.arc(ox, oy, r, Math.PI, 2 * Math.PI); ctx.stroke(); ctx.shadowBlur = 0;
      if (e > .15) for (let j = 1; j < 12; j += 2) { const a = Math.PI + j / 12 * Math.PI; ctx.fillStyle = rgba(c, e); ctx.beginPath(); ctx.arc(ox + Math.cos(a) * r, oy + Math.sin(a) * r, 1.8 * k, 0, 6.28); ctx.fill(); } }
    // onde continue et douce
    { const fade = Math.min(1, wave / (30 * k)) * Math.max(0, 1 - wave / (maxR + 40 * k)), wc = s.rb ? hsl(t * 50 + 40, .6) : s.B, r0 = Math.max(0, wave - 34 * k);
      g = ctx.createRadialGradient(ox, oy, r0, ox, oy, wave + 34 * k); g.addColorStop(0, rgba(wc, 0)); g.addColorStop(.5, rgba(wc, .32 * fade)); g.addColorStop(1, rgba(wc, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = rgba(wc, .85 * fade); ctx.lineWidth = 1.6; ctx.shadowColor = rgba(wc, 1); ctx.shadowBlur = 12 * k; ctx.beginPath(); ctx.arc(ox, oy, Math.max(0, wave), Math.PI, 2 * Math.PI); ctx.stroke(); ctx.shadowBlur = 0; }
    // reflet qui balaie
    const sx = ((t * .22) % 1.6 - .3) * w; g = ctx.createLinearGradient(sx - 60 * k, 0, sx + 60 * k, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // éclats de joyau
    for (const p of s.G) { const v = Math.max(0, Math.sin(p.p + t * p.s)); if (v < .05) continue; glint(ctx, p.x * w, p.y * h, (2.5 + 4.5 * v) * p.z * k, s.rb ? hsl(p.p * 60 + t * 50, .6) : s.B, v); }
    ctx.globalCompositeOperation = 'source-over';
    // cadre art déco
    ctx.strokeStyle = rgba(s.rb ? hsl(t * 50, .7) : s.B, .55); ctx.lineWidth = 1; ctx.strokeRect(4.5, 4.5, w - 9, h - 9);
    ctx.strokeStyle = rgba(s.rb ? hsl(t * 50 + 120, .7) : s.A, .35); ctx.strokeRect(7.5, 7.5, w - 15, h - 15);
  }
  let T = 0, last = performance.now();
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
    if (!document.hidden) {
      const vh = innerHeight;
      document.querySelectorAll('canvas.fx-sun, canvas.fx-aurora, canvas.fx-deco, canvas.fx-gloire').forEach((cv) => { try {
        const r = cv.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh || !r.width) return;
        if (cv.classList.contains('fx-gloire')) { const d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, hh = cv.clientHeight; if (!w || !hh) return;
          if (cv.width !== Math.round(w * d) || cv.height !== Math.round(hh * d)) { cv.width = Math.round(w * d); cv.height = Math.round(hh * d); }
          const c = cv.getContext('2d'), cls = cv.parentElement.className, P = cls.includes('blanche') ? GLOIRE.blanche : cls.includes('ciel') ? GLOIRE.ciel : GLOIRE.or;
          c.setTransform(d, 0, 0, d, 0, 0); c.globalCompositeOperation = 'source-over'; gloire(c, w, hh, (RM ? 0 : T) + 20, P); c.globalCompositeOperation = 'source-over'; return; }
        if (cv.classList.contains('fx-deco')) { drawD(cv, ST.get(cv) || initD(cv), RM ? 0 : T); return; }
        if (cv.classList.contains('fx-aurora')) { drawA(cv, ST.get(cv) || initA(cv), RM ? 0 : T); return; }
        const s = ST.get(cv) || init(cv);
        if (!RM) for (const p of s.P) p.a += dt * 60 * .8 / Math.pow(p.r, 1.05);
        draw(cv, s, T);
      } catch (e) { /* une bannière qui rate ne doit pas arrêter les autres */ } });
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
