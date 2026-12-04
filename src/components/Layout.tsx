import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { api } from '../lib/api'
import { Coin, useSession, useWallet } from './common'
import { Champi, SecretsProvider, useLogoClicks } from './Secrets'
import { FeedbackButton, TesterWelcome } from './TestPhase'
import { TEST_PHASE } from '../lib/config'

export const YOUTUBE_URL = 'https://www.youtube.com/@NYKOMKX'
export const TWITCH_URL = 'https://www.twitch.tv/nykomkx'
export const DISCORD_URL = 'https://discord.gg/2F49pYzCfT'

export default function Layout() {
  return (
    <SecretsProvider>
      <LayoutInner />
    </SecretsProvider>
  )
}

function LayoutInner() {
  const logoClick = useLogoClicks()
  const { session } = useSession()
  const { wallet, daily, clearDaily, refreshWallet } = useWallet()
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  const close = () => setOpen(false)
  // Le solde peut changer ailleurs (temps validé, vidéo vérifiée) : on le relit à chaque page.
  useEffect(() => {
    void refreshWallet()
  }, [loc.pathname, refreshWallet])

  return (
    <div className="app">
      {api.mode === 'demo' && (
        <div className="demo-banner">Aperçu avec de faux joueurs : rien n'est enregistré.</div>
      )}
      {api.mode !== 'demo' && TEST_PHASE && (
        <div className="demo-banner test-banner">Phase de test : tout sera remis à zéro à l’ouverture officielle.</div>
      )}
      <header className="topbar">
        <div className="wrap topbar-inner">
          <Link to="/" className="logo" onClick={() => { close(); logoClick() }}>
            <span className="logo-word">MK<i>RECORDS</i></span>
          </Link>
          <button className="burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
            <span />
            <span />
            <span />
          </button>
          <nav className={`nav ${open ? 'open' : ''}`} key={loc.pathname}>
            <NavLink to="/classement" onClick={close}>Classements</NavLink>
            <NavLink to="/circuits" onClick={close}>Circuits</NavLink>
            <NavLink to="/boutique" onClick={close}>Boutique</NavLink>
            <NavLink to="/regles" onClick={close}>Règles</NavLink>
            {session?.profile?.isAdmin && <NavLink to="/moderation" onClick={close}>Modération</NavLink>}
            <Link to="/poster" className="btn btn-primary nav-cta" onClick={close}>
              Poster un temps
            </Link>
            <div className="nav-me">
            {session?.profile ? (
              <Link to={`/joueur/${session.profile.id}`} className="me" onClick={close}>
                {session.profile.avatarUrl ? (
                  <img className="me-avatar" src={session.profile.avatarUrl} alt="" referrerPolicy="no-referrer" />
                ) : null}{' '}
                {session.profile.pseudo}
              </Link>
            ) : session ? (
              <Link to="/bienvenue" className="me" onClick={close}>Terminer l'inscription</Link>
            ) : (
              <Link to="/connexion" className="me" onClick={close}>Connexion</Link>
            )}
            {wallet && (
              <Link to="/collection" className="wallet-pill" onClick={close} title="Mes pièces et ma collection">
                <Coin /> {wallet.coins.toLocaleString('fr-FR')}
              </Link>
            )}
            </div>
          </nav>
        </div>
      </header>

      {daily && (
        <div className="daily-toast" role="status">
          <Coin size={20} />
          <span>
            <b>+{daily.coins} pièces</b> {daily.coins > 10 ? `: bonus ${daily.streak} jours de suite !` : daily.streak > 1 ? `· ${daily.streak} jours de suite` : '· visite du jour'}
          </span>
          <button aria-label="Fermer" onClick={clearDaily}>×</button>
        </div>
      )}
      <main className="wrap main">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="wrap footer-inner">
          <div className="support">
            <span className="support-title">Envie de soutenir MK Records ? <Champi spot="pied" /></span>
            <span className="support-text">Le site est gratuit et le restera. Si tu veux me soutenir, viens me faire un petit coucou sur YouTube, Twitch ou Discord&nbsp;! <b className="sign">Nyko</b></span>
            <span className="support-links">
              <a href={YOUTUBE_URL} target="_blank" rel="noreferrer" className="pill yt">YouTube</a>
              <a href={TWITCH_URL} target="_blank" rel="noreferrer" className="pill tw">Twitch</a>
              <a href={DISCORD_URL} target="_blank" rel="noreferrer" className="pill dc">Discord</a>
            </span>
          </div>
          <p className="legal">
            MK Records est un projet de fans, non affilié à Nintendo. Mario Kart est une marque de Nintendo.
            Aucun achat, aucun argent réel : tout se gagne en jouant.
          </p>
        </div>
      </footer>
      {TEST_PHASE && <FeedbackButton />}
      {TEST_PHASE && <TesterWelcome />}
    </div>
  )
}
