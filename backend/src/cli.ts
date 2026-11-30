/**
 * Offline admin recovery. STOP the server first (it keeps the database in memory and would overwrite this change).
 *   npm run admin:reset -- [username] -> prints a new temporary password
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
const password = randomPassword();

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
