import DashboardShell from '@/components/DashboardShell';
import CommandDispatchPanel from '@/components/CommandDispatchPanel';

export default function SuperAdminDashboard() {
  return (
    <DashboardShell title="Super Admin Dashboard">
      <div className="space-y-6">
        <div className="rounded-2xl border border-red-900/40 bg-red-950/10 px-6 py-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-red-900/30 border border-red-700/40 flex items-center justify-center shrink-0 mt-0.5">
            <svg className="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-red-300">Super Admin Control Panel</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Dispatch XR training modules to any connected trainee machine in real-time.
            </p>
          </div>
        </div>

        <CommandDispatchPanel />
      </div>
    </DashboardShell>
  );
}
