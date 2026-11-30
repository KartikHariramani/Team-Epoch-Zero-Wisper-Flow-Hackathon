import { Router, Response } from 'express';
import { db, newId, nowIso, todayString } from '../database/db';
import { AuthedRequest, actorOf, requireStaff } from '../security/session';
import { hashPassword, passwordProblem, randomPassword } from '../security/password';
import { ApiError } from '../utils/ApiError';
import { Staff, StaffRole } from '../types';
import { publicStaff } from './auth.routes';

export const adminRouter = Router();
adminRouter.use(requireStaff('ADMIN'));
const wrap = (fn: (req: AuthedRequest, res: Response) => unknown) => (req: AuthedRequest, res: Response, next: (e?: any) => void) => {
  try { fn(req, res); } catch (e) { next(e); }
};
const clean = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const ACTIVE = ['WAITING', 'CALLED', 'IN_CONSULTATION'];

/* ───────── departments ───────── */
adminRouter.get('/departments', wrap((_req, res) => res.json({ success: true, departments: db.getState().departments })));
adminRouter.post('/departments', wrap((req, res) => {
  const name = clean(req.body?.name, 60);
  const prefix = clean(req.body?.tokenPrefix, 3).toUpperCase().replace(/[^A-Z]/g, '');
  if (name.length < 2) throw ApiError.badRequest('Department name is required.', 'MISSING_NAME');
  if (!prefix) throw ApiError.badRequest('Token prefix must be 1-3 letters (e.g. "O").', 'INVALID_PREFIX');
  if (db.getState().departments.some((d) => d.tokenPrefix === prefix)) throw ApiError.conflict('That token prefix is already used.', 'PREFIX_TAKEN');
  const dept = { id: newId('dept'), name, description: clean(req.body?.description, 120), tokenPrefix: prefix, isActive: true };
  db.getState().departments.push(dept); db.save();
  db.audit({ ...actorOf(req), action: 'DEPARTMENT_CREATED', target: dept.name });
  res.status(201).json({ success: true, department: dept });
}));
adminRouter.patch('/departments/:id', wrap((req, res) => {
  const d = db.getDepartmentById(req.params.id);
  if (!d) throw ApiError.notFound('Department not found.', 'DEPARTMENT_NOT_FOUND');
  if (req.body?.name !== undefined) d.name = clean(req.body.name, 60) || d.name;
  if (req.body?.description !== undefined) d.description = clean(req.body.description, 120);
  if (typeof req.body?.isActive === 'boolean') {
    if (!req.body.isActive && db.getState().tokens.some((t) => t.departmentId === d.id && ACTIVE.includes(t.status))) {
      throw ApiError.conflict('Patients are still waiting in this department.', 'DEPARTMENT_BUSY');
    }
    d.isActive = req.body.isActive;
  }
  db.save(); db.audit({ ...actorOf(req), action: 'DEPARTMENT_UPDATED', target: d.name });
  res.json({ success: true, department: d });
}));

/* ───────── doctors ───────── */
adminRouter.get('/doctors', wrap((_req, res) => res.json({ success: true, doctors: db.getState().doctors })));
adminRouter.post('/doctors', wrap((req, res) => {
  const name = clean(req.body?.name, 60);
  const dept = db.getDepartmentById(String(req.body?.departmentId || ''));
  if (name.length < 2) throw ApiError.badRequest('Doctor name is required.', 'MISSING_NAME');
  if (!dept) throw ApiError.badRequest('Choose a department.', 'DEPARTMENT_NOT_FOUND');
  const avg = Number(req.body?.averageConsultationMinutes) || 6;
  const ts = nowIso();
  const doc = {
    id: newId('doc'), name, departmentId: dept.id, roomLabel: clean(req.body?.roomLabel, 30) || 'Room',
    isActive: true, isAvailable: true, averageConsultationMinutes: Math.min(60, Math.max(2, avg)), createdAt: ts, updatedAt: ts
  };
  db.getState().doctors.push(doc); db.save();
  db.audit({ ...actorOf(req), action: 'DOCTOR_CREATED', target: doc.name });
  res.status(201).json({ success: true, doctor: doc });
}));
adminRouter.patch('/doctors/:id', wrap((req, res) => {
  const d = db.getDoctorById(req.params.id);
  if (!d) throw ApiError.notFound('Doctor not found.', 'DOCTOR_NOT_FOUND');
  const b = req.body || {};
  if (b.name !== undefined) d.name = clean(b.name, 60) || d.name;
  if (b.roomLabel !== undefined) d.roomLabel = clean(b.roomLabel, 30) || d.roomLabel;
  if (b.averageConsultationMinutes !== undefined) d.averageConsultationMinutes = Math.min(60, Math.max(2, Number(b.averageConsultationMinutes) || d.averageConsultationMinutes));
  if (typeof b.isActive === 'boolean') {
    if (!b.isActive && db.getState().tokens.some((t) => t.doctorId === d.id && ACTIVE.includes(t.status))) {
      throw ApiError.conflict('This doctor still has patients in the queue. Transfer or finish them first.', 'DOCTOR_BUSY');
    }
    d.isActive = b.isActive;
  }
  d.updatedAt = nowIso(); db.save();
  db.audit({ ...actorOf(req), action: 'DOCTOR_UPDATED', target: d.name });
  res.json({ success: true, doctor: d });
}));

/* ───────── staff accounts ───────── */
adminRouter.get('/staff', wrap((_req, res) => res.json({ success: true, staff: db.getState().staff.map((s) => ({ ...publicStaff(s), isActive: s.isActive, lastLoginAt: s.lastLoginAt })) })));
adminRouter.post('/staff', wrap((req, res) => {
  const username = clean(req.body?.username, 40).toLowerCase();
  const role = req.body?.role as StaffRole;
  if (!/^[a-z0-9._-]{3,40}$/.test(username)) throw ApiError.badRequest('Username: 3-40 letters, digits, dot, dash or underscore.', 'INVALID_USERNAME');
  if (!['ADMIN', 'RECEPTION', 'DOCTOR'].includes(role)) throw ApiError.badRequest('Choose a role.', 'INVALID_ROLE');
  if (db.getStaffByUsername(username)) throw ApiError.conflict('That username already exists.', 'USERNAME_TAKEN');
  const doctorId = role === 'DOCTOR' ? String(req.body?.doctorId || '') : undefined;
  if (role === 'DOCTOR' && !db.getDoctorById(doctorId!)) throw ApiError.badRequest('Link the account to a doctor profile.', 'DOCTOR_NOT_FOUND');
  const password = randomPassword();
  const s: Staff = {
    id: newId('stf'), username, displayName: clean(req.body?.displayName, 60) || username, role, doctorId,
    passwordHash: hashPassword(password), mustChangePassword: true, tokenVersion: 1, isActive: true, createdAt: nowIso()
  };
  db.getState().staff.push(s); db.save();
  db.audit({ ...actorOf(req), action: 'STAFF_CREATED', target: username, details: { role } });
  res.status(201).json({ success: true, staff: publicStaff(s), temporaryPassword: password }); // shown once
}));
adminRouter.post('/staff/:id/reset-password', wrap((req, res) => {
  const s = db.getState().staff.find((x) => x.id === req.params.id);
  if (!s) throw ApiError.notFound('Account not found.', 'STAFF_NOT_FOUND');
  const password = randomPassword();
  s.passwordHash = hashPassword(password); s.mustChangePassword = true; s.tokenVersion += 1;
  db.save(); db.audit({ ...actorOf(req), action: 'STAFF_PASSWORD_RESET', target: s.username });
  res.json({ success: true, temporaryPassword: password });
}));
adminRouter.patch('/staff/:id', wrap((req, res) => {
  const s = db.getState().staff.find((x) => x.id === req.params.id);
  if (!s) throw ApiError.notFound('Account not found.', 'STAFF_NOT_FOUND');
  if (typeof req.body?.isActive === 'boolean') {
    if (!req.body.isActive) {
      if (s.id === req.staff!.id) throw ApiError.conflict('You cannot deactivate your own account.', 'SELF_DEACTIVATE');
      if (s.role === 'ADMIN' && db.getState().staff.filter((x) => x.role === 'ADMIN' && x.isActive).length <= 1) throw ApiError.conflict('At least one active admin is required.', 'LAST_ADMIN');
      s.tokenVersion += 1; // kicks out live sessions
    }
    s.isActive = req.body.isActive;
  }
  if (req.body?.displayName !== undefined) s.displayName = clean(req.body.displayName, 60) || s.displayName;
  db.save(); db.audit({ ...actorOf(req), action: 'STAFF_UPDATED', target: s.username, details: { isActive: s.isActive } });
  res.json({ success: true, staff: publicStaff(s) });
}));

/* ───────── audit + reports ───────── */
adminRouter.get('/audit', wrap((req, res) => {
  const limit = Math.min(500, Math.max(10, parseInt(String(req.query.limit || '200'), 10) || 200));
  res.json({ success: true, entries: db.readAudit(limit) });
}));

function buildReport(date: string) {
  const rows: any[] = date === todayString() ? db.getState().tokens.filter((t) => t.queueDate === date) : db.readArchive(date);
  const mins = (a?: string, b?: string) => (a && b ? (Date.parse(b) - Date.parse(a)) / 60000 : null);
  const avg = (xs: (number | null)[]) => { const v = xs.filter((x): x is number => x !== null && x >= 0); return v.length ? Math.round((v.reduce((p, c) => p + c, 0) / v.length) * 10) / 10 : null; };
  const byDoc = new Map<string, any[]>();
  for (const r of rows) { if (!byDoc.has(r.doctorId)) byDoc.set(r.doctorId, []); byDoc.get(r.doctorId)!.push(r); }
  const doctors = [...byDoc.entries()].map(([id, ts]) => ({
    doctorId: id, doctorName: ts[0].doctorName, registered: ts.length,
    completed: ts.filter((t) => t.status === 'COMPLETED').length,
    cancelled: ts.filter((t) => t.status === 'CANCELLED').length,
    noShow: ts.filter((t) => t.status === 'SKIPPED').length,
    stillOpen: ts.filter((t) => ACTIVE.includes(t.status)).length,
    emergency: ts.filter((t) => t.priority === 'EMERGENCY').length,
    avgWaitMinutes: avg(ts.map((t) => mins(t.registeredAt, t.calledAt))),
    avgConsultMinutes: avg(ts.map((t) => mins(t.startedAt || t.calledAt, t.completedAt)))
  }));
  const total = (k: string) => doctors.reduce((s, d: any) => s + d[k], 0);
  return { date, totals: { registered: total('registered'), completed: total('completed'), cancelled: total('cancelled'), noShow: total('noShow'), stillOpen: total('stillOpen') }, doctors };
}

adminRouter.get('/report', wrap((req, res) => {
  const date = String(req.query.date || todayString());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw ApiError.badRequest('Use date=YYYY-MM-DD.', 'INVALID_DATE');
  const rep = buildReport(date);
  if (req.query.format === 'csv') {
    const head = 'date,doctor,registered,completed,cancelled,no_show,still_open,emergency,avg_wait_min,avg_consult_min';
    const lines = rep.doctors.map((d) => [rep.date, `"${d.doctorName.replace(/"/g, '""')}"`, d.registered, d.completed, d.cancelled, d.noShow, d.stillOpen, d.emergency, d.avgWaitMinutes ?? '', d.avgConsultMinutes ?? ''].join(','));
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="mediflow-${date}.csv"`);
    return res.send([head, ...lines].join('\n'));
  }
  res.json({ success: true, ...rep });
}));
