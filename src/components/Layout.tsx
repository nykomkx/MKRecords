import { Framed } from './Styled'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { api } from '../lib/api'
import { Coin, useSession, useWallet } from './common'
import { LoyaltyChest, SoundToggle } from './Loyalty'
import { play } from '../lib/sound'
import { Champi, SecretsProvider, useLogoClicks } from './Secrets'
import { FeedbackButton, TesterWelcome } from './TestPhase'
import { useModerationCount, useProfileDot } from './Notifs'
import { TEST_PHASE } from '../lib/config'
import { ProfileTip } from './ProfileTip'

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
  const { wallet, refreshWallet } = useWallet()
  const loc = useLocation()
  const profileDot = useProfileDot(session, loc.pathname)
  const modCount = useModerationCount(session, loc.pathname)
  const close = () => {}
  // Vague lumineuse sur la pastille de profil après un achat (Nicolas, 2026-12-05).
  const [wave, setWave] = useState(0)
  useEffect(() => {
    let t: number | undefined
    const on = () => {
      setWave((n) => n + 1)
      window.clearTimeout(t)
      t = window.setTimeout(() => setWave(0), 4200)
    }
    window.addEventListener('mk-profile-wave', on)
    return () => { window.removeEventListener('mk-profile-wave', on); window.clearTimeout(t) }
  }, [])
  // Le solde peut changer ailleurs (temps validé, vidéo vérifiée) : on le relit à chaque page.
  useEffect(() => {
    void refreshWallet()
  }, [loc.pathname, refreshWallet])
  // Petit son doux en touchant un lien du menu ou un onglet (Nicolas, 2026-12-05).
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest('.nav a, [role="tab"]')
      if (el && el.getAttribute('aria-selected') !== 'true' && !el.classList.contains('active')) play('tab')
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  // Finitions « pro » (2026-12-05) : dans l'aperçu, un interrupteur Avant / Après pour comparer.
  const [pro, setPro] = useState(true)
  useEffect(() => { document.documentElement.classList.toggle('pro', pro) }, [pro])

  return (
    <div className="app">
      {api.mode === 'demo' && (
        <div className="demo-banner">
          Aperçu avec de faux joueurs : rien n'est enregistré.
          <span className="ba-switch" role="group" aria-label="Comparer le design">
            <button type="button" aria-pressed={!pro} onClick={() => setPro(false)}>Avant</button>
            <button type="button" aria-pressed={pro} onClick={() => setPro(true)}>Après</button>
          </span>
        </div>
      )}
      {api.mode !== 'demo' && TEST_PHASE && (
        <div className="demo-banner test-banner">Phase de test : tout sera remis à zéro à l’ouverture officielle.</div>
      )}
      <header className="topbar">
        <div className="wrap topbar-inner">
          <Link to="/" className="logo" onClick={() => { close(); logoClick() }}>
            <span className="logo-word"><span className="logo-mkb"><span>MK</span></span><i>RECORDS</i></span>
          </Link>
          <nav className="nav">
            <NavLink to="/classement" onClick={close}><NavIcon d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" />Classements</NavLink>
            <NavLink to="/circuits" onClick={close}><NavIcon d="M5 21V4M5 4h13l-3 4 3 4H5" />Circuits</NavLink>
            <Link to="/poster" className="btn btn-primary nav-cta" onClick={close}>
              <NavIcon d="M12 5v14M5 12h14" /><span className="cta-long">Poster un temps</span><span className="cta-short">Poster</span>
            </Link>
            <NavLink to="/boutique" onClick={close}><NavIcon d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2" />Boutique</NavLink>
            <NavLink to="/regles" onClick={close}><NavIcon d="M6 4h9l3 3v13H6zM9 10h6M9 14h6" />Règles</NavLink>
            {(session?.profile?.isAdmin || session?.profile?.isModerator) && <NavLink to="/moderation" onClick={close}><NavIcon d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" />Modération{modCount > 0 && <span className="notif-dot notif-count" aria-label={`${modCount} à vérifier`}>{modCount > 99 ? '99+' : modCount}</span>}</NavLink>}
          </nav>
          <div className="nav-me">
          {session?.profile ? (
            /* Pseudo en pastille « Mon profil » : on voit que c'est là qu'on personnalise son profil (Nicolas, 2026-12-04). */
            <Link to={`/joueur/${session.profile.id}`} className={`me me-pill${wave ? ' wave' : ''}`} key={wave ? 'w' + wave : 'me'} onClick={close} title={profileDot ? 'Nouveau sur ton profil !' : 'Mon profil : bannière, titre, exploits'}>
              {profileDot && <span className="notif-dot" aria-label="Nouveau" />}
              <Framed frame={wallet?.frameStyle}>
                {session.profile.avatarUrl
                  ? <img className="me-avatar" src={session.profile.avatarUrl} alt="" referrerPolicy="no-referrer" />
                  : <span className="me-initial" aria-hidden>{session.profile.pseudo.slice(0, 1).toUpperCase()}</span>}
              </Framed>
              <span className="me-text">
                <FitName text={session.profile.pseudo} style={wallet?.nameStyle} />
                <small className="me-sub">Mon profil</small>
              </span>
            </Link>
          ) : session ? (
            <Link to="/bienvenue" className="me" onClick={close}>Terminer l'inscription</Link>
          ) : (
            <Link to="/connexion" className="me" onClick={close}>Connexion</Link>
          )}
          {wallet && (
            <Link to="/boutique" className="wallet-pill" onClick={close} title={`${wallet.coins.toLocaleString('fr-FR')} jetons : dépense-les en boutique`}>
              <Coin /> <span className="wnum">{shortCoins(wallet.coins)}</span>
            </Link>
          )}
          {session?.profile && <LoyaltyChest />}
          <SoundToggle />
          </div>
        </div>
      </header>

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
            <span className="support-title">Envie de soutenir MKRecords ? <Champi spot="pied" /></span>
            <span className="support-text">MKRecords est gratuit. Si tu souhaites soutenir le projet, tu peux t’abonner ou faire un coucou sur mes réseaux&nbsp;! <b className="sign">Nyko</b></span>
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
      <ProfileTip />
      {TEST_PHASE && <FeedbackButton />}
      {TEST_PHASE && <TesterWelcome />}
    </div>
  )
}

/** Petite icône des liens du haut (visible seulement sur téléphone). */
function NavIcon({ d }: { d: string }) {
  return <svg className="nav-ico" viewBox="0 0 24 24" aria-hidden><path d={d} /></svg>
}

/** Jetons en court dans la barre du haut, 3 chiffres au plus (Nicolas, 2026-12-05) : 900, 9,8K, 49K, 1,2M.
 *  Toujours arrondi vers le bas (on n'affiche jamais plus que ce qu'on a). Le nombre exact est dans la bulle et en boutique. */
export function shortCoins(n: number): string {
  const fmt = (v: number, unit: string) => {
    const d = v < 10 ? Math.floor(v * 10) / 10 : Math.floor(v)
    return `${d.toLocaleString('fr-FR')}${unit}`
  }
  if (n < 1000) return String(n)
  if (n < 1_000_000) return fmt(n / 1000, 'K')
  return fmt(n / 1_000_000, 'M')
}

/** Pseudo de la barre du haut (Nicolas, 2026-12-05) : s'il ne tient pas, on garde le plus de lettres possible
 *  et les dernières s'effacent en fondu (choix de Nicolas, plutôt que « … »). */
function FitName({ text, style }: { text: string; style?: string | null }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const box = el.parentElement ?? el
    const fit = () => el.classList.toggle('cut', el.scrollWidth > el.clientWidth + 1 || box.scrollWidth > box.clientWidth + 1)
    fit()
    // La place change quand le porte-monnaie ou le coffre apparaissent, ou quand la police finit de charger.
    const bar = el.closest('.nav-me')
    const mo = new MutationObserver(fit)
    if (bar) mo.observe(bar, { childList: true })
    void document.fonts?.ready.then(fit)
    window.addEventListener('resize', fit)
    return () => { mo.disconnect(); window.removeEventListener('resize', fit) }
  }, [text])
  // Couleur de pseudo achetée en boutique (sans les étincelles du céleste : pas la place dans la pastille).
  const ns = style ? style.slice(3) : ''
  return <span ref={ref} className={`me-name${ns ? ` ns ns-${ns}` : ''}`} title={text}>{text}</span>
}
