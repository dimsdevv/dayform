import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ApiError, apiRequest } from '../lib/api';
import {
  HABIT_CATEGORIES,
  HABIT_COLORS,
  HABIT_ICONS,
  HabitIcon,
} from './HabitVisuals';

export function HabitFormModal({ open, initialHabit = null, onClose, onSaved }) {
  const { t } = useAuth();
  const nameInputRef = useRef(null);
  const isEdit = Boolean(initialHabit);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('general');
  const [icon, setIcon] = useState('sparkles');
  const [color, setColor] = useState('blue');
  const [frequencyType, setFrequencyType] = useState('daily');
  const [targetDays, setTargetDays] = useState([1, 3, 5]);
  const [targetPerWeek, setTargetPerWeek] = useState(3);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');

  useEffect(() => {
    if (!open) return;

    setName(initialHabit?.name ?? '');
    setDescription(initialHabit?.description ?? '');
    setCategory(initialHabit?.category ?? 'general');
    setIcon(initialHabit?.icon ?? 'sparkles');
    setColor(initialHabit?.color ?? 'blue');
    setFrequencyType(initialHabit?.frequency_type ?? 'daily');
    setTargetDays(
      initialHabit?.target_days?.length ? initialHabit.target_days : [1, 3, 5]
    );
    setTargetPerWeek(initialHabit?.target_per_week ?? 3);
    setFieldErrors({});
    setGeneralError('');

    const timer = setTimeout(() => {
      nameInputRef.current?.focus();
    }, 30);

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, initialHabit, onClose]);

  if (!open) return null;

  function toggleDay(day) {
    setTargetDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    setGeneralError('');

    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      category,
      icon,
      color,
      frequency_type: frequencyType,
      ...(frequencyType === 'specific_days' ? { target_days: targetDays } : {}),
      ...(frequencyType === 'weekly_target' ? { target_per_week: Number(targetPerWeek) } : {}),
    };

    try {
      const data = isEdit
        ? await apiRequest(`/habits/${initialHabit.id}`, { method: 'PUT', body: payload })
        : await apiRequest('/habits', { method: 'POST', body: payload });

      onSaved(data.habit, isEdit);
      onClose();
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
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg bg-[var(--surface)] rounded-t-2xl sm:rounded-xl border border-[var(--border)] max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-[var(--surface)] border-b border-[var(--border)] px-5 py-4 flex items-center justify-between">
          <h2 id="habit-modal-title" className="text-base font-bold text-[var(--ink)]">
            {isEdit ? t('habitForm.editTitle') : t('habitForm.createTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('app.close')}
            className="btn-press h-9 w-9 inline-flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4" noValidate>
          {generalError && (
            <div role="alert" className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
              {generalError}
            </div>
          )}

          <div>
            <label htmlFor="habit-name" className="block text-sm font-medium text-[var(--ink)] mb-1.5">
              {t('habitForm.nameLabel')}
            </label>
            <input
              ref={nameInputRef}
              id="habit-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('habitForm.namePlaceholder')}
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
            <label htmlFor="habit-desc" className="block text-sm font-medium text-[var(--ink)] mb-1.5">
              {t('habitForm.descriptionLabel')}
            </label>
            <input
              id="habit-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('habitForm.descriptionPlaceholder')}
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] min-h-[44px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="habit-category" className="block text-sm font-medium text-[var(--ink)] mb-1.5">
                {t('habitForm.categoryLabel')}
              </label>
              <select
                id="habit-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] min-h-[44px]"
              >
                {HABIT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t(`categories.${cat}`)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-sm font-medium text-[var(--ink)] mb-1.5">
                {t('habitForm.colorLabel')}
              </span>
              <div className="flex items-center gap-2 min-h-[44px]">
                {Object.entries(HABIT_COLORS).map(([key, cfg]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setColor(key)}
                    aria-label={cfg.label}
                    aria-pressed={color === key}
                    className={`btn-press h-8 w-8 rounded-full flex items-center justify-center cursor-pointer border-2 ${
                      color === key ? 'border-[var(--ink)] scale-105' : 'border-transparent'
                    }`}
                  >
                    <span className={`h-5 w-5 rounded-full ${cfg.dot}`} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-[var(--ink)] mb-1.5">
              {t('habitForm.iconLabel')}
            </span>
            <div className="grid grid-cols-6 gap-2">
              {HABIT_ICONS.map((iconKey) => (
                <button
                  key={iconKey}
                  type="button"
                  onClick={() => setIcon(iconKey)}
                  aria-label={iconKey}
                  aria-pressed={icon === iconKey}
                  className={`btn-press h-11 rounded-lg border flex items-center justify-center cursor-pointer ${
                    icon === iconKey
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <HabitIcon name={iconKey} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-[var(--ink)] mb-1.5">
              {t('habitForm.frequencyLabel')}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'daily', label: t('habitForm.freqDaily') },
                { key: 'specific_days', label: t('habitForm.freqSpecificDays') },
                { key: 'weekly_target', label: t('habitForm.freqWeeklyTarget') },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setFrequencyType(opt.key)}
                  aria-pressed={frequencyType === opt.key}
                  className={`btn-press px-2.5 py-2.5 rounded-lg border text-xs font-semibold min-h-[44px] cursor-pointer ${
                    frequencyType === opt.key
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {frequencyType === 'specific_days' && (
            <div>
              <span className="block text-sm font-medium text-[var(--ink)] mb-1.5">
                {t('habitForm.targetDaysLabel')}
              </span>
              <div className="grid grid-cols-7 gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                  const selected = targetDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      aria-pressed={selected}
                      className={`btn-press h-11 rounded-lg border text-xs font-semibold cursor-pointer ${
                        selected
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {t(`daysShort.${day}`)}
                    </button>
                  );
                })}
              </div>
              {fieldErrors.target_days && (
                <p className="mt-1.5 text-xs font-medium text-[var(--danger)]">{fieldErrors.target_days[0]}</p>
              )}
            </div>
          )}

          {frequencyType === 'weekly_target' && (
            <div>
              <label htmlFor="habit-weekly-target" className="block text-sm font-medium text-[var(--ink)] mb-1.5">
                {t('habitForm.targetPerWeekLabel')}
              </label>
              <select
                id="habit-weekly-target"
                value={targetPerWeek}
                onChange={(e) => setTargetPerWeek(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] min-h-[44px]"
              >
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <option key={n} value={n}>
                    {n}x / minggu
                  </option>
                ))}
              </select>
              {fieldErrors.target_per_week && (
                <p className="mt-1.5 text-xs font-medium text-[var(--danger)]">{fieldErrors.target_per_week[0]}</p>
              )}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={onClose}
              className="btn-press px-4 py-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] min-h-[44px] cursor-pointer"
            >
              {t('app.cancel')}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-press px-5 py-2.5 rounded-lg bg-[var(--accent)] text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 disabled:cursor-not-allowed min-h-[44px] cursor-pointer"
            >
              {submitting
                ? t('app.saving')
                : isEdit
                  ? t('habitForm.updateButton')
                  : t('habitForm.createButton')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
