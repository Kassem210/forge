import { NavLink, Outlet, Link } from 'react-router-dom'
import { Globe2, Home, LogOut, MessageCircle, Rocket, Settings, ShieldCheck, Users } from 'lucide-react'
import { InstallButton } from './InstallApp'
import { Logo, LogoMark } from './Logo'
import { Avatar } from './Avatar'
import { useAuth } from '../lib/auth'
import { InboxProvider, useInbox } from '../lib/inbox'
import { PresenceProvider } from '../lib/presence'
import { displayName } from '../lib/util'

const NAV = [
  { to: '/app/feed', label: 'Feed', icon: Home },
  { to: '/app/live', label: 'Live', icon: Globe2 },
  { to: '/app/projects', label: 'Projects', icon: Rocket },
  { to: '/app/members', label: 'Members', icon: Users },
  { to: '/app/messages', label: 'Messages', icon: MessageCircle },
]

function Shell() {
  const { profile, signOut } = useAuth()
  const { convs } = useInbox()
  const unread = convs.reduce((n, c) => n + (c.unread || 0), 0)
  const badge = (to: string) => (to === '/app/messages' && unread > 0 ? <span className="badge" aria-label={`${unread} unread`}>{unread > 99 ? '99+' : unread}</span> : null)
  return (
    <div className="shell">
      <aside className="side" aria-label="Main">
        <Link to="/app/feed"><Logo /></Link>
        {NAV.map(({ to, label, icon: I }) => (
          <NavLink key={to} to={to} className={({ isActive }) => 'nav-a' + (isActive ? ' active' : '')}><I size={20} />{label}{badge(to)}</NavLink>
        ))}
        <NavLink to="/app/settings" className={({ isActive }) => 'nav-a' + (isActive ? ' active' : '')}><Settings size={20} />Settings</NavLink>
        {profile?.is_admin && <NavLink to="/app/admin" className={({ isActive }) => 'nav-a' + (isActive ? ' active' : '')}><ShieldCheck size={20} />Applications</NavLink>}
        <InstallButton className="btn btn-line btn-sm side-install" label="Install app" />
        <div className="me">
          <Link to={`/app/u/${profile?.username}`} className="row" style={{ flex: 1, gap: 10 }}>
            <Avatar p={profile} size={38} />
            <div><b>{displayName(profile)}</b><small>@{profile?.username}</small></div>
          </Link>
          <button className="btn btn-ghost btn-icon" onClick={signOut} aria-label="Log out" title="Log out"><LogOut size={18} /></button>
        </div>
      </aside>

      <div>
        <header className="mtop">
          <Link to="/app/feed" aria-label="Forge home"><LogoMark size={28} /></Link>
          <b style={{ fontFamily: 'var(--display)', fontSize: 18 }}>Forge</b>
          <span className="spacer" />
          {profile?.is_admin && <Link className="btn btn-ghost btn-icon" to="/app/admin" aria-label="Applications"><ShieldCheck size={20} /></Link>}
          <Link className="btn btn-ghost btn-icon" to="/app/settings" aria-label="Settings"><Settings size={20} /></Link>
          <Link to={`/app/u/${profile?.username}`} aria-label="Your profile"><Avatar p={profile} size={32} /></Link>
        </header>
        <main className="main"><Outlet /></main>
      </div>

      <nav className="mnav" aria-label="Main">
        {NAV.map(({ to, label, icon: I }) => (
          <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}><I size={22} />{label}{badge(to)}</NavLink>
        ))}
      </nav>
    </div>
  )
}

export default function AppShell() {
  return <PresenceProvider><InboxProvider><Shell /></InboxProvider></PresenceProvider>
}
