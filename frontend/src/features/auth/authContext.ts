import { createContext, useContext } from 'react';
import type { LoginRequest, RegisterRequest, UserSummary } from '@/types/auth';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthContextValue {
  status: AuthStatus;
  user: UserSummary | null;
  isAuthenticated: boolean;
  sessionNotice: string | null;
  clearSessionNotice: () => void;
  login: (payload: LoginRequest) => Promise<UserSummary>;
  register: (payload: RegisterRequest) => Promise<UserSummary>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<UserSummary | null>;
  syncUser: (nextUser: UserSummary) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
