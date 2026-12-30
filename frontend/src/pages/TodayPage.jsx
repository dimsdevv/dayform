import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HabitFormModal } from '../components/HabitFormModal';
import { HabitIcon, getColorClasses } from '../components/HabitVisuals';
import { useAuth } from '../context/AuthContext';
import { ApiError, apiRequest } from '../lib/api';

function formatReadableDate(dateStr, locale) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(dt);
}

function TodaySkeleton() {
  return (
    <div className="space-y-5 animate-pulse" aria-busy="true" aria-label="Memuat jadwal">
      <div className="h-24 rounded-xl bg-[var(--surface)] border border-[var(--border)] p-5" />
      <div className="space-y-3">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-20 rounded-xl bg-[var(--surface)] border border-[var(--border)]"
          />
        ))}
      </div>
    </div>
  );
}

export function TodayPage() {
  const { user, locale, t } = useAuth();

  const [todayData, setTodayData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingId, setTogglingId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, undoAction = null) => {
    setToast({ message, undoAction, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchToday = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/today');
      setTodayData(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('today.loadError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchToday();
  }, [fetchToday]);

  async function handleToggleCheckin(item, allowToastUndo = true) {
    const habitId = item.habit.id;
    setTogglingId(habitId);

    try {
      const res = await apiRequest(`/habits/${habitId}/checkin`, {
        method: 'POST',
        body: { date: todayData.date },
      });

      setTodayData((prev) => {
        if (!prev) return prev;
        const updatedHabits = prev.habits.map((entry) =>
          entry.habit.id === habitId
            ? { ...entry, is_completed_today: res.completed, stats: res.stats }
            : entry
        );
        const total = updatedHabits.length;
        const completed = updatedHabits.filter((entry) => entry.is_completed_today).length;
        return {
          ...prev,
          habits: updatedHabits,
          summary: {
            total,
            completed,
            percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
          },
        };
      });

      if (allowToastUndo) {
        const msgTemplate = res.completed ? t('today.checkedToast') : t('today.uncheckedToast');
        showToast(msgTemplate.replace('{name}', item.habit.name), () =>
          handleToggleCheckin({ ...item, is_completed_today: res.completed }, false)
        );
      }
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : t('app.networkError'));
    } finally {
      setTogglingId(null);
    }
  }

  function formatFrequencyBadge(habit) {
    if (habit.frequency_type === 'weekly_target') {
      return t('frequencies.weekly_target').replace('{count}', habit.target_per_week ?? 1);
    }
    return t(`frequencies.${habit.frequency_type}`);
  }

  const habits = todayData?.habits ?? [];
  const pendingHabits = habits.filter((h) => !h.is_completed_today);
  const completedHabits = habits.filter((h) => h.is_completed_today);
  const summary = todayData?.summary ?? { total: 0, completed: 0, percentage: 0 };

  const firstName = (user?.name || 'Teman').split(' ')[0];
  const userInitial = firstName.charAt(0).toUpperCase();

  // Data real 7 hari terakhir untuk strip & grafik batang mobile (diambil dari history_7_days)
  const sevenDayBars = (() => {
    const sampleHistory = habits[0]?.stats?.history_7_days;
    if (!sampleHistory || sampleHistory.length === 0) return [];

    return sampleHistory.map((dayMeta, idx) => {
      let scheduled = 0;
      let done = 0;
      for (const entry of habits) {
        const d = entry.stats?.history_7_days?.[idx];
        if (d?.is_scheduled) scheduled += 1;
        if (d?.is_completed) done += 1;
      }
      const ratio = scheduled > 0 ? Math.round((done / scheduled) * 100) : 0;
      return {
        date: dayMeta.date,
        dayOfWeek: dayMeta.day_of_week,
        isToday: dayMeta.is_today,
        done,
        ratio,
      };
    });
  })();

  const maxBestStreak = habits.reduce(
    (max, entry) => Math.max(max, entry.stats?.best_streak ?? 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Desktop Header (tidak diubah) */}
      <div className="hidden md:flex md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">
            {t('today.title')}
          </h1>
          {todayData && (
            <p className="text-sm text-[var(--ink-muted)] mt-0.5">
              {formatReadableDate(todayData.date, locale)} · {todayData.timezone}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingHabit(null);
            setModalOpen(true);
          }}
          className="btn-press inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] min-h-[44px] cursor-pointer"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          <span>{t('today.addHabit')}</span>
        </button>
      </div>

      {/* Mobile Top Greeting & Add Button (referensi trends-home.png) */}
      <div className="md:hidden flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="h-10 w-10 shrink-0 rounded-full bg-[oklch(0.17_0.032_255)] text-white text-sm font-bold flex items-center justify-center">
            {userInitial}
          </span>
          <div className="min-w-0">
            {todayData && (
              <p className="text-xs text-[var(--ink-muted)] truncate">
                {formatReadableDate(todayData.date, locale)}
              </p>
            )}
            <p className="text-sm font-bold text-[var(--ink)] truncate">
              {locale === 'en' ? `Hello, ${firstName}` : `Halo, ${firstName}`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingHabit(null);
            setModalOpen(true);
          }}
          aria-label={t('today.addHabit')}
          className="btn-press h-11 w-11 shrink-0 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--ink)] flex items-center justify-center cursor-pointer"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
        </button>
      </div>

      {/* Mobile Editorial Headline */}
      <h1 className="md:hidden text-[28px] font-bold tracking-tight leading-[1.15] text-[oklch(0.17_0.032_255)]">
        {locale === 'en' ? (
          <>Your week,<br />in small wins.</>
        ) : (
          <>Minggumu,<br />dalam langkah kecil.</>
        )}
      </h1>

      {loading && <TodaySkeleton />}

      {!loading && error && (
        <div role="alert" className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-sm font-medium text-[var(--danger)]">{error}</p>
          <button
            type="button"
            onClick={fetchToday}
            className="btn-press px-4 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border-strong)] text-sm font-semibold text-[var(--ink)] min-h-[44px] cursor-pointer"
          >
            {t('app.retry')}
          </button>
        </div>
      )}

      {!loading && !error && habits.length === 0 && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-ink)] flex items-center justify-center">
            <HabitIcon name="sparkles" className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-[var(--ink)]">{t('today.emptyTitle')}</h2>
          <p className="text-sm text-[var(--ink-muted)] mt-1.5 max-w-sm mx-auto">
            {t('today.emptySubtitle')}
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingHabit(null);
              setModalOpen(true);
            }}
            className="btn-press mt-5 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] min-h-[44px] cursor-pointer"
          >
            <span>+ {t('today.emptyCta')}</span>
          </button>
        </section>
      )}

      {!loading && !error && habits.length > 0 && (
        <>
          {/* Mobile Trends-Home Overview (hanya di mobile, selaras warna Login/Register) */}
          <div className="md:hidden space-y-4">
            {/* 7-Day Pill Strip */}
            <div className="grid grid-cols-7 gap-1.5" aria-label="Ringkasan 7 Hari">
              {sevenDayBars.map((bar) => (
                <div
                  key={bar.date}
                  className={`rounded-2xl py-2.5 px-1 flex flex-col items-center justify-center gap-1 border ${
                    bar.isToday
                      ? 'bg-[oklch(0.17_0.032_255)] border-[oklch(0.17_0.032_255)] text-white'
                      : bar.done > 0
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)]/20 text-[var(--ink)]'
                        : 'bg-[var(--surface)] border-[var(--border)] text-[var(--ink-muted)]'
                  }`}
                >
                  <span className="text-[10px] font-semibold uppercase">
                    {t(`daysShort.${bar.dayOfWeek}`).charAt(0)}
                  </span>
                  <span className="text-xs font-bold font-tabular">
                    {bar.done > 0 ? bar.done : '—'}
                  </span>
                </div>
              ))}
            </div>

            {/* Consistency Pill-Bar Chart Card */}
            <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    {locale === 'en' ? 'CONSISTENCY' : 'KONSISTENSI HARI INI'}
                  </span>
                  <div className="mt-1 flex items-center gap-2.5">
                    <span className="text-3xl font-bold tracking-tight text-[oklch(0.17_0.032_255)] font-tabular">
                      {summary.percentage}%
                    </span>
                    <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-ink)] font-tabular">
                      {summary.completed}/{summary.total}
                    </span>
                  </div>
                </div>

                <Link
                  to="/habits"
                  aria-label={t('nav.habits')}
                  className="btn-press h-10 w-10 rounded-full bg-[oklch(0.17_0.032_255)] text-white flex items-center justify-center shrink-0"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 19.5 15-15m0 0H8.25m11.25 0v11.25" />
                  </svg>
                </Link>
              </div>

              <div className="mt-6 grid grid-cols-5 gap-2.5 items-end h-28">
                {sevenDayBars.slice(-5).map((bar) => {
                  const barHeight = Math.max(22, Math.round((bar.ratio / 100) * 88));
                  return (
                    <div key={bar.date} className="flex flex-col items-center justify-end gap-2 h-full">
                      <div
                        className={`w-full max-w-[44px] rounded-full transition-[height] duration-300 ease-out ${
                          bar.isToday
                            ? 'bg-[oklch(0.17_0.032_255)]'
                            : bar.ratio >= 60
                              ? 'bg-[var(--accent)]'
                              : 'bg-[var(--accent-soft)]'
                        }`}
                        style={{ height: `${barHeight}px` }}
                      />
                      <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                        {t(`daysShort.${bar.dayOfWeek}`)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Signals 2-Column Cards */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[oklch(0.17_0.032_255)]">
                  {locale === 'en' ? 'Signals' : 'Ringkasan'}
                </h2>
                <Link to="/habits" className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  {locale === 'en' ? 'See all' : 'Lihat semua'}
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[20px] bg-[var(--accent-soft)]/80 border border-[var(--accent)]/15 p-4">
                  <span className="inline-flex h-8 w-8 rounded-full bg-[var(--surface)] text-[var(--accent)] items-center justify-center mb-3">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                    </svg>
                  </span>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {locale === 'en' ? 'Done today' : 'Selesai hari ini'}
                  </p>
                  <p className="text-lg font-bold text-[oklch(0.17_0.032_255)] font-tabular mt-0.5">
                    {summary.completed} / {summary.total}
                  </p>
                  <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                    {locale === 'en' ? 'Daily focus' : 'Jadwal aktif'}
                  </p>
                </div>

                <div className="rounded-[20px] bg-[var(--surface)] border border-[var(--border)] p-4">
                  <span className="inline-flex h-8 w-8 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] items-center justify-center mb-3">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.362 5.214A8.252 8.252 0 0 1 12 21 8.25 8.25 0 0 1 6.038 7.047 8.287 8.287 0 0 0 9 9.601a8.983 8.983 0 0 1 3.361-6.867 8.21 8.21 0 0 0 3 2.48Z" />
                    </svg>
                  </span>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {locale === 'en' ? 'Best streak' : 'Streak terbaik'}
                  </p>
                  <p className="text-lg font-bold text-[oklch(0.17_0.032_255)] font-tabular mt-0.5">
                    {maxBestStreak} {locale === 'en' ? 'days' : 'hari'}
                  </p>
                  <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                    {locale === 'en' ? 'Personal best' : 'Rekor aktif'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Desktop Progress Summary Card (tidak diubah) */}
          <section className="hidden md:block rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="flex items-center justify-between gap-4 mb-2.5">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                  {t('today.progressLabel')}
                </span>
                <p className="text-sm font-semibold text-[var(--ink)] mt-0.5 font-tabular">
                  {t('today.completedOf')
                    .replace('{completed}', summary.completed)
                    .replace('{total}', summary.total)}
                </p>
              </div>
              <span className="text-xl font-bold text-[var(--accent-ink)] font-tabular">
                {summary.percentage}%
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300 ease-out"
                style={{ width: `${summary.percentage}%` }}
              />
            </div>

            {summary.total > 0 && summary.completed === summary.total && (
              <div className="mt-4 rounded-lg bg-[var(--success-soft)] px-3.5 py-2.5 text-sm text-[var(--success)] font-medium">
                {t('today.allDoneTitle')} — {t('today.allDoneSubtitle')}
              </div>
            )}
          </section>

          {/* Pending Habits */}
          {pendingHabits.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-sm font-semibold text-[var(--ink-muted)]">
                {t('today.pendingSection')} ({pendingHabits.length})
              </h2>
              <div className="space-y-2.5">
                {pendingHabits.map((item) => (
                  <TodayHabitRow
                    key={item.habit.id}
                    item={item}
                    busy={togglingId === item.habit.id}
                    onToggle={() => handleToggleCheckin(item)}
                    onEdit={() => {
                      setEditingHabit(item.habit);
                      setModalOpen(true);
                    }}
                    formatFrequencyBadge={formatFrequencyBadge}
                    t={t}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Completed Habits */}
          {completedHabits.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-sm font-semibold text-[var(--ink-muted)]">
                {t('today.completedSection')} ({completedHabits.length})
              </h2>
              <div className="space-y-2.5">
                {completedHabits.map((item) => (
                  <TodayHabitRow
                    key={item.habit.id}
                    item={item}
                    busy={togglingId === item.habit.id}
                    onToggle={() => handleToggleCheckin(item)}
                    onEdit={() => {
                      setEditingHabit(item.habit);
                      setModalOpen(true);
                    }}
                    formatFrequencyBadge={formatFrequencyBadge}
                    t={t}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Modal Tambah / Edit */}
      <HabitFormModal
        open={modalOpen}
        initialHabit={editingHabit}
        onClose={() => setModalOpen(false)}
        onSaved={(_, isEdit) => {
          showToast(isEdit ? t('habitForm.updatedToast') : t('habitForm.createdToast'));
          fetchToday();
        }}
      />

      {/* Toast Notification with Undo */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:w-auto sm:min-w-[300px] z-50 rounded-xl bg-[oklch(0.22_0.03_255)] text-white px-4 py-3 flex items-center justify-between gap-4 shadow-md"
        >
          <span className="text-sm font-medium">{toast.message}</span>
          {toast.undoAction && (
            <button
              type="button"
              onClick={() => {
                const action = toast.undoAction;
                setToast(null);
                action();
              }}
              className="btn-press shrink-0 text-xs font-bold uppercase tracking-wide text-blue-300 hover:text-white px-2 py-1 rounded cursor-pointer"
            >
              {t('today.undo')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function TodayHabitRow({ item, busy, onToggle, onEdit, formatFrequencyBadge, t }) {
  const { habit, is_completed_today: completed, stats } = item;
  const colorCfg = getColorClasses(habit.color);
  const streakLabel =
    stats.streak_unit === 'weeks'
      ? t('today.streakWeeks').replace('{count}', stats.current_streak)
      : t('today.streakDays').replace('{count}', stats.current_streak);

  return (
    <article
      className={`rounded-xl border px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
        completed
          ? 'border-[var(--border)] bg-[var(--surface-subtle)]/70'
          : 'border-[var(--border)] bg-[var(--surface)]'
      }`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className={`h-10 w-10 shrink-0 rounded-lg border flex items-center justify-center ${colorCfg.bg} ${colorCfg.text} ${colorCfg.border}`}
        >
          <HabitIcon name={habit.icon} className="w-5 h-5" />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to={`/habits/${habit.id}`}
              className={`text-sm font-semibold truncate hover:underline underline-offset-4 ${
                completed ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink)]'
              }`}
            >
              {habit.name}
            </Link>
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit ${habit.name}`}
              className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] px-1.5 py-0.5 rounded hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              Edit
            </button>
          </div>

          <p className="text-xs text-[var(--ink-muted)] mt-0.5 flex items-center gap-1.5 flex-wrap">
            <span>{t(`categories.${habit.category}`)}</span>
            <span>·</span>
            <span>{formatFrequencyBadge(habit)}</span>
            <span>·</span>
            <span className="font-tabular font-medium text-[var(--ink)]">{streakLabel}</span>
            {habit.frequency_type === 'weekly_target' && (
              <>
                <span>·</span>
                <span className="font-tabular">
                  {t('today.weeklyProgress')
                    .replace('{done}', stats.completed_days_7d)
                    .replace('{target}', stats.scheduled_days_7d)}
                </span>
              </>
            )}
          </p>
        </div>
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={onToggle}
        aria-label={completed ? t('today.markUndone') : t('today.markDone')}
        aria-pressed={completed}
        className={`btn-press shrink-0 h-11 w-11 rounded-xl border flex items-center justify-center cursor-pointer disabled:opacity-50 ${
          completed
            ? 'bg-[var(--success)] border-[var(--success)] text-white'
            : 'bg-[var(--surface)] border-[var(--border-strong)] text-transparent hover:border-[var(--accent)]'
        }`}
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
        </svg>
      </button>
    </article>
  );
}
