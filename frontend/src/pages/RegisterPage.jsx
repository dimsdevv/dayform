import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/api';

export function RegisterPage() {
  const { register, t } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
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
      await register({
        name,
        email,
        password,
        password_confirmation: passwordConfirmation,
      });
      navigate('/today', { replace: true });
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
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] grid lg:grid-cols-12">
      {/* Left Studio Panel (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[oklch(0.22_0.045_258)] text-white p-10">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-white text-sm font-bold">
            Df
          </span>
          <span className="text-lg font-bold tracking-tight">{t('app.name')}</span>
        </div>

        <div className="max-w-sm space-y-4">
          <h1 className="text-3xl font-bold tracking-tight leading-snug">
            Mulai dari satu kebiasaan kecil yang realistis setiap hari.
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Atur jadwal harian, hari tertentu, atau target mingguan sesuai ritmemu sendiri. Data tersimpan terpisah dan aman per akun.
          </p>
        </div>

        <p className="text-xs text-slate-400">
          Mendukung zona waktu lokal dan preferensi bahasa.
        </p>
      </aside>

      {/* Right Register Form */}
      <main className="lg:col-span-7 flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-white text-sm font-bold">
              Df
            </span>
            <span className="text-lg font-bold tracking-tight">{t('app.name')}</span>
          </div>

          <div className="bg-[var(--surface)] rounded-xl border border-[var(--border)] p-6 sm:p-8">
            <h2 className="text-xl font-bold tracking-tight text-[var(--ink)]">{t('auth.registerTitle')}</h2>
            <p className="text-sm text-[var(--ink-muted)] mt-1 mb-6">{t('auth.registerSubtitle')}</p>

            {generalError && (
              <div
                role="alert"
                className="mb-5 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
              >
                {generalError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="reg-name" className="block text-sm font-medium text-[var(--ink)] mb-1.5">
                  {t('auth.nameLabel')}
                </label>
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('auth.namePlaceholder')}
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? 'reg-name-error' : undefined}
                  className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70 transition-colors min-h-[44px] ${
                    fieldErrors.name
                      ? 'border-[var(--danger)] bg-[var(--danger-soft)]/50'
                      : 'border-[var(--border-strong)] bg-[var(--surface)] focus:border-[var(--accent)]'
                  }`}
                />
                {fieldErrors.name && (
                  <p id="reg-name-error" className="mt-1.5 text-xs font-medium text-[var(--danger)]">
                    {fieldErrors.name[0]}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-sm font-medium text-[var(--ink)] mb-1.5">
                  {t('auth.emailLabel')}
                </label>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('auth.emailPlaceholder')}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'reg-email-error' : undefined}
                  className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70 transition-colors min-h-[44px] ${
                    fieldErrors.email
                      ? 'border-[var(--danger)] bg-[var(--danger-soft)]/50'
                      : 'border-[var(--border-strong)] bg-[var(--surface)] focus:border-[var(--accent)]'
                  }`}
                />
                {fieldErrors.email && (
                  <p id="reg-email-error" className="mt-1.5 text-xs font-medium text-[var(--danger)]">
                    {fieldErrors.email[0]}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-sm font-medium text-[var(--ink)] mb-1.5">
                  {t('auth.passwordLabel')}
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('auth.passwordPlaceholder')}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? 'reg-password-error' : 'reg-password-hint'}
                    className={`w-full rounded-lg border px-3.5 py-2.5 pr-24 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70 transition-colors min-h-[44px] ${
                      fieldErrors.password
                        ? 'border-[var(--danger)] bg-[var(--danger-soft)]/50'
                        : 'border-[var(--border-strong)] bg-[var(--surface)] focus:border-[var(--accent)]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="btn-press absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] rounded-md cursor-pointer"
                  >
                    {showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                  </button>
                </div>
                {fieldErrors.password ? (
                  <p id="reg-password-error" className="mt-1.5 text-xs font-medium text-[var(--danger)]">
                    {fieldErrors.password[0]}
                  </p>
                ) : (
                  <p id="reg-password-hint" className="mt-1.5 text-xs text-[var(--ink-muted)]">
                    {t('auth.passwordHint')}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="reg-password-confirm" className="block text-sm font-medium text-[var(--ink)] mb-1.5">
                  {t('auth.passwordConfirmLabel')}
                </label>
                <input
                  id="reg-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={passwordConfirmation}
                  onChange={(e) => setPasswordConfirmation(e.target.value)}
                  placeholder={t('auth.passwordConfirmPlaceholder')}
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70 focus:border-[var(--accent)] transition-colors min-h-[44px]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-press w-full rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 disabled:cursor-not-allowed min-h-[44px] cursor-pointer"
              >
                {submitting ? t('auth.registering') : t('auth.registerButton')}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[var(--ink-muted)]">
              {t('auth.hasAccount')}{' '}
              <Link to="/login" className="font-semibold text-[var(--accent-ink)] hover:underline underline-offset-4">
                {t('auth.loginLink')}
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
