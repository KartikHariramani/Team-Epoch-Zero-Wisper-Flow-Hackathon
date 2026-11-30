import { Router, Request } from 'express';
import { config } from '../config';
import { rateLimit } from '../security/http';
import { QueueService } from '../services/queue/queueService';
import { ApiError } from '../utils/ApiError';

export const queueRouter = Router();

const credsOf = (req: Request) => ({
  tokenNumber: req.headers['x-token-number'] ?? req.body?.tokenNumber,
  pin: req.headers['x-token-pin'] ?? req.body?.pin
});

// Self-registration (patients / families). Rate-limited per IP; can be disabled with REGISTRATION_MODE=staff_only.
queueRouter.post('/register', rateLimit('self-register', config.selfRegisterPerHourPerIp, 3_600_000), (req, res, next) => {
  try {
    if (config.registrationMode === 'staff_only') {
      throw ApiError.forbidden('Tokens are issued at the reception desk.', 'REGISTRATION_STAFF_ONLY');
    }
    const b = req.body || {};
    const { token, pin } = QueueService.registerPatient(
      { patientName: b.patientName ?? b.fullName, language: b.language, departmentId: b.departmentId, phoneNumber: b.phoneNumber, source: 'SELF' },
      { actor: 'patient', role: 'PATIENT', ip: req.ip }
    );
    const status = QueueService.statusFor(token);
    res.status(201).json({ success: true, token: QueueService.toPublic(token, true), pin, status, data: { token: QueueService.toPublic(token, true), pin, status } });
  } catch (e) { next(e); }
});

// A patient proves ownership with token + PIN (headers, so the PIN never lands in URLs or access logs).
queueRouter.get('/me', (req, res, next) => {
  try {
    const { tokenNumber, pin } = credsOf(req);
    const t = QueueService.authenticatePatient(tokenNumber, pin, req.ip);
    res.json({ success: true, ...QueueService.statusFor(t) });
  } catch (e) { next(e); }
});

queueRouter.post('/cancel', (req, res, next) => {
  try {
    const { tokenNumber, pin } = credsOf(req);
    const t = QueueService.authenticatePatient(tokenNumber, pin, req.ip);
    QueueService.cancelOwn(t, { actor: 'patient', role: 'PATIENT', ip: req.ip });
    res.json({ success: true, message: `Token ${t.tokenNumber} released.` });
  } catch (e) { next(e); }
});
