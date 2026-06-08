/**
 * XARC Nexus Hub — Training Agent (agent.ts)
 * ─────────────────────────────────────────────────────────────────────────────
 * This is the Agent.exe that runs on each trainee's machine.
 *
 * Behaviour:
 *  1. Reads agent.config.json for machineId, apiKey, backendUrl.
 *  2. Connects to the backend WebSocket gateway (/agent namespace).
 *  3. On connection, fetches any PENDING commands (fallback for missed events).
 *  4. Receives "command:dispatch" events in real-time.
 *  5. For each command:
 *     a. Verifies the traineeId is correct (basic sanity check).
 *     b. Reports status = EXECUTING via REST.
 *     c. Launches the module exe via child_process.spawn.
 *     d. Reports status = COMPLETED or FAILED when the process exits.
 *  6. Reconnects automatically on disconnect.
 *
 * To run:   npm start  (requires ts-node)
 * To build: npm run build  (then distribute dist/agent.js as Agent.exe via pkg/nexe)
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { io, type Socket } from 'socket.io-client';
import { spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';
import * as http from 'http';

// ── Config ────────────────────────────────────────────────────────────────────

interface AgentConfig {
  machineId: string;
  apiKey: string;
  backendUrl: string;
  statusReportUrl: string;
}

interface TrainingCommand {
  id: string;
  machineId: string;
  status: string;
  trainee: { id: string; email: string; role: string };
  module: { id: string; name: string; executablePath: string };
  issuedBy: { id: string; email: string };
  issuedAt: string;
}

const configPath = path.join(__dirname, 'agent.config.json');

if (!fs.existsSync(configPath)) {
  console.error('[XARC Agent] ❌ agent.config.json not found. Please create it before running.');
  process.exit(1);
}

const config: AgentConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

const { machineId, apiKey, backendUrl, statusReportUrl } = config;

// ── Logging ───────────────────────────────────────────────────────────────────

function log(msg: string) {
  const ts = new Date().toISOString();
  console.log(`[${ts}] [XARC Agent/${machineId}] ${msg}`);
}

function logError(msg: string) {
  const ts = new Date().toISOString();
  console.error(`[${ts}] [XARC Agent/${machineId}] ❌ ${msg}`);
}

// ── HTTP helper (no external deps) ───────────────────────────────────────────

function httpRequest(method: string, url: string, body?: object): Promise<any> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const isHttps = parsed.protocol === 'https:';
    const lib = isHttps ? https : http;
    const bodyStr = body ? JSON.stringify(body) : '';

    const options = {
      hostname: parsed.hostname,
      port: parsed.port || (isHttps ? 443 : 80),
      path: parsed.pathname + parsed.search,
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        ...(bodyStr ? { 'Content-Length': Buffer.byteLength(bodyStr) } : {}),
      },
    };

    const req = lib.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { resolve(data); }
      });
    });

    req.on('error', reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

// ── Status reporter ───────────────────────────────────────────────────────────

async function reportStatus(
  commandId: string,
  status: 'EXECUTING' | 'COMPLETED' | 'FAILED',
  errorMessage?: string,
) {
  try {
    await httpRequest('PATCH', `${statusReportUrl}/${commandId}/status`, {
      status,
      ...(errorMessage ? { errorMessage } : {}),
    });
    log(`📡 Reported status=${status} for command ${commandId}`);
  } catch (err: any) {
    logError(`Failed to report status for command ${commandId}: ${err.message}`);
  }
}

// ── Module launcher ───────────────────────────────────────────────────────────

async function launchModule(command: TrainingCommand): Promise<void> {
  const exePath = command.module.executablePath;
  const moduleName = command.module.name;
  const traineeEmail = command.trainee.email;

  log(`🚀 Launching module "${moduleName}" for trainee "${traineeEmail}"`);
  log(`   EXE: ${exePath}`);

  // Report EXECUTING immediately and wait for the server to acknowledge
  await reportStatus(command.id, 'EXECUTING').catch(() => {});

  // Validate exe path exists
  if (!fs.existsSync(exePath)) {
    const msg = `Executable not found: ${exePath}`;
    logError(msg);
    await reportStatus(command.id, 'FAILED', msg).catch(() => {});
    return;
  }

  const child = spawn(exePath, [], {
    detached: true,   // Don't block the agent
    stdio: 'ignore',  // Don't pipe child output
  });

  child.unref(); // Allow agent to keep running even when child exits

  child.on('error', async (err) => {
    logError(`Failed to launch "${moduleName}": ${err.message}`);
    await reportStatus(command.id, 'FAILED', err.message).catch(() => {});
  });

  child.on('spawn', async () => {
    log(`✅ Module "${moduleName}" launched successfully (PID: ${child.pid})`);
    await reportStatus(command.id, 'COMPLETED').catch(() => {});
  });
}


// ── Pending command poller (on reconnect) ─────────────────────────────────────

async function fetchAndExecutePending(): Promise<void> {
  try {
    log('🔍 Checking for pending commands...');
    const result = await httpRequest(
      'GET',
      `${statusReportUrl}/pending?machineId=${encodeURIComponent(machineId)}`,
    );

    const commands: TrainingCommand[] = result?.commands ?? [];
    if (commands.length === 0) {
      log('✔ No pending commands.');
      return;
    }

    log(`📋 Found ${commands.length} pending command(s). Executing...`);
    for (const cmd of commands) {
      log(`  → Command ${cmd.id} | Module: ${cmd.module.name} | Trainee: ${cmd.trainee.email}`);
      launchModule(cmd);
    }
  } catch (err: any) {
    logError(`Failed to fetch pending commands: ${err.message}`);
  }
}

// ── WebSocket connection ───────────────────────────────────────────────────────

function connect(): void {
  log(`🔌 Connecting to backend WebSocket at ${backendUrl}/agent ...`);

  const socket: Socket = io(`${backendUrl}/agent`, {
    query: { machineId, apiKey },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 3000,
    reconnectionAttempts: Infinity,
  });

  socket.on('connect', () => {
    log(`✅ Connected to backend (socket=${socket.id})`);
    // On every (re)connect, poll for any missed PENDING commands
    fetchAndExecutePending();
  });

  socket.on('disconnect', (reason) => {
    log(`⚡ Disconnected: ${reason}. Will reconnect automatically.`);
  });

  socket.on('connect_error', (err) => {
    logError(`WebSocket connect error: ${err.message}`);
  });

  /**
   * "command:dispatch" — emitted by the backend whenever an admin dispatches a command
   * to this machine's room. This is the primary real-time delivery mechanism.
   */
  socket.on('command:dispatch', (command: TrainingCommand) => {
    log(`📦 Received command: id=${command.id} module="${command.module.name}" trainee="${command.trainee.email}"`);

    // Verify the command is for THIS machine (double-check)
    if (command.machineId !== machineId) {
      logError(`Command ${command.id} is for machine "${command.machineId}", not "${machineId}". Ignoring.`);
      return;
    }

    // Verify trainee role
    if (command.trainee.role !== 'STUDENT') {
      const msg = `Target user ${command.trainee.email} is not a STUDENT (role=${command.trainee.role})`;
      logError(msg);
      reportStatus(command.id, 'FAILED', msg).catch(() => {});
      return;
    }

    launchModule(command);
  });
}

// ── Entry point ───────────────────────────────────────────────────────────────

log(`═══════════════════════════════════════════════════`);
log(`  XARC Nexus Hub — Training Agent`);
log(`  Machine ID  : ${machineId}`);
log(`  Backend URL : ${backendUrl}`);
log(`═══════════════════════════════════════════════════`);

connect();
