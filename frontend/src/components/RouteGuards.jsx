import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function FullScreenLoader({ label }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="flex flex-col items-center gap-3 text-slate-600">
        <div
          className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600"
          aria-hidden="true"
        />
        <p className="text-sm font-medium">{label}</p>
      </div>
    </div>
  );
}

export function ProtectedRoute() {
  const { user, loading, t } = useAuth();

  if (loading) {
    return <FullScreenLoader label={t('app.loading')} />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export function GuestRoute() {
  const { user, loading, needsOnboarding, t } = useAuth();

  if (loading) {
    return <FullScreenLoader label={t('app.loading')} />;
  }

  if (user) {
    return <Navigate to={needsOnboarding ? '/onboarding' : '/today'} replace />;
  }

  return <Outlet />;
}
