// AuthContext.tsx — Session state manager for XARC Nexus Hub
// ─────────────────────────────────────────────────────────────────────────────
// Listens to Firebase onAuthStateChanged (the source of truth for session state).
// On login:  calls POST /auth/login to sync the user into Postgres and get the role.
// On logout: calls POST /auth/logout to revoke tokens server-side, then signs out.
// ─────────────────────────────────────────────────────────────────────────────

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signOut, type User as FirebaseUser } from 'firebase/auth';
import { auth } from '@/lib/firebase';

// ── Types ────────────────────────────────────────────────────────────────────

export type UserRole = 'SUPERADMIN' | 'INSTRUCTOR' | 'STUDENT' | 'OPERATOR' | 'GUEST';

export interface DbUser {
  id: string;
  email: string;
  role: UserRole;
  lastSeenAt: string | null;
}

export interface SessionState {
  /** Firebase user object (contains uid, email, getIdToken, etc.) */
  firebaseUser: FirebaseUser | null;
  /** The user record from your Postgres database (contains role) */
  dbUser: DbUser | null;
  /** True while the initial auth state is being determined (prevents flicker) */
  loading: boolean;
  /** Non-null when backend sync failed — shown on the login page */
  syncError: string | null;
  /** Call this to log out: revokes server tokens + Firebase signOut */
  logout: () => Promise<void>;
}

// ── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<SessionState | null>(null);

// ── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [dbUser, setDbUser] = useState<DbUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Cookie helpers
  const setSessionCookie = () => {
    document.cookie = 'xarc-session=1; path=/; max-age=3600; SameSite=Strict';
  };
  const clearSessionCookie = () => {
    document.cookie = 'xarc-session=; path=/; max-age=0; SameSite=Strict';
  };

  const syncWithBackend = useCallback(async (fbUser: FirebaseUser) => {
    setSyncError(null);
    try {
      const token = await fbUser.getIdToken();
      const baseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3001';

      const res = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setDbUser(data.user as DbUser);
        setSyncError(null);
        setSessionCookie();
      } else {
        // Backend rejected the token
        const body = await res.json().catch(() => ({}));
        const msg = body?.message ?? `Server error (${res.status})`;
        setSyncError(msg);
        setDbUser(null);
        clearSessionCookie();
        await signOut(auth);
      }
    } catch (err) {
      // Network error — backend is likely not running
      console.error('[AuthContext] Backend sync failed:', err);
      setSyncError(
        'Cannot reach the server. Please make sure the backend is running on port 3001.',
      );
      setDbUser(null);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        await syncWithBackend(fbUser);
      } else {
        setDbUser(null);
        setSyncError(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [syncWithBackend]);

  const logout = useCallback(async () => {
    try {
      if (firebaseUser) {
        const token = await firebaseUser.getIdToken();
        const baseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3001';
        await fetch(`${baseUrl}/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => {});
      }
    } finally {
      clearSessionCookie();
      await signOut(auth);
      setFirebaseUser(null);
      setDbUser(null);
      setSyncError(null);
    }
  }, [firebaseUser]);

  return (
    <AuthContext.Provider value={{ firebaseUser, dbUser, loading, syncError, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// ── Hook ─────────────────────────────────────────────────────────────────────

export function useAuth(): SessionState {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth() must be used inside <AuthProvider>');
  }
  return ctx;
}
