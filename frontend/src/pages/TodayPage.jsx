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
  const { locale, t } = useAuth();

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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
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
          {/* Progress Summary Card */}
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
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
