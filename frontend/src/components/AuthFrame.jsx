import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function AuthFrame({ mode, title, subtitle, children }) {
  const { t } = useAuth();
  const isLogin = mode === 'login';

  return (
    <div className="min-h-screen bg-[var(--surface-subtle)] flex items-center justify-center sm:p-6">
      <div className="w-full sm:max-w-[440px] min-h-screen sm:min-h-0 bg-[oklch(0.17_0.032_255)] sm:rounded-[24px] overflow-hidden flex flex-col border border-transparent sm:border-[var(--border)]">
        {/* Top Dark Header (matching reference prototype) */}
        <header className="relative px-6 pt-8 pb-9 text-white overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/[0.04]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-10 -bottom-24 h-56 w-56 rounded-full bg-white/[0.03]"
          />

          <div className="relative flex items-center justify-between mb-7">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-white text-xs font-bold tracking-tight">
                Df
              </span>
              <span className="text-base font-bold tracking-tight">{t('app.name')}</span>
            </div>
            <span className="text-[11px] font-medium text-slate-300/80">
              Habit Tracker
            </span>
          </div>

          <div className="relative space-y-2">
            <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-tight text-white">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed">
              {subtitle}
            </p>
          </div>
        </header>

        {/* Bottom Curved White Sheet */}
        <main className="flex-1 bg-[var(--surface)] rounded-t-[28px] px-6 pt-6 pb-8 flex flex-col">
          {/* Segmented Toggle: Login | Register */}
          <div
            role="tablist"
            aria-label="Mode Autentikasi"
            className="grid grid-cols-2 rounded-full bg-[var(--surface-subtle)] p-1 mb-6 border border-[var(--border)]"
          >
            <Link
              to="/login"
              role="tab"
              aria-selected={isLogin}
              className={`btn-press rounded-full py-2.5 text-center text-sm font-semibold min-h-[42px] flex items-center justify-center ${
                isLogin
                  ? 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--border)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)] border border-transparent'
              }`}
            >
              {t('auth.loginButton')}
            </Link>
            <Link
              to="/register"
              role="tab"
              aria-selected={!isLogin}
              className={`btn-press rounded-full py-2.5 text-center text-sm font-semibold min-h-[42px] flex items-center justify-center ${
                !isLogin
                  ? 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--border)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)] border border-transparent'
              }`}
            >
              {t('auth.registerButton').split(' ')[0]}
            </Link>
          </div>

          <div className="flex-1">{children}</div>
        </main>
      </div>
    </div>
  );
}
