import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { api } from "../api/api";
import type { Session } from "../api/types";

// Demo only. With the real backend, prefer an httpOnly cookie set by Spring Boot
// over keeping a session in localStorage (safer against XSS).
const SESSION_KEY = "session";

interface AuthValue {
  session: Session | null;
  login: (identifier: string, password: string) => Promise<Session>;
  logout: () => void;
  passwordChanged: () => void;
  updateDisplayName: (name: string) => void;
}

const AuthContext = createContext<AuthValue | null>(null);

function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function saveSession(session: Session | null) {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // storage unavailable: the user will just have to log in again after a refresh
  }
}

// Where each kind of user lands after logging in.
export const homePath = (s: Session) => (s.role === "owner" ? "/houses" : s.mustChangePassword ? "/tenant/password" : "/tenant");

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(loadSession);

  const login = useCallback(async (identifier: string, password: string) => {
    const s = await api.login(identifier, password);
    saveSession(s);
    setSession(s);
    return s;
  }, []);

  const logout = useCallback(() => {
    saveSession(null);
    setSession(null);
  }, []);

  const passwordChanged = useCallback(() => {
    setSession((prev) => {
      if (!prev) return prev;
      const next = { ...prev, mustChangePassword: false };
      saveSession(next);
      return next;
    });
  }, []);

  const updateDisplayName = useCallback((name: string) => {
    setSession((prev) => {
      if (!prev) return prev;
      const next = { ...prev, displayName: name };
      saveSession(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ session, login, logout, passwordChanged, updateDisplayName }),
    [session, login, logout, passwordChanged, updateDisplayName],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}