/**
 * Offline admin recovery. STOP the server first (it keeps the database in memory and would overwrite this change).
 *   node dist/cli.js reset-admin [username]          -> prints a new temporary password
 *   NEW_PASSWORD=... node dist/cli.js reset-admin    -> uses the given temporary password (min 6 chars; it is temporary and must be changed at first sign-in)
 */
import { config } from './config';
import { db, newId, nowIso } from './database/db';
import { hashPassword, randomPassword } from './security/password';

const [cmd, userArg] = process.argv.slice(2);
if (cmd !== 'reset-admin') {
  process.stderr.write('Usage: node dist/cli.js reset-admin [username]\n');
  process.exit(2);
}
const username = (userArg || config.adminUsername).toLowerCase();
const password = process.env.NEW_PASSWORD || randomPassword();
if (password.length < 6) { process.stderr.write('NEW_PASSWORD must be at least 6 characters.\n'); process.exit(2); }

let user = db.getStaffByUsername(username);
if (!user) {
  user = { id: newId('stf'), username, displayName: 'Administrator', role: 'ADMIN', passwordHash: '', mustChangePassword: true, tokenVersion: 1, isActive: true, createdAt: nowIso() };
  db.getState().staff.push(user);
}
if (user.role !== 'ADMIN') { process.stderr.write(`"${username}" is not an admin account.\n`); process.exit(1); }
user.passwordHash = hashPassword(password);
user.mustChangePassword = true;
user.isActive = true;
user.tokenVersion += 1; // signs out any live session
db.audit({ actor: 'cli', role: 'SYSTEM', action: 'ADMIN_PASSWORD_RESET_OFFLINE', target: username });
db.flushSync();
process.stdout.write(`\nAdmin "${username}" reset.\n  temporary password: ${password}\n  (you must change it at first sign-in)\n\n`);
process.exit(0);
