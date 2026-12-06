import React from 'react'
import ReactDOM from 'react-dom/client'
import { useEffect } from 'react'
import { HashRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { NotFound, UrlBug } from './components/Secrets'
import Layout from './components/Layout'
import { SessionProvider, WalletProvider } from './components/common'
import Home from './pages/Home'
import Ranking from './pages/Ranking'
import Courses from './pages/Courses'
import CoursePage from './pages/CoursePage'
import Submit from './pages/Submit'
import Player from './pages/Player'
import Login from './pages/Login'
import ProfileForm from './pages/ProfileForm'
import Moderation from './pages/Moderation'
import Rules from './pages/Rules'
import Shop from './pages/Shop'
import Collection from './pages/Collection'
import './banners.css'
import './styles.css'
import './cosmetics.css'
import { api } from './lib/api'
import { setWorldRecords } from './lib/medals'

// Retour de Discord ou du lien e-mail : la connexion arrive dans l'adresse (#access_token=…),
// là où le site range aussi ses pages. On affiche l'accueil pendant que Supabase lit la connexion,
// puis on remet l'adresse propre (sinon « Page introuvable », vu sur téléphone).
// Exploit secret « URLbug » (Nicolas, 2026-12-05) : taper mkrecords.fr/urlbug mène à la page cachée.
if (/^\/urlbug\/?$/i.test(window.location.pathname)) window.history.replaceState(null, '', '/#/urlbug')

const AUTH_IN_URL = /(^|[#&/])(access_token|refresh_token|error_description|error_code)=/
function CatchAll() {
  const loc = useLocation()
  const navigate = useNavigate()
  const authReturn = AUTH_IN_URL.test(loc.pathname + loc.hash)
  useEffect(() => {
    if (!authReturn) return
    let live = true
    api.getSession().catch(() => null).finally(() => { if (live) navigate('/', { replace: true }) })
    return () => { live = false }
  }, [authReturn, navigate])
  return authReturn ? <Home /> : <NotFound />
}

const render = () => ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <SessionProvider>
      <WalletProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="classement" element={<Ranking />} />
            <Route path="circuits" element={<Courses />} />
            <Route path="circuit/:id" element={<CoursePage />} />
            <Route path="poster" element={<Submit />} />
            <Route path="joueur/:id" element={<Player />} />
            <Route path="connexion" element={<Login />} />
            <Route path="bienvenue" element={<ProfileForm />} />
            <Route path="mon-profil" element={<ProfileForm />} />
            <Route path="moderation" element={<Moderation />} />
            <Route path="regles" element={<Rules />} />
            <Route path="boutique" element={<Shop />} />
            <Route path="collection" element={<Collection />} />
            <Route path="urlbug" element={<UrlBug />} />
            <Route path="*" element={<CatchAll />} />
          </Route>
        </Routes>
      </HashRouter>
      </WalletProvider>
    </SessionProvider>
  </React.StrictMode>,
)

// Records du monde à jour (mis à jour chaque nuit dans la base) avant d'afficher le site, pour que le Diamant
// soit le même partout. Si la base tarde (plus de 2 s) ou ne répond pas, on garde les records écrits dans le code.
async function loadWorldRecords() {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  if (!url || !key) return
  try {
    const get = (path: string) => fetch(`${url}/rest/v1/${path}`, { headers: { apikey: key }, signal: AbortSignal.timeout(2000) })
      .then((r) => (r.ok ? r.json() : []))
    const [rows, history] = await Promise.all([get('courses?select=id,wr_ms'), get('wr_history?select=course_id,wr_ms,valid_from').catch(() => [])])
    setWorldRecords(rows, history)
  } catch { /* on garde les records du code */ }
}
loadWorldRecords().finally(render)
