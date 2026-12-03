import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { api } from '../lib/api'
import { flag } from '../lib/rules'
import { LevelChip, useSession } from './common'

export const YOUTUBE_URL = 'https://www.youtube.com/@NYKOMKX'
export const TWITCH_URL = 'https://www.twitch.tv/nykomkx'

export default function Layout() {
  const { session } = useSession()
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  const close = () => setOpen(false)

  return (
    <div className="app">
      {api.mode === 'demo' && (
        <div className="demo-banner">Aperçu avec de faux joueurs : rien n'est enregistré.</div>
      )}
      <header className="topbar">
        <div className="wrap topbar-inner">
          <Link to="/" className="logo" onClick={close}>
            <span className="logo-flag" aria-hidden />
            <span>
              MK<b>Records</b>
            </span>
          </Link>
          <button className="burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
            <span />
            <span />
            <span />
          </button>
          <nav className={`nav ${open ? 'open' : ''}`} key={loc.pathname}>
            <NavLink to="/classement" onClick={close}>Classement</NavLink>
            <NavLink to="/circuits" onClick={close}>Circuits</NavLink>
            <NavLink to="/regles" onClick={close}>Règles</NavLink>
            {session?.profile?.isAdmin && <NavLink to="/moderation" onClick={close}>Modération</NavLink>}
            <Link to="/poster" className="btn btn-primary nav-cta" onClick={close}>
              Poster un temps
            </Link>
            {session?.profile ? (
              <Link to={`/joueur/${session.profile.id}`} className="me" onClick={close}>
                <span aria-hidden>{flag(session.profile.country)}</span> {session.profile.pseudo} <LevelChip xp={session.profile.peakXp} />
              </Link>
            ) : session ? (
              <Link to="/bienvenue" className="me" onClick={close}>Terminer l'inscription</Link>
            ) : (
              <Link to="/connexion" className="me" onClick={close}>Connexion</Link>
            )}
          </nav>
        </div>
      </header>

      <main className="wrap main">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="wrap footer-inner">
          <div className="support">
            <span className="support-title">Soutenir le créateur</span>
            <span className="support-text">MK Records est gratuit. Pour donner un coup de pouce, passe voir NYKOMKX :</span>
            <span className="support-links">
              <a href={YOUTUBE_URL} target="_blank" rel="noreferrer" className="pill yt">YouTube</a>
              <a href={TWITCH_URL} target="_blank" rel="noreferrer" className="pill tw">Twitch</a>
            </span>
          </div>
          <p className="legal">
            MK Records est un projet de fans, non affilié à Nintendo. Mario Kart est une marque de Nintendo.
            Aucun achat, aucun argent réel : tout se gagne en jouant.
          </p>
        </div>
      </footer>
    </div>
  )
}
