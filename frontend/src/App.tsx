// App.tsx — Route definitions and protected route guard
// ─────────────────────────────────────────────────────────────────────────────

import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import type { ReactNode } from 'react';

// Pages
import HomePage from '@/pages/HomePage';
import LoginPage from '@/pages/LoginPage';
import StudentDashboard from '@/pages/StudentDashboard';
import InstructorDashboard from '@/pages/InstructorDashboard';
import SuperAdminDashboard from '@/pages/SuperAdminDashboard';

// ── Loading spinner shown while Firebase restores session ─────────────────────
function GlobalLoader() {
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

// ── Protected route — redirects to /login if not authenticated ─────────────────
interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: string[];
}

function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { firebaseUser, dbUser, loading } = useAuth();
  const location = useLocation();

  if (loading) return <GlobalLoader />;

  // Not logged in
  if (!firebaseUser || !dbUser) {
    return <Navigate to={`/login?from=${encodeURIComponent(location.pathname)}`} replace />;
  }

  // Role-based access check
  if (allowedRoles && !allowedRoles.includes(dbUser.role)) {
    // Redirect to their own dashboard
    const roleMap: Record<string, string> = {
      SUPERADMIN: '/superadmin/dashboard',
      INSTRUCTOR: '/instructor/dashboard',
      STUDENT: '/student/dashboard',
      OPERATOR: '/student/dashboard',
      GUEST: '/student/dashboard',
    };
    return <Navigate to={roleMap[dbUser.role] ?? '/'} replace />;
  }

  return <>{children}</>;
}

// ── App routes ─────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />

      {/* Protected role dashboards */}
      <Route
        path="/student/dashboard"
        element={
          <ProtectedRoute allowedRoles={['STUDENT', 'OPERATOR', 'GUEST']}>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/instructor/dashboard"
        element={
          <ProtectedRoute allowedRoles={['INSTRUCTOR']}>
            <InstructorDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/superadmin/dashboard"
        element={
          <ProtectedRoute allowedRoles={['SUPERADMIN']}>
            <SuperAdminDashboard />
          </ProtectedRoute>
        }
      />

      {/* Fallback — redirect unknown routes to home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
