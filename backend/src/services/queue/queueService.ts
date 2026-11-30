import crypto from 'crypto';
import { config } from '../../config';
import { db, newId, nowIso, todayString } from '../../database/db';
import { Department, Doctor, Patient, Priority, PublicToken, QueueStatusResponse, StaffRole, SupportedLanguage, Token, TokenSource } from '../../types';
import { ApiError } from '../../utils/ApiError';
import { clearKey, hit, peek } from '../../security/http';
import { randomPin } from '../../security/password';
import { ReminderService } from '../notification/reminder.service';
import { WaitTimeService } from './waitTime.service';

export interface Actor { actor: string; role: StaffRole | 'PATIENT' | 'SYSTEM'; ip?: string }

const ACTIVE: Token['status'][] = ['WAITING', 'CALLED', 'IN_CONSULTATION'];
const RANK: Record<Priority, number> = { EMERGENCY: 0, PRIORITY: 1, NORMAL: 2 };
const LANGS: SupportedLanguage[] = ['hi', 'mr', 'en'];

const pinMac = (tokenId: string, pin: string) =>
  crypto.createHmac('sha256', config.sessionSecret || db.getState().meta.sessionSecret).update(`${tokenId}:${pin}`).digest('hex');

function cleanText(v: unknown, max: number): string {
  return String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function normalizePhone(v: unknown): string | undefined {
  const raw = String(v ?? '').trim();
  if (!raw) return undefined;
  const digits = raw.replace(/[^\d+]/g, '');
  if (!/^\+?\d{10,15}$/.test(digits)) throw ApiError.badRequest('Enter a valid phone number (10-15 digits).', 'INVALID_PHONE');
  return digits;
}

export class QueueService {
  /* ───────── queue primitives ───────── */
  public static waitingFor(doctorId: string): Token[] {
    return db.getState().tokens
      .filter((t) => t.status === 'WAITING' && t.doctorId === doctorId)
      .sort((a, b) => RANK[a.priority] - RANK[b.priority] || Date.parse(a.queuedAt) - Date.parse(b.queuedAt) || a.sequenceNumber - b.sequenceNumber);
  }

  public static activeFor(doctorId: string): Token | undefined {
    return db.getState().tokens.find((t) => t.doctorId === doctorId && (t.status === 'CALLED' || t.status === 'IN_CONSULTATION'));
  }

  private static requireDoctor(id: string): Doctor {
    const d = db.getDoctorById(id);
    if (!d || !d.isActive) throw ApiError.notFound('Doctor not found.', 'DOCTOR_NOT_FOUND');
    return d;
  }

  private static requireToken(tokenNumber: string): Token {
    const t = db.getTokenByNumber(tokenNumber);
    if (!t) throw ApiError.notFound(`Token ${tokenNumber} does not exist today.`, 'TOKEN_NOT_FOUND');
    return t;
  }

  private static log(a: Actor, action: string, t?: Token | string, details?: Record<string, unknown>) {
    db.audit({ actor: a.actor, role: a.role, action, target: typeof t === 'string' ? t : t?.tokenNumber, details, ip: a.ip });
  }

  public static estimate(t: Token): { ahead: number; position: number; minutes: number } {
    if (t.status !== 'WAITING') return { ahead: 0, position: 0, minutes: 0 };
    const queue = this.waitingFor(t.doctorId);
    const idx = Math.max(0, queue.findIndex((x) => x.id === t.id));
    const doc = db.getDoctorById(t.doctorId);
    return { ahead: idx, position: idx + 1, minutes: WaitTimeService.estimateMinutes(doc, idx, this.activeFor(t.doctorId)) };
  }

  /* ───────── registration ───────── */
  private static pickDoctor(dept: Department, preferred?: string): Doctor {
    const inDept = db.getState().doctors.filter((d) => d.isActive && d.departmentId === dept.id);
    if (preferred) {
      const d = inDept.find((x) => x.id === preferred);
      if (!d) throw ApiError.badRequest('That doctor does not belong to this department.', 'DOCTOR_DEPARTMENT_MISMATCH');
      return d;
    }
    if (!inDept.length) throw ApiError.conflict(`No doctor is rostered for ${dept.name} today.`, 'NO_DOCTOR_IN_DEPARTMENT');
    // Least-loaded doctor wins; doctors on break only get patients when nobody else is on duty.
    const load = (d: Doctor) => {
      const waiting = this.waitingFor(d.id).length;
      const active = this.activeFor(d.id) ? 1 : 0;
      return (waiting + active) * WaitTimeService.averageMinutes(d) + (d.isAvailable ? 0 : 1000);
    };
    return [...inDept].sort((a, b) => load(a) - load(b))[0];
  }

  public static registerPatient(input: {
    patientName: string; language?: string; departmentId?: string; doctorId?: string; phoneNumber?: string;
    age?: number; priority?: Priority; priorityReason?: string; source: TokenSource; registeredBy?: string;
  }, actor: Actor): { token: Token; pin: string } {
    const name = cleanText(input.patientName, 80);
    if (name.length < 2) throw ApiError.badRequest('Please enter the patient name (at least 2 letters).', 'MISSING_PATIENT_NAME');
    const language = (LANGS as string[]).includes(input.language || '') ? (input.language as SupportedLanguage) : 'hi';
    const phone = normalizePhone(input.phoneNumber);
    const dept = input.departmentId
      ? db.getDepartmentById(input.departmentId)
      : db.getState().departments.find((d) => d.isActive);
    if (!dept || !dept.isActive) throw ApiError.notFound('Invalid department selected.', 'DEPARTMENT_NOT_FOUND');

    const priority: Priority = input.priority && RANK[input.priority] !== undefined ? input.priority : 'NORMAL';
    if (priority !== 'NORMAL') {
      if (input.source !== 'RECEPTION') throw ApiError.forbidden('Only reception can set a priority.', 'PRIORITY_STAFF_ONLY');
      if (cleanText(input.priorityReason, 120).length < 3) throw ApiError.badRequest('A reason is required for priority patients.', 'PRIORITY_REASON_REQUIRED');
    }
    if (phone && config.maxActiveTokensPerPhone > 0) {
      const mine = db.getState().patients.filter((p) => p.phoneNumber === phone).map((p) => p.id);
      const open = db.getState().tokens.filter((t) => ACTIVE.includes(t.status) && mine.includes(t.patientId)).length;
      if (open >= config.maxActiveTokensPerPhone) {
        throw ApiError.conflict('This phone number already has an active token. Please check your slip or ask reception.', 'DUPLICATE_ACTIVE_TOKEN');
      }
    }

    const doctor = this.pickDoctor(dept, input.doctorId);
    const ts = nowIso();
    const patient: Patient = {
      id: db.nextPatientId(), fullName: name, phoneNumber: phone, language, createdAt: ts,
      age: Number.isFinite(input.age) && input.age! > 0 && input.age! < 125 ? Math.floor(input.age!) : undefined
    };
    db.getState().patients.push(patient);
    const { sequenceNumber, tokenNumber } = db.nextTokenNumber(dept);
    const pin = randomPin();
    const id = newId('tok');
    const token: Token = {
      id, tokenNumber, queueDate: todayString(), patientId: patient.id, patientName: name,
      departmentId: dept.id, departmentName: dept.name, doctorId: doctor.id, doctorName: doctor.name,
      language, status: 'WAITING', priority, priorityReason: priority === 'NORMAL' ? undefined : cleanText(input.priorityReason, 120),
      source: input.source, sequenceNumber, pinHash: pinMac(id, pin), registeredAt: ts, queuedAt: ts,
      callCount: 0, registeredBy: input.registeredBy, createdAt: ts
    };
    db.getState().tokens.push(token);
    db.save();
    this.log(actor, 'TOKEN_REGISTERED', token, { source: input.source, priority, doctorId: doctor.id });
    return { token, pin };
  }

  /* ───────── patient access (token + PIN) ───────── */
  public static authenticatePatient(tokenNumber: unknown, pin: unknown, ip = 'unknown'): Token {
    const tn = String(tokenNumber || '').trim().toUpperCase();
    const p = String(pin || '').trim();
    const invalid = () => ApiError.unauthorized('Token or PIN is not correct. Please check your slip.', 'TOKEN_OR_PIN_INVALID');
    if (!/^[A-Z]{1,3}-\d{1,5}$/.test(tn) || !/^\d{4}$/.test(p)) throw invalid();
    const lockTok = `pin-tok:${tn}`;
    const lockIp = `pin-ip:${ip}`;
    const wait = Math.max(peek(lockTok, 6), peek(lockIp, 40));
    if (wait) throw ApiError.tooMany('Too many wrong PIN attempts. Please wait or ask reception.', 'PIN_LOCKED', wait);
    const t = db.getTokenByNumber(tn);
    const expected = t ? pinMac(t.id, p) : '';
    const ok = Boolean(t && t.pinHash.length === expected.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(t.pinHash)));
    if (!ok) {
      hit(lockTok, 6, 10 * 60_000);
      hit(lockIp, 40, 10 * 60_000);
      throw invalid();
    }
    clearKey(lockTok);
    return t!;
  }

  public static toPublic(t: Token, includeName = false): PublicToken {
    return {
      tokenNumber: t.tokenNumber, status: t.status, doctorName: t.doctorName, departmentName: t.departmentName,
      ...(includeName ? { patientName: t.patientName } : {})
    };
  }

  public static statusFor(t: Token): QueueStatusResponse {
    const e = this.estimate(t);
    const doc = db.getDoctorById(t.doctorId);
    const active = this.activeFor(t.doctorId);
    return {
      tokenNumber: t.tokenNumber, status: t.status, position: e.position, patientsAhead: e.ahead, ahead: e.ahead,
      estimatedMinutes: e.minutes, doctorId: t.doctorId, doctorName: t.doctorName, roomLabel: doc?.roomLabel,
      departmentName: t.departmentName, isDoctorAvailable: doc ? doc.isAvailable : false, breakReason: doc?.breakReason,
      activeQueueCount: this.waitingFor(t.doctorId).length, callCount: t.callCount, lastCalledAt: t.lastCalledAt,
      priority: t.priority, nowServing: active ? active.tokenNumber : null,
      token: this.toPublic(t, true), calledToken: active ? this.toPublic(active) : null
    };
  }

  public static noToken(): QueueStatusResponse {
    return {
      tokenNumber: null, status: 'NO_ACTIVE_TOKEN', position: 0, patientsAhead: 0, ahead: 0, estimatedMinutes: 0,
      doctorName: '', isDoctorAvailable: true, activeQueueCount: 0, callCount: 0, token: null, calledToken: null
    };
  }

  public static cancelOwn(t: Token, a: Actor): Token {
    if (t.status !== 'WAITING') {
      throw ApiError.conflict('Only a waiting token can be released here. Please talk to reception.', 'INVALID_TOKEN_STATE');
    }
    return this.finishCancel(t, 'CANCELLED_BY_PATIENT', a);
  }

  private static finishCancel(t: Token, reason: string, a: Actor): Token {
    t.status = 'CANCELLED'; t.cancelledAt = nowIso(); t.cancelReason = reason;
    const doc = db.getDoctorById(t.doctorId);
    if (doc && doc.currentTokenId === t.id) { doc.currentTokenId = undefined; doc.currentTokenNumber = undefined; }
    db.save();
    this.log(a, 'TOKEN_CANCELLED', t, { reason });
    return t;
  }

  /* ───────── public lobby board (no personal data) ───────── */
  public static board() {
    const doctors = db.getState().doctors.filter((d) => d.isActive).map((d) => {
      const active = this.activeFor(d.id);
      const waiting = this.waitingFor(d.id);
      const dept = db.getDepartmentById(d.departmentId);
      return {
        doctorId: d.id, doctorName: d.name, roomLabel: d.roomLabel, department: dept?.name || '',
        isAvailable: d.isAvailable, breakReason: d.breakReason || null,
        nowServing: active ? active.tokenNumber : null, nowStatus: active ? active.status : null,
        callCount: active ? active.callCount : 0, lastCalledAt: active?.lastCalledAt || null,
        nextUp: waiting.slice(0, 3).map((t) => t.tokenNumber), waitingCount: waiting.length,
        avgMinutes: WaitTimeService.averageMinutes(d)
      };
    });
    return { hospitalName: config.hospitalName, date: todayString(), updatedAt: nowIso(), doctors };
  }

  public static departmentsPublic() {
    return db.getState().departments.filter((d) => d.isActive).map((d) => {
      const docs = db.getState().doctors.filter((x) => x.isActive && x.departmentId === d.id);
      return { id: d.id, name: d.name, tokenPrefix: d.tokenPrefix, doctors: docs.length, doctorsOnDuty: docs.filter((x) => x.isAvailable).length };
    });
  }

  /* ───────── staff views ───────── */
  public static staffToken(t: Token, role: StaffRole) {
    const { pinHash: _ph, ...rest } = t;
    const p = db.getPatientById(t.patientId);
    const e = this.estimate(t);
    return { ...rest, ...(role === 'RECEPTION' ? { diagnosisNote: undefined } : {}), patientAge: p?.age, ...(role === 'DOCTOR' ? {} : { phoneNumber: p?.phoneNumber }), position: e.position, estimatedMinutes: e.minutes };
  }

  public static snapshot(role: StaffRole, doctorId?: string) {
    const tokens = db.getState().tokens
      .filter((t) => !doctorId || t.doctorId === doctorId)
      .sort((a, b) => a.sequenceNumber - b.sequenceNumber)
      .map((t) => this.staffToken(t, role));
    const doctors = db.getState().doctors.filter((d) => d.isActive && (!doctorId || d.id === doctorId)).map((d) => {
      const waiting = this.waitingFor(d.id);
      const active = this.activeFor(d.id);
      return {
        ...d, department: db.getDepartmentById(d.departmentId)?.name || '', avgMinutes: WaitTimeService.averageMinutes(d),
        waitingCount: waiting.length, active: active ? this.staffToken(active, role) : null,
        nextToken: waiting[0]?.tokenNumber || null
      };
    });
    return { date: todayString(), hospitalName: config.hospitalName, doctors, tokens, departments: db.getState().departments.filter((d) => d.isActive) };
  }

  /* ───────── doctor workflow ───────── */
  public static callNext(doctorId: string, a: Actor): { calledToken: Token | null; remainingWaiting: number } {
    const doc = this.requireDoctor(doctorId);
    if (!doc.isAvailable) throw ApiError.conflict('You are marked as on break. Switch to on duty to call patients.', 'DOCTOR_UNAVAILABLE');
    const active = this.activeFor(doc.id);
    if (active?.status === 'IN_CONSULTATION') {
      throw ApiError.conflict(`Token ${active.tokenNumber} is still in consultation. Complete it first.`, 'CONSULTATION_IN_PROGRESS');
    }
    if (active?.status === 'CALLED') {
      throw ApiError.conflict(`Token ${active.tokenNumber} has been called. Start the consultation, recall, or mark no-show first.`, 'PATIENT_ALREADY_CALLED');
    }
    const next = this.waitingFor(doc.id)[0];
    if (!next) { doc.currentTokenId = undefined; doc.currentTokenNumber = undefined; db.save(); return { calledToken: null, remainingWaiting: 0 }; }
    const ts = nowIso();
    next.status = 'CALLED'; next.calledAt = next.calledAt || ts; next.lastCalledAt = ts; next.callCount += 1;
    doc.currentTokenId = next.id; doc.currentTokenNumber = next.tokenNumber; doc.updatedAt = ts;
    db.save();
    ReminderService.onCalled(next);
    this.log(a, 'PATIENT_CALLED', next, { doctorId: doc.id, priority: next.priority });
    return { calledToken: next, remainingWaiting: this.waitingFor(doc.id).length };
  }

  /** Re-announce the currently called patient (they did not hear / did not come). */
  public static recallCalled(tokenNumber: string, doctorId: string, a: Actor): Token {
    const t = this.requireToken(tokenNumber);
    this.assertDoctorOwns(t, doctorId);
    if (t.status !== 'CALLED') throw ApiError.conflict('Only a called patient can be re-announced.', 'INVALID_TOKEN_STATE');
    t.callCount += 1; t.lastCalledAt = nowIso();
    db.save();
    ReminderService.onCalled(t);
    this.log(a, 'PATIENT_RECALLED', t, { callCount: t.callCount });
    return t;
  }

  public static startConsultation(tokenNumber: string, doctorId: string, a: Actor): Token {
    const t = this.requireToken(tokenNumber);
    this.assertDoctorOwns(t, doctorId);
    if (t.status !== 'CALLED') throw ApiError.conflict('Only a called patient can start consultation.', 'INVALID_TOKEN_STATE');
    t.status = 'IN_CONSULTATION'; t.startedAt = nowIso();
    db.save();
    this.log(a, 'CONSULTATION_STARTED', t);
    return t;
  }

  public static completeConsultation(tokenNumber: string, doctorId: string, a: Actor, diagnosisNote?: unknown): Token {
    const t = this.requireToken(tokenNumber);
    this.assertDoctorOwns(t, doctorId);
    if (t.status === 'COMPLETED') throw ApiError.conflict(`Token ${tokenNumber} is already completed.`, 'TOKEN_ALREADY_COMPLETED');
    if (t.status !== 'IN_CONSULTATION' && t.status !== 'CALLED') throw ApiError.conflict('Only a patient who has been called can be completed.', 'INVALID_TOKEN_STATE');
    if (diagnosisNote !== undefined && typeof diagnosisNote !== 'string') throw ApiError.badRequest('Diagnosis note must be text.', 'INVALID_DIAGNOSIS_NOTE');
    if (typeof diagnosisNote === 'string' && diagnosisNote.length > 1000) throw ApiError.badRequest('Diagnosis note must be 1,000 characters or less.', 'DIAGNOSIS_NOTE_TOO_LONG');
    t.startedAt = t.startedAt || t.calledAt || nowIso();
    t.diagnosisNote = typeof diagnosisNote === 'string' ? cleanText(diagnosisNote, 1000) || undefined : undefined;
    t.status = 'COMPLETED'; t.completedAt = nowIso();
    const doc = db.getDoctorById(t.doctorId);
    if (doc && doc.currentTokenId === t.id) { doc.currentTokenId = undefined; doc.currentTokenNumber = undefined; }
    db.save();
    this.log(a, 'CONSULTATION_COMPLETED', t, { diagnosisRecorded: Boolean(t.diagnosisNote) });
    return t;
  }

  public static markNoShow(tokenNumber: string, doctorId: string, a: Actor): Token {
    const t = this.requireToken(tokenNumber);
    this.assertDoctorOwns(t, doctorId);
    if (t.status !== 'CALLED') throw ApiError.conflict('Only a called patient can be marked no-show.', 'INVALID_TOKEN_STATE');
    t.status = 'SKIPPED'; t.skippedAt = nowIso();
    const doc = db.getDoctorById(t.doctorId);
    if (doc && doc.currentTokenId === t.id) { doc.currentTokenId = undefined; doc.currentTokenNumber = undefined; }
    db.save();
    this.log(a, 'PATIENT_NO_SHOW', t);
    return t;
  }

  /** Patient turned up late: put a no-show back in the queue (at the back of their priority class). */
  public static requeueSkipped(tokenNumber: string, a: Actor): Token {
    const t = this.requireToken(tokenNumber);
    if (t.status !== 'SKIPPED') throw ApiError.conflict('Only a no-show token can be re-queued.', 'INVALID_TOKEN_STATE');
    t.status = 'WAITING'; t.queuedAt = nowIso(); t.skippedAt = undefined;
    db.save();
    this.log(a, 'TOKEN_REQUEUED', t);
    return t;
  }

  public static setAvailability(doctorId: string, isAvailable: boolean, reason: string | undefined, a: Actor): Doctor {
    const d = this.requireDoctor(doctorId);
    d.isAvailable = Boolean(isAvailable);
    d.breakReason = d.isAvailable ? undefined : cleanText(reason, 60) || undefined;
    d.updatedAt = nowIso();
    db.save();
    this.log(a, d.isAvailable ? 'DOCTOR_ON_DUTY' : 'DOCTOR_ON_BREAK', undefined, { doctorId, reason: d.breakReason });
    return d;
  }

  private static assertDoctorOwns(t: Token, doctorId: string) {
    if (t.doctorId !== doctorId) throw ApiError.forbidden(`Token ${t.tokenNumber} belongs to another doctor's queue.`, 'NOT_YOUR_PATIENT');
  }

  /* ───────── reception ───────── */
  public static cancelByStaff(tokenNumber: string, reason: string | undefined, a: Actor): Token {
    const t = this.requireToken(tokenNumber);
    if (!ACTIVE.includes(t.status) && t.status !== 'SKIPPED') throw ApiError.conflict(`Cannot cancel a token that is ${t.status}.`, 'INVALID_TOKEN_STATE');
    return this.finishCancel(t, cleanText(reason, 80) || 'CANCELLED_BY_STAFF', a);
  }

  public static transfer(tokenNumber: string, doctorId: string, a: Actor): Token {
    const t = this.requireToken(tokenNumber);
    if (t.status !== 'WAITING') throw ApiError.conflict('Only waiting tokens can be moved to another doctor.', 'INVALID_TOKEN_STATE');
    const doc = this.requireDoctor(doctorId);
    if (doc.departmentId !== t.departmentId) throw ApiError.badRequest('Doctor belongs to a different department.', 'DOCTOR_DEPARTMENT_MISMATCH');
    const from = t.doctorName;
    t.doctorId = doc.id; t.doctorName = doc.name;
    db.save();
    this.log(a, 'TOKEN_TRANSFERRED', t, { from, to: doc.name });
    return t;
  }

  public static setPriority(tokenNumber: string, priority: Priority, reason: string | undefined, a: Actor): Token {
    const t = this.requireToken(tokenNumber);
    if (t.status !== 'WAITING') throw ApiError.conflict('Priority can only change while waiting.', 'INVALID_TOKEN_STATE');
    if (RANK[priority] === undefined) throw ApiError.badRequest('Unknown priority.', 'INVALID_PRIORITY');
    if (priority !== 'NORMAL' && cleanText(reason, 120).length < 3) throw ApiError.badRequest('A reason is required for priority patients.', 'PRIORITY_REASON_REQUIRED');
    t.priority = priority; t.priorityReason = priority === 'NORMAL' ? undefined : cleanText(reason, 120);
    db.save();
    this.log(a, 'PRIORITY_CHANGED', t, { priority, reason: t.priorityReason });
    return t;
  }

  /** Lost slip: issue a fresh PIN (old one stops working). Shown once to the staff member. */
  public static reissuePin(tokenNumber: string, a: Actor): { token: Token; pin: string } {
    const t = this.requireToken(tokenNumber);
    if (!ACTIVE.includes(t.status)) throw ApiError.conflict('Token is no longer active.', 'INVALID_TOKEN_STATE');
    const pin = randomPin();
    t.pinHash = pinMac(t.id, pin);
    db.save();
    this.log(a, 'PIN_REISSUED', t);
    return { token: t, pin };
  }
}
