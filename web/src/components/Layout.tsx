import { ArrowUpIcon, HeartIcon, ListIcon, MagnifyingGlassIcon, MoonIcon, SignOutIcon, SunIcon, XIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import { AccountProvider, useAccount } from '../lib/account'
import { getTheme, setTheme } from '../lib/theme'
import { CommandPalette } from './CommandPalette'
import { GitHubStar } from './GitHubStar'
import { LogoMark } from './Logo'
import { LINKEDIN_URL } from '../lib/config'

const NAV = [
  { to: '/', label: 'Companies', end: true },
  { to: '/plan', label: 'My plan' },
  { to: '/important', label: 'Important' },
  { to: '/questions', label: 'Questions' },
  { to: '/topics', label: 'Topics' },
  { to: '/mock', label: 'Mock interview' },
]

export function Layout() {
  return (
    <AccountProvider>
      <Shell />
    </AccountProvider>
  )
}

function Shell() {
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [menuKey, setMenuKey] = useState<string | null>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const [scrolled, setScrolled] = useState(false)
  const loc = useLocation()
  const menuOpen = menuKey === loc.key
  const fullBleed = loc.pathname.startsWith('/q/')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menuOpen) {
        setMenuKey(null)
        menuButton.current?.focus()
      }
      if (document.querySelector('dialog[open]')) return
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName))
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault()
        setMenuKey(null)
        setPaletteOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 650)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])


  return (
    <div className="min-h-[100dvh]">
      <ScrollRestoration />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-bg">
        <div className={'mx-auto flex h-[var(--header-h)] items-center gap-3 px-4 sm:gap-4 sm:px-6 lg:justify-between ' + (fullBleed ? '' : 'max-w-7xl')}>
          <Link to="/" className="group flex shrink-0 items-center gap-2.5 text-fg sm:gap-3" aria-label="OfferForge home">
            <span className="transition-transform duration-300 group-hover:-rotate-6">
              <LogoMark size={34} />
            </span>
            <span className="text-lg max-[359px]:hidden font-bold tracking-[-0.03em] sm:text-[22px]">
              Offer<span className="text-accent-ink">Forge</span>
            </span>
          </Link>
          <nav aria-label="Primary" className="hidden h-full items-stretch gap-4 lg:flex xl:gap-6">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  'inline-flex items-center whitespace-nowrap border-b-2 pt-0.5 text-sm font-semibold transition-colors ' +
                  (isActive || (n.to === '/' && loc.pathname.startsWith('/company/')) || (n.to === '/questions' && fullBleed)
                    ? 'border-accent text-accent-ink'
                    : 'border-transparent text-muted hover:text-fg')
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2 lg:ml-0">
            <button
              onClick={() => setPaletteOpen(true)}
              aria-label="Search"
              className="hidden h-10 items-center gap-2.5 rounded-lg border border-line bg-surface px-3 text-[15px] text-subtle transition-colors hover:border-line-strong hover:text-fg sm:flex xl:w-36"
            >
              <MagnifyingGlassIcon size={18} />
              <span className="hidden flex-1 text-left xl:inline">Search…</span>
              <kbd className="hidden rounded border border-line bg-surface-2 px-1.5 text-[11px] xl:inline">⌘K</kbd>
            </button>

            <ThemeToggle />
            <AccountButton />
            <button
              className="grid size-10 place-items-center rounded-lg border border-line bg-surface text-fg lg:hidden"
              ref={menuButton}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuKey(menuOpen ? null : loc.key)}
            >
              {menuOpen ? <XIcon size={18} /> : <ListIcon size={18} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <>
            <div aria-hidden className="fixed inset-x-0 bottom-0 top-[var(--header-h)] bg-black/45 lg:hidden" onClick={() => setMenuKey(null)} />
            <nav
              onClick={(e) => { if ((e.target as Element).closest('a')) setMenuKey(null) }}
              id="mobile-nav"
              aria-label="Mobile"
              className="expand absolute inset-x-0 top-full max-h-[calc(100dvh-var(--header-h))] overflow-y-auto border-y border-line bg-surface px-4 py-2 lg:hidden"
            >
              <button
                onClick={() => {
                  setMenuKey(null)
                  setPaletteOpen(true)
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-[15px] font-medium text-muted"
              >
                <MagnifyingGlassIcon size={16} /> Search
              </button>
              {NAV.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.end}
                  className={({ isActive }) =>
                    'block rounded-lg px-3 py-2.5 text-[15px] font-medium ' + (isActive ? 'bg-surface-2 text-fg' : 'text-muted')
                  }
                >
                  {n.label}
                </NavLink>
              ))}
            </nav>
          </>
        )}
      </header>
      <main id="main" tabIndex={-1} className={fullBleed ? '' : 'mx-auto max-w-7xl px-4 pb-12 sm:px-6'}>
        <Outlet />
      </main>
      {!fullBleed && <Footer />}
      {!fullBleed && scrolled && !menuOpen && (
        <button
          className="fixed bottom-5 right-5 z-20 grid size-11 place-items-center rounded-full border border-line-strong bg-surface text-fg shadow-panel hover:text-accent-ink"
          aria-label="Back to top"
          onClick={() => {
            window.scrollTo(0, 0)
            document.getElementById('main')?.focus({ preventScroll: true })
          }}
        >
          <ArrowUpIcon size={19} />
        </button>
      )}
      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
    </div>
  )
}

function AccountButton() {
  const { status, user, requestAuth, logout } = useAccount()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (status === 'loading') return <span className="skeleton size-10 rounded-lg" aria-hidden />
  if (!user)
    return (
      <button
        onClick={() => requestAuth()}
        className="h-10 whitespace-nowrap rounded-lg bg-accent px-3 text-sm font-semibold sm:px-4 sm:text-[15px] text-accent-fg transition-[background-color,transform] hover:bg-accent-hover active:scale-[0.98]"
      >
        Sign in
      </button>
    )
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${user.name}`}
        className="grid size-10 place-items-center rounded-lg bg-accent text-sm font-semibold text-accent-fg transition-transform active:scale-95"
      >
        {initials || '?'}
      </button>
      {open && (
        <div role="menu" className="expand absolute right-0 top-12 z-40 w-60 rounded-xl border border-line bg-surface p-1.5 shadow-panel">
          <div className="px-2.5 py-2">
            <p className="truncate text-sm font-medium text-fg">{user.name}</p>
            <p className="truncate text-xs text-subtle">{user.email}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          <button
            role="menuitem"
            onClick={() => {
              setOpen(false)
              logout()
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-fg hover:bg-surface-2"
          >
            <SignOutIcon size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  )
}

function ThemeToggle() {
  const [mode, setMode] = useState<'light' | 'dark'>(getTheme())
  const next = mode === 'dark' ? 'light' : 'dark'
  return (
    <button
      onClick={() => {
        setTheme(next)
        setMode(next)
      }}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      className="grid size-10 place-items-center rounded-lg border border-line bg-surface text-fg transition-colors hover:border-line-strong"
    >
      {mode === 'dark' ? <SunIcon size={18} /> : <MoonIcon size={18} />}
    </button>
  )
}

function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-4 px-4 py-5 sm:justify-between sm:px-6">
        <GitHubStar />
        <p className="flex items-center gap-1.5 text-sm text-muted">
          Developed with
          <HeartIcon size={16} weight="fill" className="heartbeat text-[#f43f5e]" aria-label="love" />
          by
          <a
            href={LINKEDIN_URL}
            target="_blank"
            rel="noreferrer noopener"
            className="font-semibold text-accent-ink underline-offset-4 transition-colors hover:underline"
          >
            Deepak
          </a>
        </p>
        <nav aria-label="Legal" className="flex gap-4 text-xs text-subtle">
          <Link to="/privacy" className="hover:text-fg">
            Privacy
          </Link>
          <Link to="/terms" className="hover:text-fg">
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  )
}
