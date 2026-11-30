import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { db } from '../database/db';
import { ApiError } from '../utils/ApiError';
import { Staff, StaffRole } from '../types';

interface Claims { sub: string; role: StaffRole; doc?: string; tv: number; exp: number }

const secret = () => config.sessionSecret || db.getState().meta.sessionSecret;
const b64 = (b: Buffer | string) => Buffer.from(b).toString('base64url');

export function signSession(staff: Staff): { token: string; expiresAt: string } {
  const exp = Date.now() + config.sessionHours * 3_600_000;
  const claims: Claims = { sub: staff.id, role: staff.role, doc: staff.doctorId, tv: staff.tokenVersion, exp };
  const body = b64(JSON.stringify(claims));
  const sig = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  return { token: `${body}.${sig}`, expiresAt: new Date(exp).toISOString() };
}

export function verifySession(token: string): Staff | null {
  const [body, sig] = (token || '').split('.');
  if (!body || !sig) return null;
  const expected = crypto.createHmac('sha256', secret()).update(body).digest();
  let given: Buffer;
  try { given = Buffer.from(sig, 'base64url'); } catch { return null; }
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  let claims: Claims;
  try { claims = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8')); } catch { return null; }
  if (!claims.exp || claims.exp < Date.now()) return null;
  const staff = db.getState().staff.find((s) => s.id === claims.sub);
  // Deactivated accounts and password changes revoke live sessions immediately.
  if (!staff || !staff.isActive || staff.tokenVersion !== claims.tv) return null;
  return staff;
}

export interface AuthedRequest extends Request { staff?: Staff }

/** Require a valid staff session with one of the given roles (any role if none given). */
export function requireStaff(...roles: StaffRole[]) {
  return (req: AuthedRequest, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    const staff = token ? verifySession(token) : null;
    if (!staff) return next(ApiError.unauthorized('Your session has expired. Please sign in again.'));
    if (staff.mustChangePassword && !(req.path === '/change-password' || req.path === '/me')) {
      return next(ApiError.forbidden('You must change your password before continuing.', 'PASSWORD_CHANGE_REQUIRED'));
    }
    if (roles.length && !roles.includes(staff.role)) return next(ApiError.forbidden());
    req.staff = staff;
    next();
  };
}

export const actorOf = (req: AuthedRequest): { actor: string; role: StaffRole | 'SYSTEM'; ip?: string } => ({
  actor: req.staff?.username || 'system', role: req.staff?.role || 'SYSTEM', ip: req.ip
});
