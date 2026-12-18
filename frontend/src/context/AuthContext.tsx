import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authApi, UNAUTHORIZED_EVENT, usersApi } from '../lib/api';
import { clearStoredAuth, getStoredAuth, setStoredAuth } from '../lib/authStorage';
import type { AuthResponse, LoginInput, RegisterInput, UserProfile } from '../lib/types';

export interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isOperator: boolean;
  isAdmin: boolean;
  login: (input: LoginInput) => Promise<UserProfile>;
  register: (input: RegisterInput) => Promise<UserProfile>;
  logout: () => Promise<void>;
  updateUser: (user: UserProfile) => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function persist(response: AuthResponse): void {
  setStoredAuth({
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
    expiresAt: response.expiresAt,
    user: response.user,
  });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => getStoredAuth()?.user ?? null);
  const [isLoading, setIsLoading] = useState<boolean>(() => getStoredAuth() !== null);

  // Restore the session on mount and confirm it with the API.
  useEffect(() => {
    if (!getStoredAuth()) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const fresh = await usersApi.me();
        if (cancelled) return;
        setUser(fresh);
        const latest = getStoredAuth();
        if (latest) setStoredAuth({ ...latest, user: fresh });
      } catch {
        if (cancelled) return;
        clearStoredAuth();
        setUser(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // The API layer fires this after a failed refresh or repeated 401.
  useEffect(() => {
    const handleUnauthorized = () => {
      clearStoredAuth();
      setUser(null);
      setIsLoading(false);
    };
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  const login = useCallback(async (input: LoginInput): Promise<UserProfile> => {
    const response = await authApi.login(input);
    persist(response);
    setUser(response.user);
    return response.user;
  }, []);

  const register = useCallback(async (input: RegisterInput): Promise<UserProfile> => {
    const response = await authApi.register(input);
    persist(response);
    setUser(response.user);
    return response.user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    const refreshToken = getStoredAuth()?.refreshToken ?? null;
    try {
      await authApi.logout(refreshToken);
    } catch {
      // Best-effort server revocation; always end the local session.
    } finally {
      clearStoredAuth();
      setUser(null);
    }
  }, []);

  const updateUser = useCallback((next: UserProfile): void => {
    setUser(next);
    const stored = getStoredAuth();
    if (stored) setStoredAuth({ ...stored, user: next });
  }, []);

  const roles = user?.roles ?? [];
  const isAdmin = roles.includes('Admin');
  const isOperator = isAdmin || roles.includes('Transport Operator');
  const isAuthenticated = user !== null;

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated,
      isLoading,
      isOperator,
      isAdmin,
      login,
      register,
      logout,
      updateUser,
    }),
    [user, isAuthenticated, isLoading, isOperator, isAdmin, login, register, logout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
