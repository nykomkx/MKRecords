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

ReactDOM.createRoot(document.getElementById('root')!).render(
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
