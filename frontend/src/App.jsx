import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { GuestRoute, ProtectedRoute } from './components/RouteGuards';
import { AuthProvider } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import {
  HabitDetailPagePlaceholder,
  HabitsPagePlaceholder,
  SettingsPagePlaceholder,
} from './pages/PlaceholderPages';
import { RegisterPage } from './pages/RegisterPage';
import { TodayPage } from './pages/TodayPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route path="/today" element={<TodayPage />} />
              <Route path="/habits" element={<HabitsPagePlaceholder />} />
              <Route path="/habits/:id" element={<HabitDetailPagePlaceholder />} />
              <Route path="/settings" element={<SettingsPagePlaceholder />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/today" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
