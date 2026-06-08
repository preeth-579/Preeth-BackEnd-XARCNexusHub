// CommandDispatchPanel.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Full command dispatch UI used by SUPERADMIN and INSTRUCTOR.
// - Loads trainees + XR modules from the backend
// - Admin picks trainee, module, machine ID and dispatches a command
// - Listens to the WebSocket gateway for real-time status updates
// - Shows a live command history table
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react';
import { io, type Socket } from 'socket.io-client';
import { apiRequest } from '@/lib/api';

// ── Types ─────────────────────────────────────────────────────────────────────

interface Trainee {
  id: string;
  email: string;
  role: string;
}

interface TrainingModule {
  id: string;
  name: string;
  executablePath: string;
  description: string | null;
}

type CommandStatus = 'PENDING' | 'EXECUTING' | 'COMPLETED' | 'FAILED';

interface TrainingCommand {
  id: string;
  machineId: string;
  status: CommandStatus;
  issuedAt: string;
  executedAt: string | null;
  completedAt: string | null;
  errorMessage: string | null;
  trainee: { id: string; email: string };
  module: { id: string; name: string };
  issuedBy: { id: string; email: string };
}

// ── Constants ─────────────────────────────────────────────────────────────────

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3001';

const STATUS_CONFIG: Record<CommandStatus, { label: string; color: string; dot: string }> = {
  PENDING:   { label: 'Pending',   color: 'text-amber-400 bg-amber-950/40 border-amber-700/50',    dot: 'bg-amber-400 animate-pulse' },
  EXECUTING: { label: 'Executing', color: 'text-sky-400 bg-sky-950/40 border-sky-700/50',          dot: 'bg-sky-400 animate-ping' },
  COMPLETED: { label: 'Completed', color: 'text-emerald-400 bg-emerald-950/40 border-emerald-700/50', dot: 'bg-emerald-400' },
  FAILED:    { label: 'Failed',    color: 'text-red-400 bg-red-950/40 border-red-700/50',           dot: 'bg-red-400' },
};

// ── Component ─────────────────────────────────────────────────────────────────

export default function CommandDispatchPanel() {
  const [trainees, setTrainees]       = useState<Trainee[]>([]);
  const [modules, setModules]         = useState<TrainingModule[]>([]);
  const [commands, setCommands]       = useState<TrainingCommand[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Form state
  const [traineeId, setTraineeId]     = useState('');
  const [moduleId, setModuleId]       = useState('');
  const [machineId, setMachineId]     = useState('');
  const [dispatching, setDispatching] = useState(false);
  const [dispatchMsg, setDispatchMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // ── Load initial data ──────────────────────────────────────────────────────

  const loadData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [traineesRes, modulesRes, commandsRes] = await Promise.all([
        apiRequest<{ trainees: Trainee[] }>('/users/trainees'),
        apiRequest<{ modules: TrainingModule[] }>('/training-modules'),
        apiRequest<{ commands: TrainingCommand[] }>('/commands'),
      ]);
      setTrainees(traineesRes.trainees);
      setModules(modulesRes.modules);
      setCommands(commandsRes.commands);
    } catch (e: any) {
      console.error('[CommandDispatchPanel] loadData error:', e);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // ── WebSocket for live status updates ─────────────────────────────────────

  useEffect(() => {
    const socket: Socket = io(`${BASE_URL}/agent`, {
      query: { machineId: 'browser' },
      transports: ['websocket'],
    });

    socket.on('command:updated', (updatedCmd: TrainingCommand) => {
      setCommands(prev => {
        const idx = prev.findIndex(c => c.id === updatedCmd.id);
        if (idx === -1) return [updatedCmd, ...prev];
        const next = [...prev];
        next[idx] = updatedCmd;
        return next;
      });
    });

    return () => { socket.disconnect(); };
  }, []);

  // ── Dispatch a command ─────────────────────────────────────────────────────

  const handleDispatch = async () => {
    if (!traineeId || !moduleId || !machineId.trim()) {
      setDispatchMsg({ type: 'err', text: 'Please fill in all fields.' });
      return;
    }
    setDispatching(true);
    setDispatchMsg(null);
    try {
      const res = await apiRequest<{ command: TrainingCommand }>('/commands', {
        method: 'POST',
        body: JSON.stringify({ traineeId, moduleId, machineId: machineId.trim() }),
      });
      setCommands(prev => [res.command, ...prev]);
      setDispatchMsg({ type: 'ok', text: `Command dispatched to ${machineId} ✓` });
      setTraineeId('');
      setModuleId('');
      setMachineId('');
    } catch (e: any) {
      setDispatchMsg({ type: 'err', text: e.message ?? 'Dispatch failed.' });
    } finally {
      setDispatching(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-8">

      {/* ── Dispatch Form ── */}
      <div className="rounded-2xl border border-slate-700/60 bg-slate-900/70 backdrop-blur-sm p-6 shadow-xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center">
            <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-100">Dispatch Training Command</h2>
            <p className="text-xs text-slate-500">Select a trainee and module, then launch to the target machine.</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {/* Trainee dropdown */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="trainee-select" className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Trainee
            </label>
            <select
              id="trainee-select"
              value={traineeId}
              onChange={e => setTraineeId(e.target.value)}
              className="rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-sm px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500 transition-colors"
              disabled={loadingData}
            >
              <option value="">— Select trainee —</option>
              {trainees.map(t => (
                <option key={t.id} value={t.id}>{t.email}</option>
              ))}
            </select>
            {!loadingData && trainees.length === 0 && (
              <p className="text-xs text-amber-400">No students found in the database.</p>
            )}
          </div>

          {/* Module dropdown */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="module-select" className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              XR Module
            </label>
            <select
              id="module-select"
              value={moduleId}
              onChange={e => setModuleId(e.target.value)}
              className="rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-sm px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500 transition-colors"
              disabled={loadingData}
            >
              <option value="">— Select module —</option>
              {modules.map(m => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
            {!loadingData && modules.length === 0 && (
              <p className="text-xs text-amber-400">No modules registered yet.</p>
            )}
          </div>

          {/* Machine ID input */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="machine-id-input" className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Machine ID
            </label>
            <input
              id="machine-id-input"
              type="text"
              placeholder="e.g. DESKTOP-XARC01"
              value={machineId}
              onChange={e => setMachineId(e.target.value)}
              className="rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-sm px-3 py-2.5 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500 transition-colors font-mono"
            />
          </div>
        </div>

        {/* Selected module info */}
        {moduleId && (() => {
          const mod = modules.find(m => m.id === moduleId);
          return mod ? (
            <div className="mt-4 rounded-lg border border-slate-700/50 bg-slate-800/40 px-4 py-3 flex items-start gap-3">
              <svg className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <div>
                <p className="text-xs text-slate-400">{mod.description ?? 'No description.'}</p>
                <p className="text-xs text-slate-600 font-mono mt-1">📁 {mod.executablePath}</p>
              </div>
            </div>
          ) : null;
        })()}

        {/* Feedback message */}
        {dispatchMsg && (
          <div className={`mt-4 rounded-lg px-4 py-2.5 text-sm border ${
            dispatchMsg.type === 'ok'
              ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-300'
              : 'bg-red-950/40 border-red-700/50 text-red-300'
          }`}>
            {dispatchMsg.text}
          </div>
        )}

        {/* Launch button */}
        <div className="mt-5 flex justify-end">
          <button
            id="dispatch-command-btn"
            onClick={handleDispatch}
            disabled={dispatching || loadingData}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold transition-all duration-150 shadow-lg shadow-indigo-900/30"
          >
            {dispatching ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Dispatching…
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Launch Training
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Command History Table ── */}
      <div className="rounded-2xl border border-slate-700/60 bg-slate-900/70 backdrop-blur-sm shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-700/50 border border-slate-600/50 flex items-center justify-center">
              <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-100">Command History</h2>
              <p className="text-xs text-slate-500">Live-updating via WebSocket</p>
            </div>
          </div>
          <button
            id="refresh-commands-btn"
            onClick={loadData}
            className="text-xs text-slate-400 hover:text-slate-200 border border-slate-700 hover:border-slate-600 rounded-lg px-3 py-1.5 transition-colors"
          >
            Refresh
          </button>
        </div>

        {loadingData ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : commands.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-600">
            <svg className="w-10 h-10 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-sm">No commands dispatched yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-500 uppercase tracking-wider border-b border-slate-800">
                  <th className="px-6 py-3 text-left font-medium">Trainee</th>
                  <th className="px-6 py-3 text-left font-medium">Module</th>
                  <th className="px-6 py-3 text-left font-medium">Machine</th>
                  <th className="px-6 py-3 text-left font-medium">Status</th>
                  <th className="px-6 py-3 text-left font-medium">Issued At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {commands.map(cmd => {
                  const st = STATUS_CONFIG[cmd.status];
                  return (
                    <tr key={cmd.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-6 py-3.5 text-slate-300 font-medium truncate max-w-[180px]">
                        {cmd.trainee.email}
                      </td>
                      <td className="px-6 py-3.5 text-slate-400">{cmd.module.name}</td>
                      <td className="px-6 py-3.5">
                        <span className="font-mono text-xs text-slate-400 bg-slate-800 rounded px-2 py-0.5">
                          {cmd.machineId}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${st.color}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                        {cmd.errorMessage && (
                          <p className="text-xs text-red-400 mt-1 truncate max-w-[160px]" title={cmd.errorMessage}>
                            {cmd.errorMessage}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-500">
                        {new Date(cmd.issuedAt).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
