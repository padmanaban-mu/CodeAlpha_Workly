import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { authService, registerUnauthorizedHandler } from '@/services';
import type { LoginRequest, RegisterRequest, UserSummary } from '@/types/auth';
import { AuthContext, type AuthContextValue, type AuthStatus } from './authContext';

/**
 * Manages WORKLY's authenticated user session strictly in React state memory.
 * Hydrates via `GET /api/auth/me` (HttpOnly cookie), pre-initializes CSRF cookie,
 * and clears expired sessions on protected 401 responses without touching JWTs or web storage.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<UserSummary | null>(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const statusRef = useRef<AuthStatus>(status);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const hydrateSession = useCallback(async (): Promise<UserSummary | null> => {
    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
      setStatus('authenticated');
      return currentUser;
    } catch {
      setUser(null);
      setStatus('unauthenticated');
      return null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    // Pre-initialize CSRF token in parallel so subsequent auth POSTs have XSRF-TOKEN ready.
    void authService.initCsrf().catch(() => undefined);

    void authService
      .getCurrentUser()
      .then((currentUser) => {
        if (!cancelled) {
          setUser(currentUser);
          setStatus('authenticated');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUser(null);
          setStatus('unauthenticated');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return registerUnauthorizedHandler(() => {
      if (statusRef.current === 'authenticated') {
        setUser(null);
        setStatus('unauthenticated');
        setSessionNotice('Your session expired. Please sign in again.');
      }
    });
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  const login = useCallback(async (payload: LoginRequest): Promise<UserSummary> => {
    const loggedInUser = await authService.login(payload);
    setUser(loggedInUser);
    setStatus('authenticated');
    setSessionNotice(null);
    return loggedInUser;
  }, []);

  const register = useCallback(async (payload: RegisterRequest): Promise<UserSummary> => {
    const createdUser = await authService.register(payload);
    setUser(createdUser);
    setStatus('authenticated');
    setSessionNotice(null);
    return createdUser;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    await authService.logout();
    setUser(null);
    setStatus('unauthenticated');
    setSessionNotice(null);
  }, []);

  const syncUser = useCallback((nextUser: UserSummary) => {
    setUser({
      id: nextUser.id,
      fullName: nextUser.fullName,
      email: nextUser.email,
      jobTitle: nextUser.jobTitle,
      createdAt: nextUser.createdAt,
    });
    setStatus('authenticated');
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      isAuthenticated: status === 'authenticated' && user !== null,
      sessionNotice,
      clearSessionNotice,
      login,
      register,
      logout,
      refreshSession: hydrateSession,
      syncUser,
    }),
    [status, user, sessionNotice, clearSessionNotice, login, register, logout, hydrateSession, syncUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
