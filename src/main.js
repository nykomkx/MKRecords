import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React from 'react';
import ReactDOM from 'react-dom/client';
import { useEffect } from 'react';
import { HashRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { NotFound, UrlBug } from './components/Secrets';
import Layout from './components/Layout';
import { SessionProvider, WalletProvider } from './components/common';
import Home from './pages/Home';
import Ranking from './pages/Ranking';
import Courses from './pages/Courses';
import CoursePage from './pages/CoursePage';
import Submit from './pages/Submit';
import Player from './pages/Player';
import Login from './pages/Login';
import ProfileForm from './pages/ProfileForm';
import Moderation from './pages/Moderation';
import Rules from './pages/Rules';
import Shop from './pages/Shop';
import Collection from './pages/Collection';
import './banners.css';
import './styles.css';
import { api } from './lib/api';
// Retour de Discord ou du lien e-mail : la connexion arrive dans l'adresse (#access_token=…),
// là où le site range aussi ses pages. On affiche l'accueil pendant que Supabase lit la connexion,
// puis on remet l'adresse propre (sinon « Page introuvable », vu sur téléphone).
// Exploit secret « URLbug » (Nicolas, 2026-12-05) : taper mkrecords.fr/urlbug mène à la page cachée.
if (/^\/urlbug\/?$/i.test(window.location.pathname))
    window.history.replaceState(null, '', '/#/urlbug');
const AUTH_IN_URL = /(^|[#&/])(access_token|refresh_token|error_description|error_code)=/;
function CatchAll() {
    const loc = useLocation();
    const navigate = useNavigate();
    const authReturn = AUTH_IN_URL.test(loc.pathname + loc.hash);
    useEffect(() => {
        if (!authReturn)
            return;
        let live = true;
        api.getSession().catch(() => null).finally(() => { if (live)
            navigate('/', { replace: true }); });
        return () => { live = false; };
    }, [authReturn, navigate]);
    return authReturn ? _jsx(Home, {}) : _jsx(NotFound, {});
}
const render = () => ReactDOM.createRoot(document.getElementById('root')).render(_jsx(React.StrictMode, { children: _jsx(SessionProvider, { children: _jsx(WalletProvider, { children: _jsx(HashRouter, { children: _jsx(Routes, { children: _jsxs(Route, { element: _jsx(Layout, {}), children: [_jsx(Route, { index: true, element: _jsx(Home, {}) }), _jsx(Route, { path: "classement", element: _jsx(Ranking, {}) }), _jsx(Route, { path: "circuits", element: _jsx(Courses, {}) }), _jsx(Route, { path: "circuit/:id", element: _jsx(CoursePage, {}) }), _jsx(Route, { path: "poster", element: _jsx(Submit, {}) }), _jsx(Route, { path: "joueur/:id", element: _jsx(Player, {}) }), _jsx(Route, { path: "connexion", element: _jsx(Login, {}) }), _jsx(Route, { path: "bienvenue", element: _jsx(ProfileForm, {}) }), _jsx(Route, { path: "mon-profil", element: _jsx(ProfileForm, {}) }), _jsx(Route, { path: "moderation", element: _jsx(Moderation, {}) }), _jsx(Route, { path: "regles", element: _jsx(Rules, {}) }), _jsx(Route, { path: "boutique", element: _jsx(Shop, {}) }), _jsx(Route, { path: "collection", element: _jsx(Collection, {}) }), _jsx(Route, { path: "urlbug", element: _jsx(UrlBug, {}) }), _jsx(Route, { path: "*", element: _jsx(CatchAll, {}) })] }) }) }) }) }) }));
render();
