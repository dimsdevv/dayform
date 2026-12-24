import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HabitFormModal } from '../components/HabitFormModal';
import { HabitIcon, getColorClasses } from '../components/HabitVisuals';
import { useAuth } from '../context/AuthContext';
import { ApiError, apiRequest } from '../lib/api';

function HabitsSkeleton() {
  return (
    <div className="space-y-3 animate-pulse" aria-busy="true" aria-label="Memuat kebiasaan">
      {[1, 2, 3].map((idx) => (
        <div key={idx} className="h-24 rounded-xl bg-[var(--surface)] border border-[var(--border)]" />
      ))}
    </div>
  );
}

export function HabitsPage() {
  const { t } = useAuth();

  const [tab, setTab] = useState('active');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchHabits = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/habits?status=${tab}`);
      setItems(data.habits || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('habits.loadError'));
    } finally {
      setLoading(false);
    }
  }, [tab, t]);

  useEffect(() => {
    fetchHabits();
  }, [fetchHabits]);

  async function handleArchive(habit) {
    setBusyId(habit.id);
    try {
      await apiRequest(`/habits/${habit.id}/archive`, { method: 'PATCH' });
      setToast(t('habits.archivedToast').replace('{name}', habit.name));
      fetchHabits();
    } catch (err) {
      setToast(err instanceof ApiError ? err.message : t('app.networkError'));
    } finally {
      setBusyId(null);
    }
  }

  async function handleRestore(habit) {
    setBusyId(habit.id);
    try {
      await apiRequest(`/habits/${habit.id}/restore`, { method: 'PATCH' });
      setToast(t('habits.restoredToast').replace('{name}', habit.name));
      fetchHabits();
    } catch (err) {
      setToast(err instanceof ApiError ? err.message : t('app.networkError'));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/habits/${deleteTarget.id}`, { method: 'DELETE' });
      const deletedName = deleteTarget.name;
      setDeleteTarget(null);
      setToast(t('habits.deletedToast').replace('{name}', deletedName));
      fetchHabits();
    } catch (err) {
      setToast(err instanceof ApiError ? err.message : t('app.networkError'));
    } finally {
      setDeleting(false);
    }
  }

  function formatFrequencyBadge(habit) {
    if (habit.frequency_type === 'weekly_target') {
      return t('frequencies.weekly_target').replace('{count}', habit.target_per_week ?? 1);
    }
    if (habit.frequency_type === 'specific_days' && habit.target_days?.length) {
      return habit.target_days.map((d) => t(`daysShort.${d}`)).join(', ');
    }
    return t(`frequencies.${habit.frequency_type}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">{t('habits.title')}</h1>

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

      {/* Tabs Aktif / Diarsipkan */}
      <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-1" role="tablist">
        {[
          { key: 'active', label: t('habits.tabActive') },
          { key: 'archived', label: t('habits.tabArchived') },
        ].map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.key)}
              className={`btn-press px-4 py-2 rounded-md text-sm font-semibold min-h-[40px] cursor-pointer ${
                active
                  ? 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--border)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)] border border-transparent'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {loading && <HabitsSkeleton />}

      {!loading && error && (
        <div role="alert" className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-sm font-medium text-[var(--danger)]">{error}</p>
          <button
            type="button"
            onClick={fetchHabits}
            className="btn-press px-4 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border-strong)] text-sm font-semibold text-[var(--ink)] min-h-[44px] cursor-pointer"
          >
            {t('app.retry')}
          </button>
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <h2 className="text-base font-bold text-[var(--ink)]">
            {tab === 'active' ? t('habits.emptyActiveTitle') : t('habits.emptyArchivedTitle')}
          </h2>
          <p className="text-sm text-[var(--ink-muted)] mt-1.5 max-w-sm mx-auto">
            {tab === 'active' ? t('habits.emptyActiveSubtitle') : t('habits.emptyArchivedSubtitle')}
          </p>
          {tab === 'active' && (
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
          )}
        </section>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="space-y-3">
          {items.map(({ habit, stats }) => {
            const colorCfg = getColorClasses(habit.color);
            const isBusy = busyId === habit.id;
            const streakLabel =
              stats.streak_unit === 'weeks'
                ? t('today.streakWeeks').replace('{count}', stats.current_streak)
                : t('today.streakDays').replace('{count}', stats.current_streak);

            return (
              <article
                key={habit.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`h-10 w-10 shrink-0 rounded-lg border flex items-center justify-center ${colorCfg.bg} ${colorCfg.text} ${colorCfg.border}`}
                  >
                    <HabitIcon name={habit.icon} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <Link
                      to={`/habits/${habit.id}`}
                      className="text-base font-semibold text-[var(--ink)] hover:text-[var(--accent-ink)] hover:underline underline-offset-4 block truncate"
                    >
                      {habit.name}
                    </Link>
                    {habit.description && (
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5 line-clamp-1">
                        {habit.description}
                      </p>
                    )}
                    <p className="text-xs text-[var(--ink-muted)] mt-1 flex items-center gap-1.5 flex-wrap">
                      <span>{t(`categories.${habit.category}`)}</span>
                      <span>·</span>
                      <span>{formatFrequencyBadge(habit)}</span>
                      <span>·</span>
                      <span className="font-tabular font-medium text-[var(--ink)]">{streakLabel}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap sm:shrink-0">
                  <Link
                    to={`/habits/${habit.id}`}
                    className="btn-press px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)] min-h-[40px] inline-flex items-center"
                  >
                    {t('habits.viewDetail')}
                  </Link>

                  {tab === 'active' ? (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setEditingHabit(habit);
                          setModalOpen(true);
                        }}
                        className="btn-press px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)] min-h-[40px] cursor-pointer disabled:opacity-50"
                      >
                        {t('habits.edit')}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleArchive(habit)}
                        className="btn-press px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] min-h-[40px] cursor-pointer disabled:opacity-50"
                      >
                        {t('habits.archive')}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRestore(habit)}
                        className="btn-press px-3 py-2 rounded-lg border border-[var(--accent)]/30 bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent-ink)] min-h-[40px] cursor-pointer disabled:opacity-50"
                      >
                        {t('habits.restore')}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setDeleteTarget(habit)}
                        className="btn-press px-3 py-2 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-xs font-semibold text-[var(--danger)] min-h-[40px] cursor-pointer disabled:opacity-50"
                      >
                        {t('habits.deletePermanent')}
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <HabitFormModal
        open={modalOpen}
        initialHabit={editingHabit}
        onClose={() => setModalOpen(false)}
        onSaved={(_, isEdit) => {
          setToast(isEdit ? t('habitForm.updatedToast') : t('habitForm.createdToast'));
          fetchHabits();
        }}
      />

      {/* Dialog Konfirmasi Hapus Permanen (Figure & Ground) */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-habit-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setDeleteTarget(null);
          }}
        >
          <div className="w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
            <h2 id="delete-habit-title" className="text-base font-bold text-[var(--ink)]">
              {t('habits.deleteModalTitle')}
            </h2>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
              {t('habits.deleteModalBody').replace('{name}', deleteTarget.name)}
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="btn-press px-4 py-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-sm font-medium text-[var(--ink)] min-h-[44px] cursor-pointer"
              >
                {t('app.cancel')}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteConfirm}
                className="btn-press px-4 py-2.5 rounded-lg bg-[var(--danger)] text-sm font-semibold text-white min-h-[44px] cursor-pointer disabled:opacity-60"
              >
                {deleting ? t('habits.deleting') : t('habits.deleteConfirm')}
              </button>
            </div>
          </div>
        </div>
      )}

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
