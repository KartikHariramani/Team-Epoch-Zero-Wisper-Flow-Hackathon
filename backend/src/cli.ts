/**
 * Offline admin recovery. STOP the server first (it keeps the database in memory and would overwrite this change).
 *   npm run admin:reset -- [username] -> prints a new temporary password
 */
import net from 'net';
import { config } from './config';
import { hashPassword, randomPassword } from './security/password';

function ensureServerStopped(): Promise<void> {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: '127.0.0.1', port: config.port });
    socket.once('connect', () => {
      socket.destroy();
      reject(new Error(`A server is still listening on port ${config.port}. Stop the backend, then retry the reset.`));
    });
    socket.once('error', resolve);
    socket.setTimeout(1000, () => { socket.destroy(); resolve(); });
  });
}

async function main(): Promise<void> {
  const [cmd, userArg] = process.argv.slice(2);
  if (cmd !== 'reset-admin') {
    process.stderr.write('Usage: node dist/cli.js reset-admin [username]\n');
    process.exitCode = 2;
    return;
  }

  await ensureServerStopped();
  const { db, newId, nowIso } = await import('./database/db');
  const username = (userArg || config.adminUsername).toLowerCase();
  const password = randomPassword();

  let user = db.getStaffByUsername(username);
  if (!user) {
    user = { id: newId('stf'), username, displayName: 'Administrator', role: 'ADMIN', passwordHash: '', mustChangePassword: true, tokenVersion: 1, isActive: true, createdAt: nowIso() };
    db.getState().staff.push(user);
  }
  if (user.role !== 'ADMIN') {
    process.stderr.write(`"${username}" is not an admin account.\n`);
    process.exitCode = 1;
    return;
  }
  user.passwordHash = hashPassword(password);
  user.mustChangePassword = true;
  user.isActive = true;
  user.tokenVersion += 1; // signs out any live session
  db.audit({ actor: 'cli', role: 'SYSTEM', action: 'ADMIN_PASSWORD_RESET_OFFLINE', target: username });
  db.flushSync();
  process.stdout.write(`\nAdmin "${username}" reset.\n  temporary password: ${password}\n  (you must change it at first sign-in)\n\n`);
}

void main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : 'Admin password reset failed.'}\n`);
  process.exitCode = 1;
});
