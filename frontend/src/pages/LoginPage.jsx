import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthFrame } from '../components/AuthFrame';
import { useAuth } from '../context/AuthContext';
import { ApiError, apiRequest } from '../lib/api';

export function LoginPage() {
  const { login, t } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    setGeneralError('');

    try {
      await login({ email, password });
      const existing = await apiRequest('/habits?status=all').catch(() => ({ habits: [] }));
      const hasHabits = Array.isArray(existing.habits) && existing.habits.length > 0;
      navigate(hasHabits ? '/today' : '/onboarding', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.errors || {});
        if (!err.errors || Object.keys(err.errors).length === 0) {
          setGeneralError(err.message);
        }
      } else {
        setGeneralError(t('app.networkError'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthFrame
      mode="login"
      title={t('auth.loginTitle')}
      subtitle={t('auth.loginSubtitle')}
    >
      {generalError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          {generalError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className="sr-only">
            {t('auth.emailLabel')}
          </label>
          <div
            className={`flex items-center gap-3 rounded-full border px-4 min-h-[48px] transition-colors ${
              fieldErrors.email
                ? 'border-[var(--danger)] bg-[var(--danger-soft)]/40'
                : 'border-[var(--border-strong)] bg-[var(--surface)] focus-within:border-[var(--accent)]'
            }`}
          >
            <svg className="w-[18px] h-[18px] shrink-0 text-[var(--accent)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
            </svg>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('auth.emailPlaceholder')}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
              className="w-full bg-transparent py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/75 focus:outline-none"
            />
          </div>
          {fieldErrors.email && (
            <p id="login-email-error" className="mt-1.5 px-3 text-xs font-medium text-[var(--danger)]">
              {fieldErrors.email[0]}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="login-password" className="sr-only">
            {t('auth.passwordLabel')}
          </label>
          <div
            className={`flex items-center gap-3 rounded-full border px-4 min-h-[48px] transition-colors ${
              fieldErrors.password
                ? 'border-[var(--danger)] bg-[var(--danger-soft)]/40'
                : 'border-[var(--border-strong)] bg-[var(--surface)] focus-within:border-[var(--accent)]'
            }`}
          >
            <svg className="w-[18px] h-[18px] shrink-0 text-[var(--accent)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
            </svg>
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('auth.passwordLabel')}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
              className="w-full bg-transparent py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/75 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="btn-press shrink-0 px-2 py-1 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] rounded-full cursor-pointer"
            >
              {showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
            </button>
          </div>
          {fieldErrors.password && (
            <p id="login-password-error" className="mt-1.5 px-3 text-xs font-medium text-[var(--danger)]">
              {fieldErrors.password[0]}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-press mt-2 w-full rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 disabled:cursor-not-allowed min-h-[48px] cursor-pointer"
        >
          {submitting ? t('auth.loggingIn') : t('auth.loginButton')}
        </button>
      </form>
    </AuthFrame>
  );
}
