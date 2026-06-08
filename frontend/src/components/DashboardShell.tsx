// DashboardShell.tsx — Shared layout for all role dashboards
// ─────────────────────────────────────────────────────────────────────────────

import { useNavigate } from 'react-router-dom';
import { useSession } from '@/hooks/useSession';
import type { ReactNode } from 'react';

const ROLE_LABELS: Record<string, string> = {
  SUPERADMIN: 'Super Admin',
  INSTRUCTOR: 'Instructor',
  STUDENT: 'Student',
  OPERATOR: 'Operator',
  GUEST: 'Guest',
};

const ROLE_COLORS: Record<string, string> = {
  SUPERADMIN: 'text-red-400 bg-red-950/40 border-red-800/50',
  INSTRUCTOR: 'text-amber-400 bg-amber-950/40 border-amber-800/50',
  STUDENT:    'text-emerald-400 bg-emerald-950/40 border-emerald-800/50',
  OPERATOR:   'text-sky-400 bg-sky-950/40 border-sky-800/50',
  GUEST:      'text-slate-400 bg-slate-800/40 border-slate-700/50',
};

interface DashboardShellProps {
  title: string;
  children?: ReactNode;
}

export default function DashboardShell({ title, children }: DashboardShellProps) {
  const navigate = useNavigate();
  const { user, loading, isAuthenticated, logout } = useSession();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null; // ProtectedRoute handles the redirect; this is just a safety net
  }

  const roleBadge = ROLE_COLORS[user.role] ?? ROLE_COLORS.GUEST;
  const roleLabel = ROLE_LABELS[user.role] ?? user.role;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top nav */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-lg font-bold tracking-tight">XARC Nexus Hub</span>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${roleBadge}`}>
              {roleLabel}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-400 hidden sm:block">{user.email}</span>
            <button
              id="logout-button"
              onClick={handleLogout}
              className="text-sm text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg px-3 py-1.5 transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="mx-auto max-w-6xl px-6 py-10">
        <h1 className="text-3xl font-bold mb-2">{title}</h1>

        {/* Session info card */}
        <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <InfoCard label="User ID"      value={user.id} mono />
          <InfoCard label="Email"        value={user.email} />
          <InfoCard label="Role"         value={roleLabel} />
          <InfoCard
            label="Last seen"
            value={
              user.lastSeenAt
                ? new Date(user.lastSeenAt).toLocaleString()
                : 'This session'
            }
          />
        </div>

        {children && <div className="mt-8">{children}</div>}

        <p className="mt-12 text-center text-xs text-slate-600">
          Session is managed by Firebase Authentication · Tokens rotate automatically every hour
        </p>
      </main>
    </div>
  );
}

function InfoCard({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-4">
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      <p className={`text-sm text-slate-200 truncate ${mono ? 'font-mono' : 'font-medium'}`}>{value}</p>
    </div>
  );
}
