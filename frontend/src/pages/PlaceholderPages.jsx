import { useAuth } from '../context/AuthContext';

function PlaceholderCard({ title, description }) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      <p className="text-sm text-slate-600 mt-2">{description}</p>
    </section>
  );
}

export function TodayPagePlaceholder() {
  const { t } = useAuth();
  return <PlaceholderCard title={t('pages.todayTitle')} description={t('pages.todayPlaceholder')} />;
}

export function HabitsPagePlaceholder() {
  const { t } = useAuth();
  return <PlaceholderCard title={t('pages.habitsTitle')} description={t('pages.habitsPlaceholder')} />;
}

export function HabitDetailPagePlaceholder() {
  const { t } = useAuth();
  return <PlaceholderCard title={t('pages.habitDetailTitle')} description={t('pages.habitDetailPlaceholder')} />;
}

export function SettingsPagePlaceholder() {
  const { t } = useAuth();
  return <PlaceholderCard title={t('pages.settingsTitle')} description={t('pages.settingsPlaceholder')} />;
}
