import { useEffect } from 'react'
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
  const loc = useLocation()
  const close = () => {}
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
          <nav className="nav">
            <NavLink to="/classement" onClick={close}><NavIcon d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" />Classements</NavLink>
            <NavLink to="/circuits" onClick={close}><NavIcon d="M5 21V4M5 4h13l-3 4 3 4H5" />Circuits</NavLink>
            <Link to="/poster" className="btn btn-primary nav-cta" onClick={close}>
              <NavIcon d="M12 5v14M5 12h14" /><span className="cta-long">Poster un temps</span><span className="cta-short">Poster</span>
            </Link>
            <NavLink to="/boutique" onClick={close}><NavIcon d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2" />Boutique</NavLink>
            <NavLink to="/regles" onClick={close}><NavIcon d="M6 4h9l3 3v13H6zM9 10h6M9 14h6" />Règles</NavLink>
            {(session?.profile?.isAdmin || session?.profile?.isModerator) && <NavLink to="/moderation" onClick={close}><NavIcon d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" />Modération</NavLink>}
          </nav>
          <div className="nav-me">
          {session?.profile ? (
            /* Pseudo en pastille « Mon profil » : on voit que c'est là qu'on personnalise son profil (Nicolas, 2026-12-04). */
            <Link to={`/joueur/${session.profile.id}`} className="me me-pill" onClick={close} title="Mon profil : bannière, titre, exploits">
              {session.profile.avatarUrl
                ? <img className="me-avatar" src={session.profile.avatarUrl} alt="" referrerPolicy="no-referrer" />
                : <span className="me-initial" aria-hidden>{session.profile.pseudo.slice(0, 1).toUpperCase()}</span>}
              <span className="me-text">
                <span className="me-name">{session.profile.pseudo}</span>
                <small className="me-sub">Mon profil</small>
              </span>
            </Link>
          ) : session ? (
            <Link to="/bienvenue" className="me" onClick={close}>Terminer l'inscription</Link>
          ) : (
            <Link to="/connexion" className="me" onClick={close}>Connexion</Link>
          )}
          {wallet && (
            <Link to="/boutique" className="wallet-pill" onClick={close} title="Tes pièces : dépense-les en boutique">
              <Coin /> <span className="wnum">{wallet.coins.toLocaleString('fr-FR')}</span>
            </Link>
          )}
          </div>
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
        {session?.profile?.pseudoMustChange && (
          <p className="notice error pseudo-notice">
            Ton pseudo a été jugé inapproprié par la modération. <Link to="/mon-profil">Choisis-en un nouveau</Link>.
          </p>
        )}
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

/** Petite icône des liens du haut (visible seulement sur téléphone). */
function NavIcon({ d }: { d: string }) {
  return <svg className="nav-ico" viewBox="0 0 24 24" aria-hidden><path d={d} /></svg>
}
