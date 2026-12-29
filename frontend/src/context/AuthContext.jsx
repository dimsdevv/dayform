import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getTranslator } from '../i18n/useTranslation';
import {
  apiRequest,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const clearSession = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setNeedsOnboarding(false);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      return;
    }

    let cancelled = false;
    apiRequest('/auth/me')
      .then((data) => {
        if (!cancelled) {
          setUser(data.user);
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearSession();
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: credentials,
    });
    setStoredToken(data.token);
    const existing = await apiRequest('/habits?status=all').catch(() => ({ habits: [] }));
    const hasHabits = Array.isArray(existing.habits) && existing.habits.length > 0;
    setNeedsOnboarding(!hasHabits);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta';
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: {
        timezone: browserTimezone,
        locale: 'id',
        ...payload,
      },
    });
    setStoredToken(data.token);
    setNeedsOnboarding(true);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Abaikan error network saat logout; sesi lokal tetap dibersihkan
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const locale = user?.locale || 'id';
  const t = useMemo(() => getTranslator(locale), [locale]);

  const value = useMemo(
    () => ({
      user,
      loading,
      needsOnboarding,
      setNeedsOnboarding,
      locale,
      t,
      login,
      register,
      logout,
      setUser,
    }),
    [user, loading, needsOnboarding, locale, t, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
