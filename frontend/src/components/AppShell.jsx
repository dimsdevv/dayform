import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function NavIcon({ name, className = 'w-[18px] h-[18px]' }) {
  if (name === 'today') {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
      </svg>
    );
  }
  if (name === 'habits') {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" />
      </svg>
    );
  }
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75" />
    </svg>
  );
}

function BrandMark() {
  return (
    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent)] text-white text-xs font-bold tracking-tight">
      Df
    </span>
  );
}

export function AppShell() {
  const { user, logout, t } = useAuth();

  const navItems = [
    { to: '/today', key: 'today', label: t('nav.today') },
    { to: '/habits', key: 'habits', label: t('nav.habits') },
    { to: '/settings', key: 'settings', label: t('nav.settings') },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-60 md:flex-col md:fixed md:inset-y-0 bg-[var(--surface-subtle)] border-r border-[var(--border)] px-3.5 py-5">
        <div className="px-2 mb-7 flex items-center gap-2.5">
          <BrandMark />
          <div className="min-w-0">
            <span className="block text-base font-bold tracking-tight text-[var(--ink)] leading-none">
              {t('app.name')}
            </span>
            <span className="block text-xs text-[var(--ink-muted)] mt-1 truncate">
              {user?.name}
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-1" aria-label="Navigasi Utama">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `btn-press flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium min-h-[44px] ${
                  isActive
                    ? 'bg-[var(--surface)] text-[var(--accent-ink)] border border-[var(--border)]'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--surface)]/70 hover:text-[var(--ink)] border border-transparent'
                }`
              }
            >
              <NavIcon name={item.key} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="pt-3 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={logout}
            className="btn-press w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] min-h-[44px] cursor-pointer"
          >
            <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
            </svg>
            <span>{t('nav.logout')}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden sticky top-0 z-20 bg-[var(--surface)] border-b border-[var(--border)] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BrandMark />
          <span className="text-base font-bold tracking-tight text-[var(--ink)]">{t('app.name')}</span>
        </div>
        <span className="text-xs font-medium text-[var(--ink-muted)] truncate max-w-[160px]">{user?.name}</span>
      </header>

      {/* Main Content */}
      <main className="flex-1 md:pl-60 pb-24 md:pb-10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <Outlet />
        </div>
      </main>

      {/* Mobile Floating Pill Bottom Navigation (referensi trends-home.png) */}
      <div className="md:hidden fixed bottom-4 inset-x-4 z-30 flex justify-center pointer-events-none">
        <nav
          aria-label="Navigasi Bawah"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] p-1.5 shadow-[0_8px_24px_rgba(15,23,42,0.08)]"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              aria-label={item.label}
              className={({ isActive }) =>
                `btn-press flex items-center justify-center gap-2 rounded-full min-h-[44px] text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-[oklch(0.17_0.032_255)] text-white px-4 py-2.5'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] w-11 px-0'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <NavIcon name={item.key} className="w-[18px] h-[18px] shrink-0" />
                  {isActive && <span>{item.label}</span>}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
