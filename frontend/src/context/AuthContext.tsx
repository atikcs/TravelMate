"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  authApi,
  readStoredAuth,
  subscribeAuthChange,
  writeStoredAuth,
  type StoredAuth,
  type UserProfileDto,
} from "@/lib/api";

interface AuthContextValue {
  user: UserProfileDto | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  hydrated: boolean;
  login: (email: string, password: string) => Promise<UserProfileDto>;
  register: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<UserProfileDto>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<StoredAuth | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setAuth(readStoredAuth());
      setHydrated(true);
    });
    const unsubscribe = subscribeAuthChange((next) => {
      setAuth(next);
    });
    return () => {
      window.cancelAnimationFrame(rafId);
      unsubscribe();
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.login(email, password);
    const stored: StoredAuth = {
      accessToken: res.accessToken,
      refreshToken: res.refreshToken,
      expiresAt: res.expiresAt,
      user: res.user,
    };
    writeStoredAuth(stored);
    return res.user;
  }, []);

  const register = useCallback(
    async (fullName: string, email: string, password: string) => {
      const res = await authApi.register(fullName, email, password);
      const stored: StoredAuth = {
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        expiresAt: res.expiresAt,
        user: res.user,
      };
      writeStoredAuth(stored);
      return res.user;
    },
    []
  );

  const logout = useCallback(async () => {
    const current = readStoredAuth();
    writeStoredAuth(null);
    try {
      await authApi.logout(current?.refreshToken);
    } catch {
      // Clear local session even if backend logout fails.
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: auth?.user ?? null,
        accessToken: auth?.accessToken ?? null,
        isAuthenticated: Boolean(auth?.accessToken),
        hydrated,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
