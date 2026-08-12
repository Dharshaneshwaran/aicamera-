"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import { apiClient } from "@/services/api";

type AuthUser = {
  id?: number;
  name: string;
  email: string;
  role: string;
};

type AuthSnapshot = {
  user: AuthUser | null;
  token: string | null;
  refreshToken: string | null;
};

type AuthContextValue = AuthSnapshot & {
  login: (payload: { token: string; refreshToken?: string; user: AuthUser; rememberMe?: boolean }) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const TOKEN_KEY = "safeguard.token";
const REFRESH_TOKEN_KEY = "safeguard.refresh_token";
const USER_KEY = "safeguard.user";
const AUTH_EVENT = "safeguard-auth-change";
const DEFAULT_SNAPSHOT: AuthSnapshot = { token: null, user: null, refreshToken: null };

// Module-level cache to ensure referential stability
let cachedSnapshot: AuthSnapshot = DEFAULT_SNAPSHOT;
let lastToken: string | null | undefined = undefined;
let lastStoredUser: string | null | undefined = undefined;
let lastRefreshToken: string | null | undefined = undefined;

function getSnapshot(): AuthSnapshot {
  if (typeof window === "undefined") {
    return DEFAULT_SNAPSHOT;
  }

  const token = window.localStorage.getItem(TOKEN_KEY) ?? window.sessionStorage.getItem(TOKEN_KEY);
  const storedUser = window.localStorage.getItem(USER_KEY) ?? window.sessionStorage.getItem(USER_KEY);
  const refreshToken = window.localStorage.getItem(REFRESH_TOKEN_KEY) ?? window.sessionStorage.getItem(REFRESH_TOKEN_KEY);

  // Only create a new snapshot if the underlying values actually changed
  if (token === lastToken && storedUser === lastStoredUser && refreshToken === lastRefreshToken) {
    return cachedSnapshot;
  }

  lastToken = token;
  lastStoredUser = storedUser;
  lastRefreshToken = refreshToken;

  cachedSnapshot = {
    token,
    refreshToken,
    user: storedUser ? (JSON.parse(storedUser) as AuthUser) : null,
  };

  return cachedSnapshot;
}

function getServerSnapshot(): AuthSnapshot {
  return DEFAULT_SNAPSHOT;
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(AUTH_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(AUTH_EVENT, callback);
  };
}

function emitAuthChange() {
  // Invalidate cache so next getSnapshot() picks up fresh values
  lastToken = undefined;
  lastStoredUser = undefined;
  lastRefreshToken = undefined;
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const login = useCallback(
    (payload: { token: string; refreshToken?: string; user: AuthUser; rememberMe?: boolean }) => {
      const store = payload.rememberMe !== false ? window.localStorage : window.sessionStorage;
      const otherStore = payload.rememberMe !== false ? window.sessionStorage : window.localStorage;

      store.setItem(TOKEN_KEY, payload.token);
      store.setItem(USER_KEY, JSON.stringify(payload.user));
      if (payload.refreshToken) {
        store.setItem(REFRESH_TOKEN_KEY, payload.refreshToken);
      }
      otherStore.removeItem(TOKEN_KEY);
      otherStore.removeItem(USER_KEY);
      otherStore.removeItem(REFRESH_TOKEN_KEY);
      emitAuthChange();
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await apiClient.post("/auth/logout");
    } catch {
      // ignore
    }
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
    window.sessionStorage.removeItem(TOKEN_KEY);
    window.sessionStorage.removeItem(USER_KEY);
    window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    emitAuthChange();
    window.location.href = "/login";
  }, []);

  const value = useMemo(
    () => ({ user: snapshot.user, token: snapshot.token, refreshToken: snapshot.refreshToken, login, logout }),
    [snapshot, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
