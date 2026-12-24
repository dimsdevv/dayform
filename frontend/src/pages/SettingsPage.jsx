import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ApiError, apiRequest } from '../lib/api';

const BASE_TIMEZONES = [
  { value: 'Asia/Jakarta', label: 'Asia/Jakarta (WIB, UTC+7)' },
  { value: 'Asia/Makassar', label: 'Asia/Makassar (WITA, UTC+8)' },
  { value: 'Asia/Jayapura', label: 'Asia/Jayapura (WIT, UTC+9)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (UTC+8)' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (UTC+9)' },
  { value: 'Europe/London', label: 'Europe/London (UTC+0/+1)' },
  { value: 'America/New_York', label: 'America/New_York (UTC-5/-4)' },
  { value: 'UTC', label: 'UTC' },
];

export function SettingsPage() {
  const { user, setUser, logout, t } = useAuth();

  const [name, setName] = useState(user?.name ?? '');
  const [timezone, setTimezone] = useState(user?.timezone ?? 'Asia/Jakarta');
  const [locale, setLocale] = useState(user?.locale ?? 'id');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');

  const timezoneOptions = useMemo(() => {
    if (!timezone || BASE_TIMEZONES.some((tz) => tz.value === timezone)) {
      return BASE_TIMEZONES;
    }
    return [{ value: timezone, label: timezone }, ...BASE_TIMEZONES];
  }, [timezone]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    setGeneralError('');
    setSavedMessage('');

    try {
      const data = await apiRequest('/settings', {
        method: 'PUT',
        body: { name: name.trim(), timezone, locale },
      });
      setUser(data.user);
      setSavedMessage(data.message || t('settings.savedToast'));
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
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">{t('settings.title')}</h1>

      <form onSubmit={handleSubmit} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-6" noValidate>
        {generalError && (
          <div role="alert" className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
            {generalError}
          </div>
        )}

        {savedMessage && (
          <div role="status" className="rounded-lg border border-[var(--success)]/30 bg-[var(--success-soft)] px-3.5 py-2.5 text-sm font-medium text-[var(--success)]">
            {savedMessage}
          </div>
        )}

        <div className="space-y-4">
          <h2 className="text-base font-bold text-[var(--ink)]">{t('settings.profileSection')}</h2>

          <div>
            <label htmlFor="settings-name" className="block text-sm font-medium text-[var(--ink)] mb-1.5">
              {t('auth.nameLabel')}
            </label>
            <input
              id="settings-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(fieldErrors.name)}
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-[var(--ink)] min-h-[44px] ${
                fieldErrors.name
                  ? 'border-[var(--danger)] bg-[var(--danger-soft)]/40'
                  : 'border-[var(--border-strong)] bg-[var(--surface)] focus:border-[var(--accent)]'
              }`}
            />
            {fieldErrors.name && (
              <p className="mt-1.5 text-xs font-medium text-[var(--danger)]">{fieldErrors.name[0]}</p>
            )}
          </div>

          <div>
            <label htmlFor="settings-email" className="block text-sm font-medium text-[var(--ink)] mb-1.5">
              {t('auth.emailLabel')}
            </label>
            <input
              id="settings-email"
              type="email"
              disabled
              value={user?.email ?? ''}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-sm text-[var(--ink-muted)] min-h-[44px]"
            />
            <p className="mt-1.5 text-xs text-[var(--ink-muted)]">{t('settings.emailHint')}</p>
          </div>
        </div>

        <div className="pt-4 border-t border-[var(--border)] space-y-4">
          <h2 className="text-base font-bold text-[var(--ink)]">{t('settings.preferencesSection')}</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="settings-timezone" className="block text-sm font-medium text-[var(--ink)] mb-1.5">
                {t('settings.timezoneLabel')}
              </label>
              <select
                id="settings-timezone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] min-h-[44px]"
              >
                {timezoneOptions.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-[var(--ink-muted)]">{t('settings.timezoneHint')}</p>
              {fieldErrors.timezone && (
                <p className="mt-1 text-xs font-medium text-[var(--danger)]">{fieldErrors.timezone[0]}</p>
              )}
            </div>

            <div>
              <label htmlFor="settings-locale" className="block text-sm font-medium text-[var(--ink)] mb-1.5">
                {t('settings.localeLabel')}
              </label>
              <select
                id="settings-locale"
                value={locale}
                onChange={(e) => setLocale(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] min-h-[44px]"
              >
                <option value="id">Bahasa Indonesia</option>
                <option value="en">English</option>
              </select>
              {fieldErrors.locale && (
                <p className="mt-1 text-xs font-medium text-[var(--danger)]">{fieldErrors.locale[0]}</p>
              )}
            </div>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="btn-press px-5 py-2.5 rounded-lg bg-[var(--accent)] text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 min-h-[44px] cursor-pointer"
          >
            {submitting ? t('app.saving') : t('settings.saveChanges')}
          </button>
        </div>
      </form>

      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[var(--ink)]">{t('settings.sessionSection')}</h2>
          <p className="text-xs text-[var(--ink-muted)] mt-1">{t('settings.sessionHint')}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="btn-press px-4 py-2.5 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-sm font-semibold text-[var(--danger)] min-h-[44px] cursor-pointer"
        >
          {t('settings.logoutButton')}
        </button>
      </section>
    </div>
  );
}
