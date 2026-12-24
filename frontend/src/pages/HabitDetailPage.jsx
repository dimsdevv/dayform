import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { HabitFormModal } from '../components/HabitFormModal';
import { HabitIcon, getColorClasses } from '../components/HabitVisuals';
import { useAuth } from '../context/AuthContext';
import { ApiError, apiRequest } from '../lib/api';

function formatShortDate(dateStr) {
  const [, m, d] = dateStr.split('-').map(Number);
  return `${d}/${m}`;
}

export function HabitDetailPage() {
  const { id } = useParams();
  const { t } = useAuth();

  const [habit, setHabit] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingDate, setTogglingDate] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/habits/${id}`);
      setHabit(data.habit);
      setStats(data.stats);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('habitDetail.loadError'));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  async function handleBackfillToggle(dayEntry) {
    if (!habit || habit.archived_at) return;
    setTogglingDate(dayEntry.date);
    try {
      const res = await apiRequest(`/habits/${habit.id}/checkin`, {
        method: 'POST',
        body: { date: dayEntry.date },
      });
      setStats(res.stats);
      setToast(res.message);
    } catch (err) {
      setToast(err instanceof ApiError ? err.message : t('app.networkError'));
    } finally {
      setTogglingDate('');
    }
  }

  if (loading) {
    return (
      <div className="space-y-5 animate-pulse" aria-busy="true">
        <div className="h-6 w-40 rounded bg-[var(--surface-subtle)]" />
        <div className="h-24 rounded-xl bg-[var(--surface)] border border-[var(--border)]" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-[var(--surface)] border border-[var(--border)]" />
          ))}
        </div>
        <div className="h-40 rounded-xl bg-[var(--surface)] border border-[var(--border)]" />
      </div>
    );
  }

  if (error || !habit || !stats) {
    return (
      <div className="space-y-4">
        <Link to="/habits" className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-ink)] hover:underline">
          ← {t('habitDetail.backToHabits')}
        </Link>
        <div role="alert" className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] p-5 flex items-center justify-between gap-4">
          <p className="text-sm font-medium text-[var(--danger)]">{error || t('habitDetail.loadError')}</p>
          <button
            type="button"
            onClick={fetchDetail}
            className="btn-press px-4 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border-strong)] text-sm font-semibold text-[var(--ink)] min-h-[44px] cursor-pointer"
          >
            {t('app.retry')}
          </button>
        </div>
      </div>
    );
  }

  const colorCfg = getColorClasses(habit.color);
  const unitLabel = stats.streak_unit === 'weeks' ? t('today.streakWeeks') : t('today.streakDays');
  const isArchived = Boolean(habit.archived_at);

  return (
    <div className="space-y-6">
      <Link to="/habits" className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-ink)] hover:underline">
        ← {t('habitDetail.backToHabits')}
      </Link>

      {/* Header Kebiasaan */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className={`h-12 w-12 shrink-0 rounded-xl border flex items-center justify-center ${colorCfg.bg} ${colorCfg.text} ${colorCfg.border}`}>
            <HabitIcon name={habit.icon} className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-[var(--ink)]">{habit.name}</h1>
            {habit.description && (
              <p className="text-sm text-[var(--ink-muted)] mt-0.5">{habit.description}</p>
            )}
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              {t(`categories.${habit.category}`)} ·{' '}
              {habit.frequency_type === 'weekly_target'
                ? t('frequencies.weekly_target').replace('{count}', habit.target_per_week ?? 1)
                : t(`frequencies.${habit.frequency_type}`)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="btn-press px-4 py-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)] min-h-[44px] cursor-pointer"
        >
          {t('habits.edit')}
        </button>
      </section>

      {/* 3 Stat Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <span className="text-xs font-medium text-[var(--ink-muted)]">{t('habitDetail.currentStreak')}</span>
          <p className="text-2xl font-bold text-[var(--ink)] mt-1 font-tabular">
            {unitLabel.replace('{count}', stats.current_streak)}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <span className="text-xs font-medium text-[var(--ink-muted)]">{t('habitDetail.bestStreak')}</span>
          <p className="text-2xl font-bold text-[var(--ink)] mt-1 font-tabular">
            {unitLabel.replace('{count}', stats.best_streak)}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <span className="text-xs font-medium text-[var(--ink-muted)]">{t('habitDetail.last7Days')}</span>
          <p className="text-2xl font-bold text-[var(--accent-ink)] mt-1 font-tabular">
            {stats.completed_days_7d}/{stats.scheduled_days_7d} ({stats.completion_rate_7d}%)
          </p>
        </div>
      </section>

      {/* Riwayat & Backfill 7 Hari Terakhir */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[var(--ink)]">{t('habitDetail.historyTitle')}</h2>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            {isArchived ? t('habitDetail.historyArchivedHint') : t('habitDetail.historyHint')}
          </p>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
          {stats.history_7_days.map((day) => {
            const busy = togglingDate === day.date;
            return (
              <button
                key={day.date}
                type="button"
                disabled={busy || isArchived}
                onClick={() => handleBackfillToggle(day)}
                aria-pressed={day.is_completed}
                aria-label={`${t(`daysShort.${day.day_of_week}`)} ${formatShortDate(day.date)}`}
                className={`btn-press rounded-xl border p-2 sm:p-3 flex flex-col items-center justify-center gap-1.5 min-h-[82px] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                  day.is_completed
                    ? 'border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)]'
                    : day.is_today
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50 text-[var(--ink)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span className="text-[11px] font-semibold">
                  {day.is_today ? t('habitDetail.todayBadge') : t(`daysShort.${day.day_of_week}`)}
                </span>
                <span className="text-xs font-tabular">{formatShortDate(day.date)}</span>
                <span
                  className={`h-6 w-6 rounded-full flex items-center justify-center border ${
                    day.is_completed
                      ? 'bg-[var(--success)] border-[var(--success)] text-white'
                      : 'bg-[var(--surface)] border-[var(--border-strong)] text-transparent'
                  }`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                  </svg>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <HabitFormModal
        open={modalOpen}
        initialHabit={habit}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          setToast(t('habitForm.updatedToast'));
          fetchDetail();
        }}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:w-auto sm:min-w-[280px] z-50 rounded-xl bg-[oklch(0.22_0.03_255)] text-white px-4 py-3 text-sm font-medium shadow-md"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
