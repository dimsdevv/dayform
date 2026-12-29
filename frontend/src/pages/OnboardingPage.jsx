import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HabitIcon, getColorClasses } from '../components/HabitVisuals';
import { useAuth } from '../context/AuthContext';
import { ApiError, apiRequest } from '../lib/api';

const STARTER_HABITS = [
  { key: 'water', nameId: 'Minum Air 2L', nameEn: 'Drink Water', category: 'health', icon: 'droplet', color: 'blue' },
  { key: 'run', nameId: 'Olahraga Ringan', nameEn: 'Exercise', category: 'health', icon: 'dumbbell', color: 'emerald' },
  { key: 'read', nameId: 'Baca Buku', nameEn: 'Read Books', category: 'study', icon: 'book', color: 'violet' },
  { key: 'meditate', nameId: 'Meditasi 5 Menit', nameEn: 'Meditate', category: 'mindfulness', icon: 'sparkles', color: 'amber' },
  { key: 'study', nameId: 'Belajar Terfokus', nameEn: 'Study', category: 'study', icon: 'book', color: 'blue' },
  { key: 'journal', nameId: 'Menulis Jurnal', nameEn: 'Journal', category: 'mindfulness', icon: 'sparkles', color: 'rose' },
  { key: 'code', nameId: 'Latihan Ngoding', nameEn: 'Coding Practice', category: 'productivity', icon: 'code', color: 'slate' },
  { key: 'sleep', nameId: 'Tidur Teratur', nameEn: 'Sleep Early', category: 'health', icon: 'moon', color: 'violet' },
];

const TIMEZONES = [
  { value: 'Asia/Jakarta', label: 'Asia/Jakarta (WIB, UTC+7)' },
  { value: 'Asia/Makassar', label: 'Asia/Makassar (WITA, UTC+8)' },
  { value: 'Asia/Jayapura', label: 'Asia/Jayapura (WIT, UTC+9)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (UTC+8)' },
  { value: 'UTC', label: 'UTC' },
];

export function OnboardingPage() {
  const { user, setUser, setNeedsOnboarding, locale, t } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [selectedKeys, setSelectedKeys] = useState(['water']);
  const [rhythm, setRhythm] = useState('daily');
  const [timezone, setTimezone] = useState(user?.timezone || 'Asia/Jakarta');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function toggleHabit(key) {
    setError('');
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  function handleBack() {
    setError('');
    if (step > 1) {
      setStep((s) => s - 1);
    } else {
      setNeedsOnboarding(false);
      navigate('/today', { replace: true });
    }
  }

  function handleNextStep() {
    setError('');
    if (step === 1 && selectedKeys.length === 0) {
      setError(t('onboarding.step1Required'));
      return;
    }
    setStep((s) => Math.min(3, s + 1));
  }

  function buildFrequencyPayload() {
    if (rhythm === 'weekdays') {
      return { frequency_type: 'specific_days', target_days: [1, 2, 3, 4, 5] };
    }
    if (rhythm === 'weekly_3') {
      return { frequency_type: 'weekly_target', target_per_week: 3 };
    }
    return { frequency_type: 'daily' };
  }

  async function handleFinish() {
    setSubmitting(true);
    setError('');

    try {
      if (user && timezone !== user.timezone) {
        const res = await apiRequest('/settings', {
          method: 'PUT',
          body: {
            name: user.name,
            timezone,
            locale: user.locale || 'id',
          },
        });
        setUser(res.user);
      }

      const freqPayload = buildFrequencyPayload();
      const chosenHabits = STARTER_HABITS.filter((h) => selectedKeys.includes(h.key));

      await Promise.all(
        chosenHabits.map((item) =>
          apiRequest('/habits', {
            method: 'POST',
            body: {
              name: locale === 'en' ? item.nameEn : item.nameId,
              category: item.category,
              icon: item.icon,
              color: item.color,
              ...freqPayload,
            },
          })
        )
      );

      setNeedsOnboarding(false);
      navigate('/today', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('app.networkError'));
    } finally {
      setSubmitting(false);
    }
  }

  const rhythmTitleMap = {
    daily: t('onboarding.rhythmDailyTitle'),
    weekdays: t('onboarding.rhythmWeekdaysTitle'),
    weekly_3: t('onboarding.rhythmWeeklyTitle'),
  };

  return (
    <div className="min-h-screen bg-[var(--surface-subtle)] flex items-center justify-center sm:p-6">
      <div className="w-full sm:max-w-[460px] min-h-screen sm:min-h-[680px] bg-[var(--bg)] sm:rounded-[24px] border border-transparent sm:border-[var(--border)] flex flex-col overflow-hidden">
        {/* Top White Header matching reference */}
        <header className="bg-[var(--surface)] border-b border-[var(--border)] px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Kembali"
              className="btn-press h-10 w-10 rounded-full border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--ink)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
              </svg>
            </button>
            <div>
              <h1 className="text-base font-bold text-[var(--ink)] leading-tight">
                {t('onboarding.headerTitle')}
              </h1>
              <p className="text-[11px] font-medium text-[var(--ink-muted)] font-tabular">
                {t('onboarding.stepLabel').replace('{step}', step)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setNeedsOnboarding(false);
              navigate('/today', { replace: true });
            }}
            className="btn-press px-3 py-1.5 rounded-full text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            {t('onboarding.skip')}
          </button>
        </header>

        {/* Step Indicator Bar */}
        <div className="h-1 w-full bg-[var(--border)]">
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-300 ease-out"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {/* Main Content */}
        <main className="flex-1 px-5 py-6 overflow-y-auto space-y-5">
          {error && (
            <div role="alert" className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
              {error}
            </div>
          )}

          {step === 1 && (
            <>
              <div>
                <h2 className="text-lg font-bold text-[var(--ink)]">{t('onboarding.step1Title')}</h2>
                <p className="text-sm text-[var(--ink-muted)] mt-0.5">{t('onboarding.step1Subtitle')}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {STARTER_HABITS.map((item) => {
                  const selected = selectedKeys.includes(item.key);
                  const colorCfg = getColorClasses(item.color);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => toggleHabit(item.key)}
                      aria-pressed={selected}
                      className={`btn-press rounded-2xl border p-4 flex flex-col items-center justify-center gap-3 min-h-[124px] text-center cursor-pointer transition-colors ${
                        selected
                          ? 'border-2 border-[var(--accent)] bg-[var(--accent-soft)]/45'
                          : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span
                        className={`h-11 w-11 rounded-xl border flex items-center justify-center ${colorCfg.bg} ${colorCfg.text} ${colorCfg.border}`}
                      >
                        <HabitIcon name={item.icon} className="w-6 h-6" />
                      </span>
                      <span className="text-sm font-semibold text-[var(--ink)]">
                        {locale === 'en' ? item.nameEn : item.nameId}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <h2 className="text-lg font-bold text-[var(--ink)]">{t('onboarding.step2Title')}</h2>
                <p className="text-sm text-[var(--ink-muted)] mt-0.5">{t('onboarding.step2Subtitle')}</p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    key: 'daily',
                    title: t('onboarding.rhythmDailyTitle'),
                    desc: t('onboarding.rhythmDailyDesc'),
                  },
                  {
                    key: 'weekdays',
                    title: t('onboarding.rhythmWeekdaysTitle'),
                    desc: t('onboarding.rhythmWeekdaysDesc'),
                  },
                  {
                    key: 'weekly_3',
                    title: t('onboarding.rhythmWeeklyTitle'),
                    desc: t('onboarding.rhythmWeeklyDesc'),
                  },
                ].map((opt) => {
                  const selected = rhythm === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setRhythm(opt.key)}
                      aria-pressed={selected}
                      className={`btn-press w-full rounded-2xl border p-4 text-left cursor-pointer transition-colors ${
                        selected
                          ? 'border-2 border-[var(--accent)] bg-[var(--accent-soft)]/45'
                          : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <p className="text-sm font-bold text-[var(--ink)]">{opt.title}</p>
                      <p className="text-xs text-[var(--ink-muted)] mt-1">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div>
                <h2 className="text-lg font-bold text-[var(--ink)]">{t('onboarding.step3Title')}</h2>
                <p className="text-sm text-[var(--ink-muted)] mt-0.5">{t('onboarding.step3Subtitle')}</p>
              </div>

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
                <label htmlFor="onboarding-tz" className="block text-sm font-semibold text-[var(--ink)]">
                  {t('settings.timezoneLabel')}
                </label>
                <select
                  id="onboarding-tz"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--ink)] min-h-[44px]"
                >
                  {!TIMEZONES.some((tz) => tz.value === timezone) && (
                    <option value={timezone}>{timezone}</option>
                  )}
                  {TIMEZONES.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
                <p className="text-xs font-medium text-[var(--ink-muted)]">
                  {t('onboarding.selectedSummary').replace('{count}', selectedKeys.length)}{' '}
                  <strong className="text-[var(--ink)]">{rhythmTitleMap[rhythm]}</strong>
                </p>
                <div className="flex flex-wrap gap-2">
                  {STARTER_HABITS.filter((h) => selectedKeys.includes(h.key)).map((item) => (
                    <span
                      key={item.key}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1 text-xs font-semibold text-[var(--ink)]"
                    >
                      {locale === 'en' ? item.nameEn : item.nameId}
                    </span>
                  ))}
                </div>
              </div>
            </>
          )}
        </main>

        {/* Bottom Sticky Pill CTA */}
        <footer className="bg-[var(--surface)] border-t border-[var(--border)] px-5 py-4">
          {step < 3 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="btn-press w-full rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] min-h-[48px] cursor-pointer"
            >
              {t('onboarding.next')}
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleFinish}
              className="btn-press w-full rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 min-h-[48px] cursor-pointer"
            >
              {submitting ? t('onboarding.creating') : t('onboarding.startNow')}
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
