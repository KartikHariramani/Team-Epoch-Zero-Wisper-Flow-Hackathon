/**
 * Offline / Managed admin recovery for MediFlow Voice.
 *
 * Usage:
 *   npm run admin:reset -- [username]          -> Resets admin password (requires backend stopped)
 *   npm run admin:reset -- [username] --stop   -> Automatically stops the running MediFlow backend, then resets
 */
import net from 'net';
import { execSync } from 'child_process';
import { config } from './config';
import { hashPassword, randomPassword } from './security/password';

interface ProcessInfo {
  pid: number | null;
  name: string;
  isMediFlow: boolean;
}

/**
 * Checks whether an HTTP server on the given port responds as MediFlow Voice.
 */
async function probeMediFlowHealth(port: number): Promise<boolean> {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/health`, {
      signal: AbortSignal.timeout(1200)
    });
    if (res.ok) {
      const data = await res.json() as any;
      return data?.product === 'MediFlow Voice';
    }
  } catch {
    // not reachable or not HTTP
  }
  return false;
}

/**
 * Finds the Process ID (PID) listening on the specified TCP port.
 */
function getListeningPid(port: number): number | null {
  try {
    if (process.platform === 'win32') {
      const out = execSync(`netstat -ano -p tcp`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      for (const line of out.split(/\r?\n/)) {
        if (line.includes(`:${port}`) && line.includes('LISTENING')) {
          const parts = line.trim().split(/\s+/);
          const pid = parseInt(parts[parts.length - 1], 10);
          if (!isNaN(pid) && pid > 0) return pid;
        }
      }
    } else {
      const out = execSync(`lsof -ti :${port} 2>/dev/null || fuser ${port}/tcp 2>/dev/null`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      const pid = parseInt(out.split(/\s+/)[0], 10);
      if (!isNaN(pid) && pid > 0) return pid;
    }
  } catch {
    // process inspection failed or command unavailable
  }
  return null;
}

/**
 * Checks if a TCP port is currently accepting connections on localhost.
 */
function checkPortListening(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: '127.0.0.1', port });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => resolve(false));
    socket.setTimeout(800, () => {
      socket.destroy();
      resolve(false);
    });
  });
}

/**
 * Inspects any process listening on the target port.
 */
async function getListeningProcess(port: number): Promise<ProcessInfo | null> {
  const isListening = await checkPortListening(port);
  if (!isListening) return null;

  const isMediFlow = await probeMediFlowHealth(port);
  const pid = getListeningPid(port);
  let name = 'node';

  if (pid && process.platform === 'win32') {
    try {
      const taskOut = execSync(`tasklist /fi "PID eq ${pid}" /fo csv /nh`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      const match = taskOut.split(',')[0]?.replace(/"/g, '');
      if (match) name = match;
    } catch {}
  }

  return { pid, name, isMediFlow };
}

/**
 * Safely stops a process by PID.
 */
async function terminateProcess(pid: number, port: number): Promise<void> {
  try {
    if (process.platform === 'win32') {
      execSync(`taskkill /PID ${pid} /T /F`, { stdio: 'ignore' });
    } else {
      process.kill(pid, 'SIGTERM');
    }
  } catch {
    // process may already be terminating
  }

  // Wait up to 3 seconds for the port to release
  for (let i = 0; i < 15; i++) {
    await new Promise((r) => setTimeout(r, 200));
    const stillListening = await checkPortListening(port);
    if (!stillListening) return;
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const flags = new Set(args.filter((a: string) => a.startsWith('-')));
  const positional = args.filter((a: string) => !a.startsWith('-'));

  const cmd = positional[0];
  const userArg = positional[1];
  const shouldAutoStop = flags.has('--stop') || flags.has('-s') || flags.has('--force');

  if (cmd !== 'reset-admin') {
    process.stderr.write('Usage:\n  node dist/cli.js reset-admin [username] [--stop]\n');
    process.exitCode = 2;
    return;
  }

  const port = config.port;
  const runningProcess = await getListeningProcess(port);

  if (runningProcess) {
    if (shouldAutoStop && runningProcess.pid) {
      process.stdout.write(`Stopping running ${runningProcess.name} (PID: ${runningProcess.pid}) on port ${port}...\n`);
      await terminateProcess(runningProcess.pid, port);
      process.stdout.write(`Server stopped. Proceeding with database update.\n`);
    } else {
      const procDesc = runningProcess.pid
        ? `PID ${runningProcess.pid} (${runningProcess.name}${runningProcess.isMediFlow ? ' - MediFlow Voice' : ''})`
        : `a background process on port ${port}`;

      process.stderr.write(`
[ERROR] A server is currently listening on port ${port} (${procDesc}).

Why the backend must be stopped first:
  MediFlow Voice maintains its database state in memory and periodically saves to disk.
  Modifying the database file offline while the server is running would cause your password
  change to be overwritten by the server's in-memory cache on the next save or shutdown.

How to proceed:
  Option 1 (Automatic stop & reset):
    npm run admin:reset -- ${userArg || config.adminUsername} --stop

  Option 2 (Manual stop):
    Stop process ${runningProcess.pid || port} in your terminal, then re-run:
    npm run admin:reset -- ${userArg || config.adminUsername}
\n`);
      process.exitCode = 1;
      return;
    }
  }

  // Server is confirmed stopped; proceed with direct database update
  const { db, newId, nowIso } = await import('./database/db.js');
  const username = (userArg || config.adminUsername).toLowerCase();
  const password = randomPassword();

  let user = db.getStaffByUsername(username);
  if (!user) {
    user = {
      id: newId('stf'),
      username,
      displayName: 'Administrator',
      role: 'ADMIN',
      passwordHash: '',
      mustChangePassword: true,
      tokenVersion: 1,
      isActive: true,
      createdAt: nowIso()
    };
    db.getState().staff.push(user);
  }

  if (user.role !== 'ADMIN') {
    process.stderr.write(`"${username}" is not an admin account (role: ${user.role}).\n`);
    process.exitCode = 1;
    return;
  }

  user.passwordHash = hashPassword(password);
  user.mustChangePassword = true;
  user.isActive = true;
  user.tokenVersion += 1; // revokes any previous JWT sessions immediately

  db.audit({ actor: 'cli', role: 'SYSTEM', action: 'ADMIN_PASSWORD_RESET_OFFLINE', target: username });
  db.flushSync();

  process.stdout.write(`
=========================================
  Admin "${username}" password has been reset.
  Temporary password: ${password}
  (You must change it at first sign-in)
=========================================
\n`);
}

void main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : 'Admin password reset failed.'}\n`);
  process.exitCode = 1;
});
