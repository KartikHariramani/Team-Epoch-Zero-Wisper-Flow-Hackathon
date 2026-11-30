import { Router, Response } from 'express';
import { db } from '../database/db';
import { AuthedRequest, actorOf, requireStaff } from '../security/session';
import { QueueService, normalizePhone } from '../services/queue/queueService';
import { ApiError } from '../utils/ApiError';
import { Priority } from '../types';

export const staffRouter = Router();
const wrap = (fn: (req: AuthedRequest, res: Response) => unknown) => (req: AuthedRequest, res: Response, next: (e?: any) => void) => {
  try { fn(req, res); } catch (e) { next(e); }
};
const str = (v: unknown) => (typeof v === 'string' ? v : undefined);

/** Doctors act only on their own queue; reception and admins must explicitly select a doctor. */
function clinicalDoctorId(req: AuthedRequest): string {
  const s = req.staff!;
  if (s.role === 'DOCTOR') {
    if (!s.doctorId) throw ApiError.forbidden('This doctor account is not linked to a doctor profile.', 'DOCTOR_NOT_LINKED');
    return s.doctorId;
  }
  if (s.role === 'ADMIN' || s.role === 'RECEPTION') {
    const id = str(req.body?.doctorId);
    if (!id) throw ApiError.badRequest('doctorId is required.', 'MISSING_DOCTOR');
    return id;
  }
  throw ApiError.forbidden('A doctor must be selected to run queue actions.');
}
const needToken = (req: AuthedRequest) => {
  const tn = str(req.body?.tokenNumber);
  if (!tn) throw ApiError.badRequest('Token number is required.', 'MISSING_TOKEN_NUMBER');
  return tn;
};

staffRouter.get('/snapshot', requireStaff(), wrap((req, res) => {
  const s = req.staff!;
  res.json({ success: true, ...QueueService.snapshot(s.role, s.role === 'DOCTOR' ? s.doctorId : undefined) });
}));

/* ───────── reception ───────── */
staffRouter.post('/register', requireStaff('RECEPTION', 'ADMIN'), wrap((req, res) => {
  const b = req.body || {};
  const age = b.age === undefined || b.age === '' ? undefined : Number(b.age);
  const { token, pin } = QueueService.registerPatient({
    patientName: b.patientName, language: b.language, departmentId: str(b.departmentId), doctorId: str(b.doctorId),
    phoneNumber: b.phoneNumber, age, priority: (b.priority as Priority) || 'NORMAL', priorityReason: str(b.priorityReason),
    source: 'RECEPTION', registeredBy: req.staff!.username
  }, actorOf(req));
  // The PIN is shown to staff exactly once, to print on the slip.
  res.status(201).json({ success: true, token: QueueService.staffToken(token, req.staff!.role), pin, status: QueueService.statusFor(token) });
}));

staffRouter.post('/tokens/cancel', requireStaff('RECEPTION', 'ADMIN'), wrap((req, res) => {
  const t = QueueService.cancelByStaff(needToken(req), str(req.body?.reason), actorOf(req));
  res.json({ success: true, token: QueueService.staffToken(t, req.staff!.role) });
}));
staffRouter.post('/tokens/transfer', requireStaff('RECEPTION', 'ADMIN'), wrap((req, res) => {
  const t = QueueService.transfer(needToken(req), String(req.body?.doctorId || ''), actorOf(req));
  res.json({ success: true, token: QueueService.staffToken(t, req.staff!.role) });
}));
staffRouter.post('/tokens/priority', requireStaff('RECEPTION', 'ADMIN'), wrap((req, res) => {
  const t = QueueService.setPriority(needToken(req), req.body?.priority, str(req.body?.reason), actorOf(req));
  res.json({ success: true, token: QueueService.staffToken(t, req.staff!.role) });
}));
staffRouter.post('/tokens/reissue-pin', requireStaff('RECEPTION', 'ADMIN'), wrap((req, res) => {
  const { token, pin } = QueueService.reissuePin(needToken(req), actorOf(req));
  res.json({ success: true, token: QueueService.staffToken(token, req.staff!.role), pin });
}));
staffRouter.post('/tokens/requeue', requireStaff('RECEPTION', 'ADMIN', 'DOCTOR'), wrap((req, res) => {
  const tn = needToken(req);
  const t = db.getTokenByNumber(tn);
  if (req.staff!.role === 'DOCTOR' && t && t.doctorId !== req.staff!.doctorId) throw ApiError.forbidden("That token belongs to another doctor's queue.", 'NOT_YOUR_PATIENT');
  const out = QueueService.requeueSkipped(tn, actorOf(req));
  res.json({ success: true, token: QueueService.staffToken(out, req.staff!.role) });
}));

/* ───────── doctor cabin ───────── */
staffRouter.post('/doctor/call-next', requireStaff('DOCTOR', 'RECEPTION', 'ADMIN'), wrap((req, res) => {
  const r = QueueService.callNext(clinicalDoctorId(req), actorOf(req));
  res.json({ success: true, calledToken: r.calledToken && QueueService.staffToken(r.calledToken, req.staff!.role), remainingWaiting: r.remainingWaiting });
}));
staffRouter.post('/doctor/start', requireStaff('DOCTOR', 'RECEPTION', 'ADMIN'), wrap((req, res) => {
  const t = QueueService.startConsultation(needToken(req), clinicalDoctorId(req), actorOf(req));
  res.json({ success: true, token: QueueService.staffToken(t, req.staff!.role) });
}));
staffRouter.post('/doctor/complete', requireStaff('DOCTOR', 'RECEPTION', 'ADMIN'), wrap((req, res) => {
  const docId = clinicalDoctorId(req);
  const t = QueueService.completeConsultation(needToken(req), docId, actorOf(req), req.body?.diagnosisNote);
  let next = null;
  if (req.body?.callNext) {
    const r = QueueService.callNext(docId, actorOf(req)); // same doctor, fresh queue state
    next = r.calledToken && QueueService.staffToken(r.calledToken, req.staff!.role);
  }
  res.json({ success: true, token: QueueService.staffToken(t, req.staff!.role), calledToken: next });
}));
staffRouter.post('/doctor/no-show', requireStaff('DOCTOR', 'RECEPTION', 'ADMIN'), wrap((req, res) => {
  const t = QueueService.markNoShow(needToken(req), clinicalDoctorId(req), actorOf(req));
  res.json({ success: true, token: QueueService.staffToken(t, req.staff!.role) });
}));
staffRouter.post('/doctor/recall', requireStaff('DOCTOR', 'RECEPTION', 'ADMIN'), wrap((req, res) => {
  const t = QueueService.recallCalled(needToken(req), clinicalDoctorId(req), actorOf(req));
  res.json({ success: true, token: QueueService.staffToken(t, req.staff!.role) });
}));
staffRouter.post('/doctor/availability', requireStaff('DOCTOR', 'RECEPTION', 'ADMIN'), wrap((req, res) => {
  const s = req.staff!;
  const docId = s.role === 'DOCTOR' ? s.doctorId : str(req.body?.doctorId);
  if (!docId) throw ApiError.badRequest('doctorId is required.', 'MISSING_DOCTOR');
  if (typeof req.body?.isAvailable !== 'boolean') throw ApiError.badRequest('isAvailable must be true or false.', 'INVALID_AVAILABILITY');
  const d = QueueService.setAvailability(docId, req.body.isAvailable, str(req.body?.reason), actorOf(req));
  res.json({ success: true, doctor: d });
}));

export { normalizePhone };
