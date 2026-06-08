// HomePage.tsx — Landing page with backend health check
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

interface HealthData {
  status?: string;
  message?: string;
  [key: string]: unknown;
}

export default function HomePage() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);

  useEffect(() => {
    const baseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3001';
    fetch(`${baseUrl}/health`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data: HealthData) => setHealth(data))
      .catch((err: Error) => setHealth({ status: 'error', message: err.message }))
      .finally(() => setHealthLoading(false));
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-6 py-10 flex items-center justify-center relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-indigo-600/8 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] bg-violet-600/6 rounded-full blur-3xl" />
      </div>

      <section className="mx-auto w-full max-w-4xl rounded-3xl border border-slate-800 bg-slate-900/80 p-10 shadow-xl shadow-slate-950/30 backdrop-blur-md relative z-10">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 border-b border-slate-800/60 pb-8 mb-8">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-indigo-400 bg-clip-text text-transparent">
              XARC Nexus Hub
            </h1>
            <p className="mt-2 text-slate-400 text-sm max-w-xl">
              Central platform for XR module distribution, analytics, device monitoring, and instructor-led training operations.
            </p>
          </div>
          <Link
            to="/login"
            className="shrink-0 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl px-6 py-3 text-sm transition-all duration-200 shadow-lg shadow-indigo-600/20 hover:shadow-indigo-500/30 flex items-center justify-center gap-2 border border-indigo-500/30 active:scale-95 self-start sm:self-center"
          >
            Sign In
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
        </div>

        {/* Info cards */}
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl bg-slate-950/90 p-6 ring-1 ring-slate-800">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center">
                <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <h2 className="text-xl font-semibold">Frontend</h2>
            </div>
            <p className="text-slate-400 text-sm">React + Vite + Tailwind CSS with Firebase Authentication and role-based access control.</p>
          </div>
          <div className="rounded-3xl bg-slate-950/90 p-6 ring-1 ring-slate-800">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-lg bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
                <svg className="w-4 h-4 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
                </svg>
              </div>
              <h2 className="text-xl font-semibold">Backend</h2>
            </div>
            <p className="text-slate-400 text-sm">NestJS API provides health checks and backend routing for Hub services.</p>
          </div>
        </div>

        {/* Health status */}
        <div className="mt-6 rounded-3xl bg-slate-950/90 p-6 ring-1 ring-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-slate-200">Backend Health Status</h2>
            {!healthLoading && health && (
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                health.status === 'ok' || health.status === 'healthy'
                  ? 'text-emerald-400 bg-emerald-950/40 border-emerald-800/50'
                  : 'text-red-400 bg-red-950/40 border-red-800/50'
              }`}>
                {health.status === 'ok' || health.status === 'healthy' ? '● Online' : '● Error'}
              </span>
            )}
          </div>
          {healthLoading ? (
            <div className="flex items-center gap-2 text-slate-500 text-sm">
              <div className="w-4 h-4 border-2 border-slate-600 border-t-slate-400 rounded-full animate-spin" />
              Checking backend…
            </div>
          ) : (
            <pre className="overflow-x-auto rounded-2xl bg-slate-900/60 border border-slate-800/80 p-4 text-xs font-mono text-slate-300">
              {JSON.stringify(health, null, 2)}
            </pre>
          )}
        </div>
      </section>
    </main>
  );
}
