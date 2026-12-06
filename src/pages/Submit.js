import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Loading, useSession, useWallet } from '../components/common';
import { api } from '../lib/api';
import { COURSE_BY_ID, COURSES, pickerGroups } from '../lib/courses';
import { compressSource, loadImage } from '../lib/image';
import { warpScreen } from '../lib/screenCrop';
import { CropEditor } from '../components/CropEditor';
import { matchesPhoto, readTimes } from '../lib/readTimes';
import { coinLines, isRecord, MEDAL_SHADES, medalFor, PHOTO_COINS, VIDEO_COINS } from '../lib/medals';
import { formatTime, formatTimeInput, parseTime, PROOF_RANK } from '../lib/rules';
import { Champi } from '../components/Secrets';
import { ProofExample } from '../components/ProofExample';
import { play } from '../lib/sound';
const nf = (n) => n.toLocaleString('fr-FR');
const BY_NAME = [...COURSES].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
function MedalBall({ medal, big = false, rank }) {
    const [a, b, c] = MEDAL_SHADES[medal.id];
    return (_jsx("span", { className: big ? 'medal-big' : 'medal-ball', style: { background: `radial-gradient(circle at 35% 30%, ${a}, ${b} 58%, ${c})`, '--glow': b }, "aria-hidden": true, children: rank ? _jsxs("span", { className: "medal-rank", style: { fontSize: rank >= 100 ? 42 : rank >= 10 ? 54 : undefined }, children: [_jsx("small", { children: "n\u00B0" }), rank] }) : '★' }));
}
export default function Submit() {
    const { session, loading, refresh } = useSession();
    const { wallet, refreshWallet } = useWallet();
    const [params] = useSearchParams();
    const groups = useMemo(() => pickerGroups(), []);
    const [courseId, setCourseId] = useState(params.get('circuit') ?? '');
    const [groupIdx, setGroupIdx] = useState(() => Math.max(0, groups.findIndex((g) => g.courses.some((c) => c.id === courseId))));
    const [timeText, setTimeText] = useState('');
    const [photo, setPhoto] = useState(null);
    const [photoUrl, setPhotoUrl] = useState(null);
    const [photoBusy, setPhotoBusy] = useState(false);
    const [photoTimes, setPhotoTimes] = useState(null); // temps lus sur la photo
    const [reading, setReading] = useState(false);
    const readPromise = useRef(null);
    const [waitRead, setWaitRead] = useState(false);
    const [mismatchOk, setMismatchOk] = useState(false);
    const readId = useRef(0);
    const [cropping, setCropping] = useState(null);
    const [videoUrl, setVideoUrl] = useState('');
    const [rank, setRank] = useState(null);
    const [myBest, setMyBest] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const [win, setWin] = useState(null);
    const cupsRef = useRef(null);
    const timeMs = parseTime(timeText);
    useEffect(() => setMismatchOk(false), [timeMs]);
    const me = session?.profile?.id;
    // Mon meilleur temps actuel sur ce circuit (pour ne donner les jetons d'une médaille qu'une fois).
    useEffect(() => {
        setMyBest(null);
        if (!courseId || !me)
            return;
        api.getCourseLeaderboard(courseId).then((list) => setMyBest(list.find((e) => e.playerId === me)?.timeMs ?? null)).catch(() => { });
    }, [courseId, me]);
    useEffect(() => {
        setRank(null);
        if (!courseId || !timeMs)
            return;
        const t = setTimeout(() => api.previewRank(courseId, timeMs).then(setRank).catch(() => { }), 250);
        return () => clearTimeout(t);
    }, [courseId, timeMs]);
    if (loading)
        return _jsx(Loading, {});
    if (!session)
        return _jsx(Navigate, { to: "/connexion", replace: true });
    if (!session.profile)
        return _jsx(Navigate, { to: "/bienvenue", replace: true });
    const group = groups[groupIdx];
    const needsProof = rank !== null && rank <= PROOF_RANK;
    const medal = courseId && timeMs ? medalFor(courseId, timeMs) : null;
    const before = myBest !== null && courseId ? medalFor(courseId, myBest) : null;
    const notBetter = myBest !== null && timeMs !== null && timeMs >= myBest;
    const lines = medal ? coinLines(medal, before, wallet?.paidToday ?? 0, !!photo && !videoUrl.trim()) : [];
    const total = lines.reduce((a, l) => a + l[1], 0);
    function chooseCourse(id) {
        setCourseId(id);
        const gi = groups.findIndex((g) => g.courses.some((c) => c.id === id));
        if (gi >= 0 && !groups[gi].courses.some((c) => c.id === courseId))
            setGroupIdx(gi);
    }
    async function onPhoto(file) {
        setError(null);
        if (!file)
            return;
        if (!file.type.startsWith('image/'))
            return setError("Ce fichier n'est pas une image.");
        setPhotoBusy(true);
        try {
            const img = await loadImage(file);
            setCropping({ img, url: URL.createObjectURL(file) });
        }
        catch {
            setError('Impossible d’ouvrir cette photo.');
        }
        finally {
            setPhotoBusy(false);
        }
    }
    async function onCropped(q) {
        if (!cropping)
            return;
        const { img, url } = cropping;
        setCropping(null);
        setPhotoBusy(true);
        try {
            // Laisse l'écran se mettre à jour avant le calcul.
            await new Promise((r) => setTimeout(r, 30));
            const blob = await compressSource(q ? warpScreen(img, q) : img);
            setPhoto(blob);
            setPhotoUrl(URL.createObjectURL(blob));
            // Lecture des temps sur la photo, en arrière-plan.
            const id = ++readId.current;
            setPhotoTimes(null);
            setMismatchOk(false);
            setReading(true);
            const pr = readTimes(blob);
            readPromise.current = pr;
            void pr.then((t) => {
                if (readId.current !== id)
                    return;
                setPhotoTimes(t);
                setReading(false);
            });
        }
        catch (e) {
            setError(e.message);
        }
        finally {
            URL.revokeObjectURL(url);
            setPhotoBusy(false);
        }
    }
    function cancelCrop() {
        if (cropping)
            URL.revokeObjectURL(cropping.url);
        setCropping(null);
    }
    const photoMatch = photo ? matchesPhoto(photoTimes, timeMs) : null;
    async function onSubmit(e) {
        e.preventDefault();
        setError(null);
        if (!courseId)
            return setError('Choisis un circuit.');
        if (!timeMs)
            return setError('Écris ton temps comme sur l’écran du jeu, par exemple 1:52.384.');
        if (notBetter)
            return setError(`Ton meilleur temps ici est déjà ${formatTime(myBest)}. Seul un temps plus rapide compte.`);
        if (needsProof && !photo)
            return setError('Ce temps entre dans le top 10 : ajoute une photo de l’écran du circuit (menu du contre-la-montre).');
        const video = videoUrl.trim();
        if (video && !/^https:\/\//.test(video))
            return setError('Le lien vidéo doit commencer par https://');
        // La lecture de la photo n'est pas finie : on l'attend avant d'envoyer, sinon la vérification serait sautée.
        let match = photoMatch;
        if (photo && reading && readPromise.current && !mismatchOk) {
            setWaitRead(true);
            const t = await readPromise.current;
            setWaitRead(false);
            match = matchesPhoto(t, timeMs);
        }
        if (match === false && !mismatchOk)
            return setError('Attention : le temps ne correspond pas à la photo. Vérifie-le, ou touche « Envoyer quand même ».');
        setBusy(true);
        try {
            const result = await api.submitTime({ courseId, timeMs, photo, videoUrl: video || null });
            setWin({ result, timeMs, courseId, medal: medal, lines, video: !!video && (lines[0]?.[1] ?? 0) > 0, newMedal: !before || medal.pct < before.pct });
            await refresh();
            await refreshWallet();
        }
        catch (err) {
            setError(err.message);
        }
        finally {
            setBusy(false);
        }
    }
    function again() {
        setWin(null);
        setTimeText('');
        setPhoto(null);
        readId.current++;
        setPhotoTimes(null);
        setReading(false);
        setPhotoUrl(null);
        setVideoUrl('');
        setMyBest(win?.timeMs ?? null);
    }
    return (_jsxs("div", { className: "submit-page", children: [_jsxs("div", { className: "page-head", children: [_jsxs("h1", { children: ["Poster un temps ", _jsx(Champi, { spot: "poster" })] }), _jsx("p", { className: "lead", children: "Contre-la-montre, 150cc. Seul ton meilleur temps sur chaque circuit compte." })] }), _jsxs("form", { className: "submit-form", onSubmit: onSubmit, children: [_jsxs("section", { className: "card step", children: [_jsxs("div", { className: "step-label", children: [_jsx("b", { children: "1" }), " Circuit"] }), _jsxs("label", { className: "pick", children: [_jsx("span", { className: "sr-only", children: "Choisir le circuit dans la liste" }), _jsxs("select", { value: courseId, onChange: (e) => chooseCourse(e.target.value), children: [_jsx("option", { value: "", children: "Choisis un circuit (A \u00E0 Z)\u2026" }), BY_NAME.map((c) => (_jsx("option", { value: c.id, children: c.name }, c.id)))] })] }), _jsx("div", { className: "or", children: _jsx("span", { children: "ou par coupe" }) }), _jsx("div", { className: "cup-pills", ref: cupsRef, role: "group", "aria-label": "Coupes", children: groups.map((g, i) => (_jsxs("button", { type: "button", className: "cup-pill", style: { '--c': g.colors[0] }, "aria-pressed": i === groupIdx, onClick: (e) => { setGroupIdx(i); e.currentTarget.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }); }, children: [g.emoji, " ", g.short] }, g.name))) }), _jsx("div", { className: "tiles", children: group.courses.map((c) => (_jsxs("button", { type: "button", className: "tile", style: { '--c': group.colors[0], '--c2': group.colors[1] }, "aria-pressed": c.id === courseId, onClick: () => setCourseId(c.id), children: [_jsx("span", { className: "nm", children: c.name }), _jsx("span", { className: "ok", children: "\u2713" })] }, c.id))) })] }), _jsxs("section", { className: "card step", children: [_jsxs("label", { className: "step-label", htmlFor: "time", children: [_jsx("b", { children: "2" }), " Ton temps"] }), _jsx("input", { id: "time", className: "time-big", inputMode: "numeric", pattern: "[0-9:.]*", autoComplete: "off", maxLength: 8, placeholder: "1:52.384", value: timeText, onChange: (e) => setTimeText(formatTimeInput(e.target.value)) }), _jsx("p", { className: "hint", children: "Tape seulement les chiffres, par exemple 152384 pour 1:52.384. Les : et le . se mettent tout seuls." }), _jsx("div", { className: `live ${needsProof ? 'hot' : ''}`, "aria-live": "polite", children: !courseId ? (_jsx("div", { children: _jsx("strong", { children: "Choisis d\u2019abord un circuit" }) })) : !timeMs || !medal ? (_jsxs("div", { children: [_jsx("strong", { children: "\u00C9cris ton temps" }), _jsx("small", { children: "Par exemple 1:52.384" })] })) : notBetter ? (_jsxs("div", { children: [_jsx("strong", { children: "Pas mieux que ton record" }), _jsxs("small", { children: ["Ton meilleur temps ici : ", formatTime(myBest)] })] })) : (_jsxs(_Fragment, { children: [_jsx(MedalBall, { medal: medal }), _jsxs("div", { children: [_jsx("strong", { children: isRecord({ rank: rank ?? 0, courseId, timeMs }) ? 'Nouveau record de France !' : `Médaille ${medal.name}${rank ? ` · n°${rank}` : ''}` }), _jsx("small", { children: needsProof ? 'Top 10 : la photo est obligatoire.' : 'Publié tout de suite.' }), _jsxs("span", { className: "gain", children: [_jsx("span", { className: "coin" }), "+", nf(total), " jetons"] })] })] })) })] }), _jsxs("section", { className: "card step", children: [_jsxs("div", { className: "step-label", children: [_jsx("b", { children: "3" }), " Preuves ", needsProof ? _jsx("em", { className: "req", children: "photo obligatoire" }) : _jsx("em", { className: "opt", children: "photo facultative" }), " ", _jsxs("span", { className: "bonus", children: [_jsx("span", { className: "coin" }), "+", PHOTO_COINS, " jetons"] })] }), _jsxs("label", { className: "upload", children: [_jsx("input", { type: "file", accept: "image/*", onChange: (e) => { void onPhoto(e.target.files?.[0]); e.target.value = ''; } }), photoUrl ? _jsx("img", { src: photoUrl, alt: "Aper\u00E7u de ta photo" }) : _jsx("span", { children: photoBusy ? 'Préparation de la photo…' : '📷 Prendre ou choisir une photo de l’écran du circuit' })] }), cropping && _jsx(CropEditor, { img: cropping.img, url: cropping.url, onDone: onCropped, onCancel: cancelCrop }), _jsxs("p", { className: "hint", children: ["Une photo au t\u00E9l\u00E9phone suffit, tant que tout se lit bien.", photo && ` Photo réduite à ${Math.round(photo.size / 1024)} Ko.`] }), photo && reading && _jsx("p", { className: "photo-check wait", children: "Lecture du temps sur la photo\u2026" }), photoMatch === true && _jsx("p", { className: "photo-check ok", children: "\u2713 Le temps correspond \u00E0 la photo." }), photoMatch === false && (_jsxs("p", { className: "photo-check warn", children: ["\u26A0\uFE0F Attention : le temps tap\u00E9 (", formatTime(timeMs), ") ne correspond pas \u00E0 la photo.", mismatchOk ? ' Il sera envoyé quand même.' : ' Vérifie ton temps.', !mismatchOk && _jsx("button", { type: "button", className: "crop-cancel", onClick: () => { setMismatchOk(true); setError(null); }, children: "Envoyer quand m\u00EAme" })] })), _jsx(ProofExample, { compact: true }), _jsxs("label", { className: "video-label", htmlFor: "video", children: ["Lien vid\u00E9o ", _jsx("em", { className: "opt", children: "facultatif" }), " ", _jsxs("span", { className: "bonus", children: [_jsx("span", { className: "coin" }), "+", VIDEO_COINS, " jetons"] })] }), _jsx("input", { id: "video", type: "url", placeholder: "https://youtu.be/\u2026", value: videoUrl, onChange: (e) => setVideoUrl(e.target.value) }), _jsxs("p", { className: "hint", children: ["Le staff regarde chaque vid\u00E9o avant de la publier. Les ", VIDEO_COINS, " jetons arrivent une fois la vid\u00E9o valid\u00E9e, \u00E0 la place des ", PHOTO_COINS, " de la photo. Les preuves rapportent seulement quand le temps rapporte."] })] }), error && _jsx("p", { className: "notice error", children: error }), _jsx("button", { className: "btn btn-primary btn-lg send", disabled: busy || photoBusy || waitRead, children: waitRead ? 'Lecture de la photo…' : busy ? 'Envoi…' : 'Envoyer mon temps' })] }), win && _jsx(WinScreen, { win: win, onAgain: again })] }));
}
function WinScreen({ win, onAgain }) {
    const canvas = useRef(null);
    const again = useRef(null);
    const pending = win.result.status === 'pending';
    const record = isRecord({ rank: win.result.rank ?? 0, courseId: win.courseId, timeMs: win.timeMs });
    const total = win.lines.reduce((a, l) => a + l[1], 0);
    const [count, setCount] = useState(0);
    const course = COURSE_BY_ID[win.courseId];
    useEffect(() => {
        again.current?.focus();
        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const t0 = performance.now();
        let raf = 0;
        const tick = (now) => {
            const k = reduce ? 1 : Math.min(1, Math.max(0, (now - t0 - 700) / 1100));
            setCount(Math.round(total * (1 - Math.pow(1 - k, 3))));
            if (k < 1)
                raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        play(win.newMedal ? 'medal' : 'post');
        if (!reduce && canvas.current)
            confetti(canvas.current, record ? 260 : win.medal.id === 'cuivre' ? 40 : 150, MEDAL_SHADES[win.medal.id]);
        const onKey = (e) => e.key === 'Escape' && onAgain();
        document.addEventListener('keydown', onKey);
        return () => { cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); };
    }, []);
    return (_jsxs("div", { className: "win", role: "dialog", "aria-modal": "true", "aria-labelledby": "winTitle", children: [_jsx("canvas", { ref: canvas }), _jsxs("div", { className: "win-in", children: [_jsx("div", { className: "rays" }), _jsx(MedalBall, { medal: win.medal, big: true, rank: win.result.rank }), _jsx("h2", { id: "winTitle", children: pending ? 'Temps en vérification' : record ? 'Nouveau record de France !' : `Médaille ${win.medal.name} !` }), _jsxs("p", { className: "sub", children: [_jsx("span", { className: "mono", children: formatTime(win.timeMs) }), " sur ", course?.name] }), _jsxs("div", { className: "total", children: [_jsx("span", { className: "coin" }), "+", nf(count)] }), _jsxs("div", { className: "lines", children: [win.lines.map(([label, n]) => (_jsxs("div", { className: "line", children: [_jsx("span", { children: label }), _jsxs("span", { children: ["+", nf(n)] })] }, label))), pending && (_jsx("div", { className: "line wait", children: _jsx("span", { children: "Top 10 : ta photo va \u00EAtre v\u00E9rifi\u00E9e. Les jetons arrivent une fois le temps valid\u00E9." }) })), win.video && (_jsxs("div", { className: "line wait", children: [_jsx("span", { children: "Lien vid\u00E9o \u00B7 en v\u00E9rification par le staff" }), _jsxs("span", { children: ["+", VIDEO_COINS, " plus tard"] })] }))] }), _jsxs("div", { className: "acts", children: [_jsx("button", { ref: again, className: "p", onClick: onAgain, children: "Poster un autre temps" }), _jsx(Link, { className: "g", to: `/circuit/${win.courseId}`, children: "Voir le classement du circuit" })] })] })] }));
}
function confetti(cv, n, shades) {
    const ctx = cv.getContext('2d');
    if (!ctx)
        return;
    const d = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * d;
    cv.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const cols = [shades[1], shades[0], '#ff2e7e', '#2457ff', '#ffc41f', '#10b981'];
    const P = Array.from({ length: n }, () => ({ x: W / 2, y: H * 0.3, vx: (Math.random() - 0.5) * 13, vy: -Math.random() * 13 - 3, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3, s: 5 + Math.random() * 6, c: cols[(Math.random() * cols.length) | 0] }));
    let last = performance.now(), life = 0;
    const step = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000) * 60;
        last = now;
        life += dt;
        ctx.clearRect(0, 0, W, H);
        for (const p of P) {
            p.vy += 0.32 * dt;
            p.vx *= 0.99;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.r += p.vr * dt;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.r);
            ctx.fillStyle = p.c;
            ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
            ctx.restore();
        }
        if (life < 260 && cv.isConnected)
            requestAnimationFrame(step);
        else
            ctx.clearRect(0, 0, W, H);
    };
    requestAnimationFrame(step);
}
