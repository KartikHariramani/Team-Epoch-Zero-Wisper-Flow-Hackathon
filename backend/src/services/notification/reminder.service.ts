import { config } from '../../config';
import { db, newId, nowIso } from '../../database/db';
import { ReminderEvent, ReminderEventType, SupportedLanguage, Token } from '../../types';
import { logger } from '../../utils/logger';

function message(type: ReminderEventType, lang: SupportedLanguage, t: Token, room: string, minutes: number): string {
  const tn = t.tokenNumber;
  if (type === 'CALLED') {
    if (lang === 'hi') return `टोकन ${tn}, कृपया ${room} में ${t.doctorName} के पास जाएँ।`;
    if (lang === 'mr') return `टोकन ${tn}, कृपया ${room} मध्ये ${t.doctorName} यांच्याकडे जा.`;
    return `Token ${tn}: please go to ${room} to see ${t.doctorName}.`;
  }
  if (lang === 'hi') return `टोकन ${tn}: आपकी बारी लगभग ${minutes} मिनट में है। कृपया ओपीडी के पास आ जाएँ।`;
  if (lang === 'mr') return `टोकन ${tn}: तुमची वेळ सुमारे ${minutes} मिनिटांत आहे. कृपया ओपीडी जवळ या.`;
  return `Token ${tn}: your turn is in about ${minutes} minutes. Please come near the OPD.`;
}

export class ReminderService {
  private static timer: NodeJS.Timeout | null = null;

  private static add(token: Token, eventType: ReminderEventType, threshold: number, dedupeKey: string): ReminderEvent | null {
    const events = db.getState().reminderEvents;
    if (events.some((e) => e.dedupeKey === dedupeKey)) return null;
    const ev: ReminderEvent = {
      id: newId('rem'), dedupeKey, tokenId: token.id, tokenNumber: token.tokenNumber, eventType, thresholdMinutes: threshold,
      status: 'PENDING', attempts: 0, createdAt: nowIso()
    };
    events.push(ev);
    db.save();
    return ev;
  }

  /** Called every time a doctor calls or re-announces a patient. */
  public static onCalled(token: Token): void {
    this.add(token, 'CALLED', 0, `${token.id}:CALLED:${token.callCount}`);
    void this.dispatchPending();
  }

  /** Runs on a timer, so reminders fire even when the patient's phone/app is closed. */
  public static evaluateAll(): void {
    // Imported lazily to avoid a circular import with queueService.
    const { QueueService } = require('../queue/queueService');
    for (const t of db.getState().tokens) {
      if (t.status !== 'WAITING') continue;
      const e = QueueService.estimate(t);
      if (e.minutes <= config.warnMinutes) this.add(t, 'TEN_MINUTE_WARNING', config.warnMinutes, `${t.id}:WARN`);
    }
  }

  public static async dispatchPending(): Promise<void> {
    const pending = db.getState().reminderEvents.filter((e) => e.status === 'PENDING' && e.attempts < 3);
    for (const ev of pending) {
      const token = db.getState().tokens.find((t) => t.id === ev.tokenId);
      const patient = token ? db.getPatientById(token.patientId) : undefined;
      if (!token || !patient) { ev.status = 'FAILED'; ev.lastError = 'token gone'; continue; }
      if (!patient.phoneNumber || !config.notifyWebhookUrl) {
        // No outbound channel for this patient: the app/board announcement is the delivery path.
        ev.status = 'DELIVERED'; ev.channel = 'in-app'; ev.deliveredAt = nowIso();
        continue;
      }
      ev.attempts += 1;
      try {
        const doc = db.getDoctorById(token.doctorId);
        const text = message(ev.eventType, patient.language, token, doc?.roomLabel || 'the doctor room', config.warnMinutes);
        const ctrl = new AbortController();
        const to = setTimeout(() => ctrl.abort(), 5000);
        const res = await fetch(config.notifyWebhookUrl, {
          method: 'POST', signal: ctrl.signal,
          headers: { 'Content-Type': 'application/json', ...(config.notifyWebhookSecret ? { 'X-Webhook-Secret': config.notifyWebhookSecret } : {}) },
          body: JSON.stringify({ event: ev.eventType, to: patient.phoneNumber, language: patient.language, message: text, tokenNumber: token.tokenNumber, hospital: config.hospitalName })
        }).finally(() => clearTimeout(to));
        if (!res.ok) throw new Error(`webhook HTTP ${res.status}`);
        ev.status = 'DELIVERED'; ev.channel = 'webhook'; ev.deliveredAt = nowIso(); ev.lastError = undefined;
      } catch (err) {
        ev.lastError = String(err);
        if (ev.attempts >= 3) ev.status = 'FAILED';
        logger.warn('Notification delivery failed', { token: token.tokenNumber, attempts: ev.attempts, error: ev.lastError });
      }
    }
    db.save();
  }

  public static start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      try { db.rolloverIfNeeded(); this.evaluateAll(); void this.dispatchPending(); } catch (err) { logger.error('Background tick failed', { error: String(err) }); }
    }, 10_000);
    this.timer.unref?.();
  }

  public static stop(): void { if (this.timer) { clearInterval(this.timer); this.timer = null; } }
}
