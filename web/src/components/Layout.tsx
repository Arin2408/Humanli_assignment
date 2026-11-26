import { LayoutDashboard, LogOut, Plus, Tickets, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { Notifications } from './Notifications'
import { Avatar, Loading, Logo } from './ui'

const sideClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-white/10 text-white' : 'text-zinc-300 hover:bg-white/5 hover:text-white'}`

const tabClass = ({ isActive }: { isActive: boolean }) =>
  `flex flex-1 items-center justify-center gap-2 border-b-2 py-3 text-sm font-medium ${isActive ? 'border-brand text-brand' : 'border-transparent text-muted'}`

export function Layout() {
  const { user, loading, signOut } = useAuth()
  const [leaving, setLeaving] = useState(false)
  const { pathname, search } = useLocation()
  if (loading) return <div className="mx-auto max-w-6xl p-8"><Loading /></div>
  // Return here after an expired session, but not after a deliberate log out:
  // the next person to log in may be someone else.
  if (!user) return <Navigate to="/login" replace state={leaving ? null : { from: pathname + search }} />

  function logOut() {
    setLeaving(true)
    signOut()
  }

  const isAdmin = user.role === 'ADMIN'
  const links = [
    { to: '/dashboard', text: 'Dashboard', Icon: LayoutDashboard },
    { to: '/tickets', text: isAdmin ? 'All tickets' : 'My tickets', Icon: Tickets },
    ...(isAdmin ? [{ to: '/users', text: 'Users', Icon: Users }] : []),
  ]

  return (
    <div className="lg:pl-60">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:shadow-[var(--shadow-overlay)]">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col bg-ink p-4 lg:flex">
        <Link to="/dashboard" className="px-2 py-2"><Logo light /></Link>
        <nav aria-label="Main" className="mt-8 space-y-1">
          {links.map(({ to, text, Icon }) => (
            <NavLink key={to} to={to} className={sideClass}><Icon size={18} aria-hidden />{text}</NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-white/10 pt-4">
          <div className="flex items-center gap-3 px-2">
            <Avatar name={user.name} staff={isAdmin} />
            <div className="min-w-0 text-sm">
              <p className="truncate font-medium text-white">{user.name}</p>
              <p className="truncate text-xs text-zinc-300">{isAdmin ? 'Administrator' : user.email}</p>
            </div>
          </div>
          <button onClick={logOut} className="mt-3 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-300 hover:bg-white/5 hover:text-white">
            <LogOut size={18} aria-hidden />Log out
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-8">
          <Link to="/dashboard" className="lg:hidden"><Logo /></Link>
          <div className="ml-auto flex items-center gap-2">
            {!isAdmin && (
              <Link to="/tickets/new" className="btn-primary max-sm:hidden"><Plus size={17} aria-hidden />New ticket</Link>
            )}
            <Notifications />
            <button aria-label="Log out" onClick={logOut} className="btn-secondary w-10 px-0 lg:hidden"><LogOut size={18} aria-hidden /></button>
          </div>
        </div>
        <nav aria-label="Main" className="flex border-t border-line lg:hidden">
          {links.map(({ to, text, Icon }) => (
            <NavLink key={to} to={to} className={tabClass}><Icon size={17} aria-hidden />{text}</NavLink>
          ))}
        </nav>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl outline-none px-4 py-6 sm:px-8 sm:py-8"><Outlet /></main>
    </div>
  )
}
