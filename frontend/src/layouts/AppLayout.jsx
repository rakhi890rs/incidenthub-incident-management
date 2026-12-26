import { Gauge, LogOut, Menu, Plus, Server, Settings2, Siren, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { ButtonLink } from '../components/Button.jsx'
import { ConfirmDialog } from '../components/Modal.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useToast } from '../hooks/useToast.js'
import { Logo } from './Logo.jsx'

export default function AppLayout() {
  const { user, isAdmin, logout } = useAuth()
  const toast = useToast()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)

  // The braces matter. Without them the effect would return the result of
  // scrollTo, which is a Promise in newer browsers, and React would crash.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const links = [
    { to: '/', label: 'Dashboard', icon: Gauge, end: true },
    // Engineers start with their own incidents, and can switch to all of them.
    { to: isAdmin ? '/incidents' : '/incidents?assignedTo=me', label: 'Incidents', icon: Siren },
    { to: '/services', label: 'Services', icon: Server },
    ...(isAdmin ? [{ to: '/manage/services', label: 'Manage services', icon: Settings2 }] : []),
  ]

  return (
    <div className="lg:pl-60">
      {menuOpen && (
        <div
          className="fixed inset-0 z-30 bg-ink/45 lg:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col bg-ink px-3 py-5 text-white lg:visible lg:translate-x-0 ${
          menuOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'
        } transition-[translate,visibility] motion-reduce:transition-none`}
      >
        <div className="flex items-center justify-between px-3">
          <Logo />
          <button
            type="button"
            className="p-2 lg:hidden"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          >
            <X className="size-5" />
          </button>
        </div>
        <nav className="mt-8 flex flex-col gap-1">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={label}
              to={to}
              end={end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium ${
                  isActive
                    ? 'bg-white/12 text-white'
                    : 'text-white/70 hover:bg-white/6 hover:text-white'
                }`
              }
            >
              <Icon className="size-4.5" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface px-4 sm:px-8">
        <button
          type="button"
          className="-ml-2 p-2 lg:hidden"
          aria-label="Open menu"
          onClick={() => setMenuOpen(true)}
        >
          <Menu className="size-5" />
        </button>
        <div className="mr-auto min-w-0 text-sm leading-tight">
          <p className="truncate font-medium">{user.name}</p>
          <p className="text-muted">{user.role}</p>
        </div>
        <ButtonLink to="/incidents/new">
          <Plus className="size-4" />
          <span className="max-sm:sr-only">Report incident</span>
        </ButtonLink>
        <button
          type="button"
          aria-label="Log out"
          title="Log out"
          className="p-2.5 text-muted hover:text-ink"
          onClick={() => setConfirmLogout(true)}
        >
          <LogOut className="size-5" />
        </button>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
        <Outlet />
      </main>

      {confirmLogout && (
        <ConfirmDialog
          title="Log out?"
          confirmLabel="Log out"
          onClose={() => setConfirmLogout(false)}
          onConfirm={() => logout().catch((error) => toast(error.message, 'error'))}
        >
          You’ll need your email and password to get back in.
        </ConfirmDialog>
      )}
    </div>
  )
}
