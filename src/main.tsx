import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { NotFound } from './components/Secrets'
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
import { api } from './lib/api'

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
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </HashRouter>
      </WalletProvider>
    </SessionProvider>
  </React.StrictMode>,
)

// Retour de Discord ou du lien e-mail : la connexion arrive dans l'adresse (#access_token=…).
// Le site range ses pages après le # aussi : on laisse d'abord Supabase lire la connexion,
// puis on remet l'adresse sur l'accueil, sinon on tombe sur « Page introuvable » (souci vu sur téléphone).
const AUTH_IN_URL = /(^|[#&/])(access_token|refresh_token|error_description|error_code)=/
if (AUTH_IN_URL.test(window.location.hash)) {
  api.getSession()
    .catch(() => null)
    .finally(() => {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search + '#/')
      render()
    })
} else {
  render()
}
