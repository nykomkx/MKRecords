/* Sons du site, fabriqués directement par le navigateur (aucun fichier à télécharger).
   Doux et courts, façon menu de console (Nicolas, 2026-12-05). Page de test des versions :
   https://claude.ai/artifact/Avv6wcizw8SqWw9e9uJcXd — les choix de Nicolas sont dans CHOICE. */
/** Version choisie pour chaque son (0 = A, 1 = B, 2 = C sur la page de test). */
const CHOICE = { tab: 1, open: 1, coins: 2, buy: 1, banner: 1, title: 0, remove: 0, nope: 0, post: 0, medal: 2, exploit: 1 };
const KEY = 'mk-son';
const VOLUME = 0.3;
export function soundOn() {
    try {
        return localStorage.getItem(KEY) !== 'off';
    }
    catch {
        return true;
    }
}
export function setSoundOn(on) {
    try {
        localStorage.setItem(KEY, on ? 'on' : 'off');
    }
    catch {
        /* navigateur sans stockage : tant pis */
    }
}
let ctx = null;
let master = null;
function ac() {
    if (!ctx) {
        const C = window.AudioContext ?? window.webkitAudioContext;
        if (!C)
            return null;
        ctx = new C();
        master = ctx.createGain();
        master.gain.value = VOLUME;
        master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended')
        void ctx.resume();
    return ctx;
}
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
function tone({ f, t = 0, d = 0.12, type = 'sine', g = 0.3, a = 0.004, f2, lp = 6000 }) {
    const c = ac();
    if (!c || !master)
        return;
    const t0 = c.currentTime + 0.02 + t;
    const o = c.createOscillator();
    const v = c.createGain();
    const fl = c.createBiquadFilter();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (f2)
        o.frequency.exponentialRampToValueAtTime(f2, t0 + d * 0.8);
    fl.type = 'lowpass';
    fl.frequency.value = lp;
    v.gain.setValueAtTime(0, t0);
    v.gain.linearRampToValueAtTime(g, t0 + a);
    v.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(fl);
    fl.connect(v);
    v.connect(master);
    o.start(t0);
    o.stop(t0 + d + 0.05);
}
function bell(f, t = 0, d = 0.5, g = 0.22) {
    tone({ f, t, d, g });
    tone({ f: f * 2.01, t, d: d * 0.45, g: g * 0.22 });
    tone({ f: f * 3.02, t, d: d * 0.25, g: g * 0.08 });
}
function noise({ t = 0, d = 0.2, g = 0.15, from = 800, to = 4000, q = 1.2 }) {
    const c = ac();
    if (!c || !master)
        return;
    const t0 = c.currentTime + 0.02 + t;
    const len = Math.ceil(c.sampleRate * (d + 0.05));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const x = buf.getChannelData(0);
    for (let i = 0; i < len; i++)
        x[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource();
    const bp = c.createBiquadFilter();
    const v = c.createGain();
    s.buffer = buf;
    bp.type = 'bandpass';
    bp.Q.value = q;
    bp.frequency.setValueAtTime(from, t0);
    bp.frequency.exponentialRampToValueAtTime(to, t0 + d);
    v.gain.setValueAtTime(0, t0);
    v.gain.linearRampToValueAtTime(g, t0 + d * 0.35);
    v.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    s.connect(bp);
    bp.connect(v);
    v.connect(master);
    s.start(t0);
    s.stop(t0 + d + 0.05);
}
const SOUNDS = {
    tab: [
        () => tone({ f: 1250, f2: 850, d: 0.06, g: 0.16 }),
        () => tone({ f: 520, f2: 1050, d: 0.075, g: 0.14 }),
        () => tone({ f: 1900, d: 0.03, type: 'triangle', g: 0.12, lp: 3200 }),
    ],
    open: [
        () => { noise({ d: 0.16, g: 0.06, from: 600, to: 2400 }); tone({ f: 500, f2: 780, d: 0.16, g: 0.1 }); },
        () => { tone({ f: NOTE(76), d: 0.12, type: 'triangle', g: 0.12, lp: 2500 }); tone({ f: NOTE(81), t: 0.07, d: 0.16, type: 'triangle', g: 0.12, lp: 2500 }); },
        () => tone({ f: 300, f2: 900, d: 0.09, g: 0.18 }),
    ],
    coins: [
        () => [88, 91, 95, 93, 100].forEach((n, i) => bell(NOTE(n), i * 0.055, 0.35, 0.14)),
        () => { bell(NOTE(84), 0, 0.25, 0.2); bell(NOTE(91), 0.085, 0.7, 0.2); },
        () => [84, 88, 91, 96].forEach((n, i) => bell(NOTE(n), i * 0.075, i === 3 ? 1 : 0.4, 0.17)),
    ],
    buy: [
        () => { noise({ d: 0.08, g: 0.05, from: 3000, to: 6000, q: 0.8 }); bell(NOTE(79), 0.04, 0.3, 0.18); bell(NOTE(84), 0.13, 0.7, 0.2); },
        () => { [72, 76, 79].forEach((n) => tone({ f: NOTE(n), d: 0.7, a: 0.02, g: 0.09 })); bell(NOTE(96), 0.14, 0.6, 0.08); },
        () => { tone({ f: 500, f2: 1500, d: 0.16, g: 0.1 }); bell(NOTE(88), 0.13, 0.8, 0.18); bell(NOTE(95), 0.2, 0.7, 0.08); },
    ],
    banner: [
        () => { noise({ d: 0.28, g: 0.09, from: 700, to: 5000 }); bell(NOTE(91), 0.2, 0.7, 0.14); },
        () => { tone({ f: 220, f2: 150, d: 0.12, type: 'triangle', g: 0.22, lp: 900 }); bell(NOTE(88), 0.05, 0.6, 0.15); },
        () => [79, 83, 86, 91].forEach((n, i) => bell(NOTE(n), i * 0.045, i === 3 ? 0.8 : 0.25, 0.13)),
    ],
    title: [
        () => { tone({ f: NOTE(81), d: 0.45, a: 0.015, g: 0.12 }); tone({ f: NOTE(88), d: 0.45, a: 0.015, g: 0.08 }); },
        () => { tone({ f: 330, d: 0.07, type: 'triangle', g: 0.2, lp: 1200 }); bell(NOTE(88), 0.04, 0.5, 0.14); },
        () => { bell(NOTE(86), 0, 0.3, 0.16); bell(NOTE(93), 0.065, 0.7, 0.16); },
    ],
    remove: [
        () => tone({ f: 900, f2: 560, d: 0.11, g: 0.13 }),
        () => { tone({ f: NOTE(79), d: 0.1, type: 'triangle', g: 0.11, lp: 2200 }); tone({ f: NOTE(74), t: 0.07, d: 0.16, type: 'triangle', g: 0.11, lp: 2200 }); },
        () => tone({ f: 1000, f2: 480, d: 0.07, type: 'triangle', g: 0.12, lp: 2600 }),
    ],
    nope: [
        () => { tone({ f: NOTE(64), d: 0.1, type: 'triangle', g: 0.13, lp: 1400 }); tone({ f: NOTE(60), t: 0.09, d: 0.16, type: 'triangle', g: 0.13, lp: 1400 }); },
        () => { tone({ f: 300, d: 0.06, g: 0.15 }); tone({ f: 300, t: 0.1, d: 0.08, g: 0.15 }); },
        () => tone({ f: 190, f2: 150, d: 0.09, type: 'triangle', g: 0.22, lp: 800 }),
    ],
    post: [
        () => { noise({ d: 0.18, g: 0.05, from: 500, to: 3000 }); tone({ f: 420, f2: 980, d: 0.18, g: 0.1 }); bell(NOTE(84), 0.15, 0.4, 0.12); },
        () => { tone({ f: NOTE(76), d: 0.12, type: 'triangle', g: 0.13, lp: 2600 }); tone({ f: NOTE(83), t: 0.08, d: 0.25, type: 'triangle', g: 0.13, lp: 2600 }); },
        () => { noise({ d: 0.22, g: 0.08, from: 400, to: 6000, q: 0.9 }); tone({ f: 1600, t: 0.18, d: 0.04, type: 'triangle', g: 0.1, lp: 3500 }); },
    ],
    medal: [
        () => { tone({ f: NOTE(67), d: 0.6, a: 0.01, g: 0.08 }); bell(NOTE(86), 0, 0.5, 0.15); bell(NOTE(91), 0.1, 1, 0.17); },
        () => [91, 88, 93].forEach((n, i) => bell(NOTE(n), i * 0.09, i === 2 ? 1 : 0.35, 0.15)),
        () => { bell(NOTE(96), 0, 1.3, 0.12); bell(NOTE(103), 0.05, 1.1, 0.06); tone({ f: NOTE(84), d: 0.9, a: 0.02, g: 0.05 }); },
    ],
    exploit: [
        () => { [79, 84, 88, 91, 96].forEach((n, i) => bell(NOTE(n), i * 0.07, i === 4 ? 1.2 : 0.35, 0.14)); tone({ f: NOTE(72), t: 0.28, d: 1, a: 0.05, g: 0.06 }); },
        () => { [72, 76, 79, 84].forEach((n) => tone({ f: NOTE(n), d: 1.1, a: 0.03, g: 0.06 })); [96, 100, 103].forEach((n, i) => bell(NOTE(n), 0.12 + i * 0.06, 0.6, 0.07)); },
        () => { tone({ f: 700, f2: 2400, d: 0.3, g: 0.06 }); noise({ d: 0.3, g: 0.04, from: 2000, to: 8000, q: 0.7 }); bell(NOTE(91), 0.26, 0.5, 0.15); bell(NOTE(98), 0.36, 1.1, 0.14); },
    ],
};
/** Joue un son du site (rien si le joueur a coupé le son dans Paramètres). */
export function play(id) {
    if (!soundOn())
        return;
    try {
        SOUNDS[id][CHOICE[id]]();
    }
    catch {
        /* jamais bloquant */
    }
}
