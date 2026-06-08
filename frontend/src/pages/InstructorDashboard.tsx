import DashboardShell from '@/components/DashboardShell';
import CommandDispatchPanel from '@/components/CommandDispatchPanel';

export default function InstructorDashboard() {
  return (
    <DashboardShell title="Instructor Dashboard">
      <div className="space-y-6">
        <div className="rounded-2xl border border-amber-900/40 bg-amber-950/10 px-6 py-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-900/30 border border-amber-700/40 flex items-center justify-center shrink-0 mt-0.5">
            <svg className="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-amber-300">Instructor Training Console</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a student and launch XR training modules to their workstation.
            </p>
          </div>
        </div>

        <CommandDispatchPanel />
      </div>
    </DashboardShell>
  );
}
