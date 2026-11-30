import { Router } from 'express';
import { config } from '../config';
import { db, nowIso } from '../database/db';
import { ApiError } from '../utils/ApiError';
import { clearKey, hit, peek } from '../security/http';
import { hashPassword, passwordProblem, verifyPassword } from '../security/password';
import { AuthedRequest, requireStaff, signSession } from '../security/session';
import { Staff } from '../types';

export const authRouter = Router();
const DUMMY = hashPassword('not-a-real-password-0');

export const publicStaff = (s: Staff) => ({
  id: s.id, username: s.username, displayName: s.displayName, role: s.role, doctorId: s.doctorId || null,
  mustChangePassword: s.mustChangePassword
});

authRouter.post('/login', (req, res, next) => {
  try {
    const username = String(req.body?.username || '').trim().toLowerCase().slice(0, 64);
    const password = String(req.body?.password || '').slice(0, 200);
    const kUser = `login-user:${username}`;
    const kIp = `login-ip:${req.ip}`;
    const wait = Math.max(peek(kUser, 5), peek(kIp, 30));
    if (wait) throw ApiError.tooMany('Too many failed sign-ins. Try again later.', 'LOGIN_LOCKED', wait);
    const staff = db.getStaffByUsername(username);
    // Always run one scrypt so response time does not reveal whether the user exists.
    const ok = verifyPassword(password, staff ? staff.passwordHash : DUMMY) && staff && staff.isActive;
    if (!ok || !staff) {
      hit(kUser, 5, 15 * 60_000); hit(kIp, 30, 15 * 60_000);
      db.audit({ actor: username || 'unknown', role: 'NONE', action: 'LOGIN_FAILED', ip: req.ip });
      throw ApiError.unauthorized('Wrong username or password.', 'BAD_CREDENTIALS');
    }
    clearKey(kUser);
    staff.lastLoginAt = nowIso();
    db.save();
    db.audit({ actor: staff.username, role: staff.role, action: 'LOGIN', ip: req.ip });
    const { token, expiresAt } = signSession(staff);
    res.json({ success: true, token, expiresAt, staff: publicStaff(staff), hospitalName: config.hospitalName });
  } catch (e) { next(e); }
});

// Passwordless sign-in is deliberately limited to the explicitly seeded demo deployment.
authRouter.post('/demo-login', (req, res, next) => {
  try {
    if (!config.seedDemo) throw ApiError.forbidden('Demo sign-in is disabled.', 'DEMO_LOGIN_DISABLED');
    const staff = db.getStaffByUsername('admin');
    if (!staff || !staff.isActive || staff.role !== 'ADMIN') {
      throw ApiError.unauthorized('The demo administrator account is unavailable.', 'DEMO_LOGIN_UNAVAILABLE');
    }
    staff.lastLoginAt = nowIso();
    db.save();
    db.audit({ actor: staff.username, role: staff.role, action: 'DEMO_LOGIN', ip: req.ip });
    const { token, expiresAt } = signSession(staff);
    res.json({ success: true, token, expiresAt, staff: publicStaff(staff), hospitalName: config.hospitalName });
  } catch (e) { next(e); }
});

authRouter.get('/me', requireStaff(), (req: AuthedRequest, res) => {
  res.json({ success: true, staff: publicStaff(req.staff!), hospitalName: config.hospitalName });
});

authRouter.post('/change-password', requireStaff(), (req: AuthedRequest, res, next) => {
  try {
    const staff = req.staff!;
    const current = String(req.body?.currentPassword || '');
    const next_ = String(req.body?.newPassword || '');
    if (!verifyPassword(current, staff.passwordHash)) throw ApiError.badRequest('Current password is incorrect.', 'BAD_CURRENT_PASSWORD');
    const problem = passwordProblem(next_);
    if (problem) throw ApiError.badRequest(problem, 'WEAK_PASSWORD');
    if (next_ === current) throw ApiError.badRequest('Choose a different password.', 'PASSWORD_REUSED');
    staff.passwordHash = hashPassword(next_);
    staff.mustChangePassword = false;
    staff.tokenVersion += 1; // signs out every other session
    db.save();
    db.audit({ actor: staff.username, role: staff.role, action: 'PASSWORD_CHANGED', ip: req.ip });
    const { token, expiresAt } = signSession(staff);
    res.json({ success: true, token, expiresAt, staff: publicStaff(staff) });
  } catch (e) { next(e); }
});

authRouter.post('/logout', requireStaff(), (req: AuthedRequest, res) => {
  db.audit({ actor: req.staff!.username, role: req.staff!.role, action: 'LOGOUT', ip: req.ip });
  res.json({ success: true });
});
