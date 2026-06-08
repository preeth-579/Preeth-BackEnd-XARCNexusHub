import DashboardShell from '@/components/DashboardShell';

export default function StudentDashboard() {
  return (
    <DashboardShell title="Student Dashboard">
      <div className="rounded-2xl border border-emerald-900/50 bg-emerald-950/20 p-6">
        <h2 className="text-lg font-semibold text-emerald-300 mb-2">Welcome, Student</h2>
        <p className="text-slate-400 text-sm">
          Your XR modules, progress tracking, and course content will appear here.
        </p>
      </div>
    </DashboardShell>
  );
}
