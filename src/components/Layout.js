import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { api } from '../lib/api';
import { Coin, useSession, useWallet } from './common';
import { LoyaltyChest, SoundToggle } from './Loyalty';
import { play } from '../lib/sound';
import { Champi, SecretsProvider, useLogoClicks } from './Secrets';
import { FeedbackButton, TesterWelcome } from './TestPhase';
import { useModerationCount, useProfileDot } from './Notifs';
import { TEST_PHASE } from '../lib/config';
export const YOUTUBE_URL = 'https://www.youtube.com/@NYKOMKX';
export const TWITCH_URL = 'https://www.twitch.tv/nykomkx';
export const DISCORD_URL = 'https://discord.gg/2F49pYzCfT';
export default function Layout() {
    return (_jsx(SecretsProvider, { children: _jsx(LayoutInner, {}) }));
}
function LayoutInner() {
    const logoClick = useLogoClicks();
    const { session } = useSession();
    const { wallet, refreshWallet } = useWallet();
    const loc = useLocation();
    const profileDot = useProfileDot(session, loc.pathname);
    const modCount = useModerationCount(session, loc.pathname);
    const close = () => { };
    // Vague lumineuse sur la pastille de profil après un achat (Nicolas, 2026-12-05).
    const [wave, setWave] = useState(0);
    useEffect(() => {
        let t;
        const on = () => {
            setWave((n) => n + 1);
            window.clearTimeout(t);
            t = window.setTimeout(() => setWave(0), 4200);
        };
        window.addEventListener('mk-profile-wave', on);
        return () => { window.removeEventListener('mk-profile-wave', on); window.clearTimeout(t); };
    }, []);
    // Le solde peut changer ailleurs (temps validé, vidéo vérifiée) : on le relit à chaque page.
    useEffect(() => {
        void refreshWallet();
    }, [loc.pathname, refreshWallet]);
    // Petit son doux en touchant un lien du menu ou un onglet (Nicolas, 2026-12-05).
    useEffect(() => {
        const onClick = (e) => {
            const el = e.target.closest('.nav a, [role="tab"]');
            if (el && el.getAttribute('aria-selected') !== 'true' && !el.classList.contains('active'))
                play('tab');
        };
        document.addEventListener('click', onClick);
        return () => document.removeEventListener('click', onClick);
    }, []);
    // Finitions « pro » (2026-12-05) : dans l'aperçu, un interrupteur Avant / Après pour comparer.
    const [pro, setPro] = useState(true);
    useEffect(() => { document.documentElement.classList.toggle('pro', pro); }, [pro]);
    return (_jsxs("div", { className: "app", children: [api.mode === 'demo' && (_jsxs("div", { className: "demo-banner", children: ["Aper\u00E7u avec de faux joueurs : rien n'est enregistr\u00E9.", _jsxs("span", { className: "ba-switch", role: "group", "aria-label": "Comparer le design", children: [_jsx("button", { type: "button", "aria-pressed": !pro, onClick: () => setPro(false), children: "Avant" }), _jsx("button", { type: "button", "aria-pressed": pro, onClick: () => setPro(true), children: "Apr\u00E8s" })] })] })), api.mode !== 'demo' && TEST_PHASE && (_jsx("div", { className: "demo-banner test-banner", children: "Phase de test : tout sera remis \u00E0 z\u00E9ro \u00E0 l\u2019ouverture officielle." })), _jsx("header", { className: "topbar", children: _jsxs("div", { className: "wrap topbar-inner", children: [_jsx(Link, { to: "/", className: "logo", onClick: () => { close(); logoClick(); }, children: _jsxs("span", { className: "logo-word", children: [_jsx("span", { className: "logo-mkb", children: _jsx("span", { children: "MK" }) }), _jsx("i", { children: "RECORDS" })] }) }), _jsxs("nav", { className: "nav", children: [_jsxs(NavLink, { to: "/classement", onClick: close, children: [_jsx(NavIcon, { d: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" }), "Classements"] }), _jsxs(NavLink, { to: "/circuits", onClick: close, children: [_jsx(NavIcon, { d: "M5 21V4M5 4h13l-3 4 3 4H5" }), "Circuits"] }), _jsxs(Link, { to: "/poster", className: "btn btn-primary nav-cta", onClick: close, children: [_jsx(NavIcon, { d: "M12 5v14M5 12h14" }), _jsx("span", { className: "cta-long", children: "Poster un temps" }), _jsx("span", { className: "cta-short", children: "Poster" })] }), _jsxs(NavLink, { to: "/boutique", onClick: close, children: [_jsx(NavIcon, { d: "M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2" }), "Boutique"] }), _jsxs(NavLink, { to: "/regles", onClick: close, children: [_jsx(NavIcon, { d: "M6 4h9l3 3v13H6zM9 10h6M9 14h6" }), "R\u00E8gles"] }), (session?.profile?.isAdmin || session?.profile?.isModerator) && _jsxs(NavLink, { to: "/moderation", onClick: close, children: [_jsx(NavIcon, { d: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" }), "Mod\u00E9ration", modCount > 0 && _jsx("span", { className: "notif-dot notif-count", "aria-label": `${modCount} à vérifier`, children: modCount > 99 ? '99+' : modCount })] })] }), _jsxs("div", { className: "nav-me", children: [session?.profile ? (
                                /* Pseudo en pastille « Mon profil » : on voit que c'est là qu'on personnalise son profil (Nicolas, 2026-12-04). */
                                _jsxs(Link, { to: `/joueur/${session.profile.id}`, className: `me me-pill${wave ? ' wave' : ''}`, onClick: close, title: profileDot ? 'Nouveau sur ton profil !' : 'Mon profil : bannière, titre, exploits', children: [profileDot && _jsx("span", { className: "notif-dot", "aria-label": "Nouveau" }), session.profile.avatarUrl
                                            ? _jsx("img", { className: "me-avatar", src: session.profile.avatarUrl, alt: "", referrerPolicy: "no-referrer" })
                                            : _jsx("span", { className: "me-initial", "aria-hidden": true, children: session.profile.pseudo.slice(0, 1).toUpperCase() }), _jsxs("span", { className: "me-text", children: [_jsx(FitName, { text: session.profile.pseudo }), _jsx("small", { className: "me-sub", children: "Mon profil" })] })] }, wave ? 'w' + wave : 'me')) : session ? (_jsx(Link, { to: "/bienvenue", className: "me", onClick: close, children: "Terminer l'inscription" })) : (_jsx(Link, { to: "/connexion", className: "me", onClick: close, children: "Connexion" })), wallet && (_jsxs(Link, { to: "/boutique", className: "wallet-pill", onClick: close, title: `${wallet.coins.toLocaleString('fr-FR')} jetons : dépense-les en boutique`, children: [_jsx(Coin, {}), " ", _jsx("span", { className: "wnum", children: shortCoins(wallet.coins) })] })), session?.profile && _jsx(LoyaltyChest, {}), _jsx(SoundToggle, {})] })] }) }), _jsxs("main", { className: "wrap main", children: [session?.profile?.pseudoMustChange && (_jsxs("p", { className: "notice error pseudo-notice", children: ["Ton pseudo a \u00E9t\u00E9 jug\u00E9 inappropri\u00E9 par la mod\u00E9ration. ", _jsx(Link, { to: "/mon-profil", children: "Choisis-en un nouveau" }), "."] })), _jsx(Outlet, {})] }), _jsx("footer", { className: "footer", children: _jsxs("div", { className: "wrap footer-inner", children: [_jsxs("div", { className: "support", children: [_jsxs("span", { className: "support-title", children: ["Envie de soutenir MKRecords ? ", _jsx(Champi, { spot: "pied" })] }), _jsxs("span", { className: "support-text", children: ["MKRecords est gratuit. Si tu souhaites soutenir le projet, tu peux t\u2019abonner ou faire un coucou sur mes r\u00E9seaux\u00A0! ", _jsx("b", { className: "sign", children: "Nyko" })] }), _jsxs("span", { className: "support-links", children: [_jsx("a", { href: YOUTUBE_URL, target: "_blank", rel: "noreferrer", className: "pill yt", children: "YouTube" }), _jsx("a", { href: TWITCH_URL, target: "_blank", rel: "noreferrer", className: "pill tw", children: "Twitch" }), _jsx("a", { href: DISCORD_URL, target: "_blank", rel: "noreferrer", className: "pill dc", children: "Discord" })] })] }), _jsx("p", { className: "legal", children: "MK Records est un projet de fans, non affili\u00E9 \u00E0 Nintendo. Mario Kart est une marque de Nintendo. Aucun achat, aucun argent r\u00E9el : tout se gagne en jouant." })] }) }), TEST_PHASE && _jsx(FeedbackButton, {}), TEST_PHASE && _jsx(TesterWelcome, {})] }));
}
/** Petite icône des liens du haut (visible seulement sur téléphone). */
function NavIcon({ d }) {
    return _jsx("svg", { className: "nav-ico", viewBox: "0 0 24 24", "aria-hidden": true, children: _jsx("path", { d: d }) });
}
/** Jetons en court dans la barre du haut, 3 chiffres au plus (Nicolas, 2026-12-05) : 900, 9,8K, 49K, 1,2M.
 *  Toujours arrondi vers le bas (on n'affiche jamais plus que ce qu'on a). Le nombre exact est dans la bulle et en boutique. */
export function shortCoins(n) {
    const fmt = (v, unit) => {
        const d = v < 10 ? Math.floor(v * 10) / 10 : Math.floor(v);
        return `${d.toLocaleString('fr-FR')}${unit}`;
    };
    if (n < 1000)
        return String(n);
    if (n < 1000000)
        return fmt(n / 1000, 'K');
    return fmt(n / 1000000, 'M');
}
/** Pseudo de la barre du haut (Nicolas, 2026-12-05) : s'il ne tient pas, on garde le plus de lettres possible
 *  et les dernières s'effacent en fondu (choix de Nicolas, plutôt que « … »). */
function FitName({ text }) {
    const ref = useRef(null);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el)
            return;
        const box = el.parentElement ?? el;
        const fit = () => el.classList.toggle('cut', el.scrollWidth > el.clientWidth + 1 || box.scrollWidth > box.clientWidth + 1);
        fit();
        // La place change quand le porte-monnaie ou le coffre apparaissent, ou quand la police finit de charger.
        const bar = el.closest('.nav-me');
        const mo = new MutationObserver(fit);
        if (bar)
            mo.observe(bar, { childList: true });
        void document.fonts?.ready.then(fit);
        window.addEventListener('resize', fit);
        return () => { mo.disconnect(); window.removeEventListener('resize', fit); };
    }, [text]);
    return _jsx("span", { ref: ref, className: "me-name", title: text, children: text });
}
