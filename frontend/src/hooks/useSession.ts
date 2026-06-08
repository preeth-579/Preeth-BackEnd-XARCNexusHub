// useSession.ts — Component-level session hook
// ─────────────────────────────────────────────────────────────────────────────
// A convenience wrapper around useAuth() that provides the session object with
// an additional helper: `isRole()` for clean RBAC checks in components.
// ─────────────────────────────────────────────────────────────────────────────

import { useAuth, type UserRole } from '@/context/AuthContext';

export interface Session {
  /** The Postgres user record (id, email, role, lastSeenAt) */
  user: NonNullable<ReturnType<typeof useAuth>['dbUser']> | null;
  /** True while session is being determined on mount */
  loading: boolean;
  /** True when the user is fully authenticated (Firebase + DB user loaded) */
  isAuthenticated: boolean;
  /** Check if the current user has one of the provided roles */
  isRole: (...roles: UserRole[]) => boolean;
  /** Log out the current user */
  logout: () => Promise<void>;
}

export function useSession(): Session {
  const { firebaseUser, dbUser, loading, logout } = useAuth();

  const isAuthenticated = !!firebaseUser && !!dbUser;

  const isRole = (...roles: UserRole[]): boolean => {
    if (!dbUser) return false;
    return roles.includes(dbUser.role);
  };

  return {
    user: dbUser,
    loading,
    isAuthenticated,
    isRole,
    logout,
  };
}
