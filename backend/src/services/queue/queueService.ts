import { db } from '../../database/db';
import { SupportedLanguage, Token } from '../../types';

export class QueueService {
  public static registerPatient(patientName: string, language: SupportedLanguage = 'hi'): Token {
    const tokenNumber = db.getNextTokenNumber();
    const newToken: Token = {
      id: `tok-${Date.now()}`,
      tokenNumber,
      patientName: patientName || `Patient ${tokenNumber}`,
      department: 'General OPD',
      language,
      status: 'WAITING',
      createdAt: new Date().toISOString()
    };
    db.addToken(newToken);
    return newToken;
  }

  public static getQueueStatus(tokenNumber?: string) {
    const tokens = db.getTokens();
    const doctors = db.getDoctors();
    const doc = doctors[0];
    const avgDuration = doc ? doc.avgConsultationMinutes : 5;

    // Filter waiting tokens in FIFO order
    const waitingTokens = tokens.filter(t => t.status === 'WAITING');
    const calledToken = tokens.find(t => t.status === 'CALLED') || null;

    let targetToken = tokenNumber ? tokens.find(t => t.tokenNumber === tokenNumber) : null;
    if (!targetToken && waitingTokens.length > 0) {
      targetToken = waitingTokens[0];
    }

    let ahead = 0;
    let position = 0;

    if (targetToken && targetToken.status === 'WAITING') {
      const idx = waitingTokens.findIndex(t => t.tokenNumber === targetToken?.tokenNumber);
      if (idx !== -1) {
        ahead = idx;
        position = idx + 1;
      }
    }

    const estimatedMinutes = Math.max(2, ahead * avgDuration);

    return {
      token: targetToken,
      tokenNumber: targetToken ? targetToken.tokenNumber : null,
      status: targetToken ? targetToken.status : 'NO_ACTIVE_TOKEN',
      position,
      ahead,
      estimatedMinutes,
      isDoctorAvailable: doc ? doc.isAvailable : true,
      doctorName: doc ? doc.name : 'Dr. Sharma',
      activeQueueCount: waitingTokens.length,
      calledToken
    };
  }

  public static callNextPatient(): { calledToken: Token | null; remainingWaiting: number } {
    const tokens = db.getTokens();
    // Mark previous called token as completed
    const currentCalled = tokens.find(t => t.status === 'CALLED');
    if (currentCalled) {
      db.updateToken(currentCalled.tokenNumber, {
        status: 'COMPLETED',
        completedAt: new Date().toISOString()
      });
    }

    // Call first waiting token
    const nextWaiting = tokens.find(t => t.status === 'WAITING');
    if (nextWaiting) {
      db.updateToken(nextWaiting.tokenNumber, {
        status: 'CALLED',
        calledAt: new Date().toISOString()
      });
      return {
        calledToken: nextWaiting,
        remainingWaiting: tokens.filter(t => t.status === 'WAITING').length - 1
      };
    }

    return {
      calledToken: null,
      remainingWaiting: 0
    };
  }
}
