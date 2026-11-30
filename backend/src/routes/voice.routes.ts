import { Router } from 'express';
import { config } from '../config';
import { db } from '../database/db';
import { rateLimit } from '../security/http';
import { parseIntent } from '../services/nlp/intentParser';
import { getLocalizedResponse } from '../services/nlp/templates';
import { R } from '../services/nlp/voiceReplies';
import { QueueService } from '../services/queue/queueService';
import { ApiError } from '../utils/ApiError';
import { SupportedLanguage, Token } from '../types';

export const voiceRouter = Router();
const LANGS = ['hi', 'mr', 'en'];

voiceRouter.post('/interact', rateLimit('voice', 90, 60_000), (req, res, next) => {
  try {
    const body = req.body || {};
    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 300) : '';
    if (!text) throw ApiError.badRequest('Valid text input is required.', 'MISSING_TEXT');
    const language: SupportedLanguage = LANGS.includes(body.language) ? body.language : 'hi';
    const intentResult = parseIntent(text, language);
    const ip = req.ip || 'unknown';

    // Identity comes ONLY from the session's token + PIN, never from names/numbers spoken aloud:
    // otherwise anyone could ask about another patient by saying "token G-004".
    let owner: Token | null = null;
    let credentialsRejected = false;
    if (body.tokenNumber && body.pin) {
      try { owner = QueueService.authenticatePatient(body.tokenNumber, body.pin, ip); } catch (e) {
        if (e instanceof ApiError && e.statusCode === 429) throw e;
        credentialsRejected = true;
      }
    }

    let responseText = '';
    let data: any = {};
    switch (intentResult.intent) {
      case 'REGISTER_PATIENT': {
        if (owner && ['WAITING', 'CALLED', 'IN_CONSULTATION'].includes(owner.status)) {
          responseText = R.alreadyHave(language, owner.tokenNumber);
          data = { queueStatus: QueueService.statusFor(owner) };
          break;
        }
        if (config.registrationMode === 'staff_only') { responseText = R.staffOnly(language); data = { staffOnly: true }; break; }
        const name = intentResult.entities.patientName;
        if (!name) { responseText = R.needName(language); data = { needName: true }; break; }
        const wanted = (intentResult.entities.department || '').toLowerCase();
        const dept = db.getState().departments.find((d) => d.isActive && d.name.toLowerCase() === wanted)
          || db.getState().departments.find((d) => d.isActive);
        const { token, pin } = QueueService.registerPatient(
          { patientName: name, language, departmentId: dept?.id, source: 'VOICE' }, { actor: 'voice', role: 'PATIENT', ip }
        );
        const st = QueueService.statusFor(token);
        responseText = R.registered(language, name, token.tokenNumber, pin, st.ahead, st.estimatedMinutes, token.doctorName, st.roomLabel || '');
        data = { token: { ...QueueService.toPublic(token, true) }, pin, queueStatus: st };
        break;
      }
      case 'CHECK_WAIT_TIME':
      case 'CHECK_QUEUE_POSITION':
      case 'CHECK_TOKEN_STATUS': {
        if (!owner) { responseText = R.needToken(language); data = { needToken: true, credentialsRejected }; break; }
        const st = QueueService.statusFor(owner);
        responseText = R.patient(intentResult.intent, language, st);
        data = { queueStatus: st };
        break;
      }
      case 'CHECK_DOCTOR_STATUS': {
        const docs = owner
          ? db.getState().doctors.filter((d) => d.id === owner!.doctorId)
          : db.getState().doctors.filter((d) => d.isActive);
        responseText = R.doctors(language, docs.map((d) => ({ name: d.name, room: d.roomLabel, on: d.isAvailable })));
        break;
      }
      default:
        responseText = getLocalizedResponse(intentResult.intent, language);
    }
    res.json({ intent: intentResult.intent, responseText, audioPrompt: true, data });
  } catch (e) { next(e); }
});
