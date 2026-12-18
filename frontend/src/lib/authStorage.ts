import type { UserProfile } from './types';

export const AUTH_STORAGE_KEY = 'travelmate.auth.v1';

export interface StoredAuth {
  accessToken: string;
  refreshToken: string;
  /** ISO timestamp returned by the API as `expiresAt`. */
  expiresAt: string;
  user: UserProfile;
}

const isStoredAuth = (value: unknown): value is StoredAuth => {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.accessToken === 'string' &&
    typeof v.refreshToken === 'string' &&
    typeof v.expiresAt === 'string' &&
    !!v.user &&
    typeof v.user === 'object' &&
    typeof (v.user as Record<string, unknown>).id === 'string' &&
    Array.isArray((v.user as Record<string, unknown>).roles)
  );
};

export function getStoredAuth(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isStoredAuth(parsed)) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    clearStoredAuth();
    return null;
  }
}

export function setStoredAuth(auth: StoredAuth): void {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
  } catch {
    // Storage full or unavailable (private mode): the session still works in memory.
  }
}

export function clearStoredAuth(): void {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore storage access errors.
  }
}
