import { db } from '../../database/db';
import { ReminderEvent, Token } from '../../types';

export class ReminderService {
  /**
   * Evaluates a token's estimated waiting time and checks if it reaches
   * the 10-minute threshold or is CALLED.
   * Prevents duplicate event spamming through database-backed deduplication.
   */
  public static evaluateAndTriggerReminders(token: Token, estimatedMinutes: number): ReminderEvent | null {
    if (token.status !== 'WAITING' && token.status !== 'CALLED') {
      return null;
    }

    // Event 1: Called Alert
    if (token.status === 'CALLED') {
      if (!db.hasReminderEvent(token.tokenNumber, 0)) {
        return db.addReminderEvent({
          tokenId: token.id,
          tokenNumber: token.tokenNumber,
          eventType: 'CALLED',
          thresholdMinutes: 0,
          status: 'PENDING'
        });
      }
      return null;
    }

    // Event 2: 10-minute Threshold Warning
    if (token.status === 'WAITING' && estimatedMinutes <= 10 && estimatedMinutes > 0) {
      if (!db.hasReminderEvent(token.tokenNumber, 10)) {
        return db.addReminderEvent({
          tokenId: token.id,
          tokenNumber: token.tokenNumber,
          eventType: 'TEN_MINUTE_WARNING',
          thresholdMinutes: 10,
          status: 'PENDING'
        });
      }
    }

    return null;
  }

  public static getPendingReminders(tokenNumber?: string): ReminderEvent[] {
    const all = db.getReminderEvents();
    if (tokenNumber) {
      const normalized = tokenNumber.trim().toUpperCase();
      return all.filter(r => r.tokenNumber.toUpperCase() === normalized);
    }
    return all;
  }
}
