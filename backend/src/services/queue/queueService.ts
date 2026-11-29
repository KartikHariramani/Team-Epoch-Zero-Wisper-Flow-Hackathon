import { db } from '../../database/db';
import { QueueStatusResponse, SupportedLanguage, Token } from '../../types';
import { ApiError } from '../../utils/ApiError';
import { ReminderService } from '../notification/reminder.service';
import { WaitTimeService } from './waitTime.service';

export class QueueService {
  /**
   * Registers a patient for OPD consultation and generates an atomic, persistent token.
   */
  public static registerPatient(
    patientName: string,
    language: SupportedLanguage = 'hi',
    departmentId: string = 'dept-gen-opd',
    phoneNumber?: string
  ): Token {
    const trimmedName = (patientName || '').trim();
    if (!trimmedName) {
      throw ApiError.badRequest('Patient full name is required.', 'MISSING_PATIENT_NAME');
    }

    const dept = db.getDepartmentById(departmentId) || db.getDepartments()[0];
    if (!dept) {
      throw ApiError.notFound('Invalid department selected.', 'DEPARTMENT_NOT_FOUND');
    }

    // Assign to first available doctor in the department
    const doctors = db.getDoctors().filter(d => d.departmentId === dept.id);
    const assignedDoctor = doctors.find(d => d.isAvailable) || doctors[0];

    // Create persistent patient record
    const patient = db.createPatient({
      fullName: trimmedName,
      language,
      phoneNumber
    });

    // Generate unique token number
    const { sequenceNumber, tokenNumber } = db.getNextTokenSequence();

    const newToken: Token = {
      id: `tok-${Date.now()}-${sequenceNumber}`,
      tokenNumber,
      patientId: patient.id,
      patientName: patient.fullName,
      departmentId: dept.id,
      departmentName: dept.name,
      doctorId: assignedDoctor ? assignedDoctor.id : 'doc-1',
      doctorName: assignedDoctor ? assignedDoctor.name : 'Dr. Sharma',
      language,
      status: 'WAITING',
      sequenceNumber,
      registeredAt: new Date().toISOString(),
      createdAt: new Date().toISOString()
    };

    db.addToken(newToken);
    return newToken;
  }

  /**
   * Calculates real-time queue position and deterministic wait time from persistent records.
   */
  public static getQueueStatus(tokenNumber?: string): QueueStatusResponse {
    const tokens = db.getTokens();
    const doctors = db.getDoctors();
    const doc = doctors[0];

    // Filter active waiting tokens strictly in chronological/sequence FIFO order
    const waitingTokens = tokens
      .filter(t => t.status === 'WAITING')
      .sort((a, b) => a.sequenceNumber - b.sequenceNumber);

    const calledToken = tokens.find(t => t.status === 'CALLED') || null;

    let targetToken: Token | null = null;
    if (tokenNumber) {
      targetToken = db.getTokenByNumber(tokenNumber) || null;
    }
    if (!targetToken && waitingTokens.length > 0) {
      targetToken = waitingTokens[0];
    }

    let patientsAhead = 0;
    let position = 0;
    let estimatedMinutes = 0;

    if (targetToken) {
      if (targetToken.status === 'WAITING') {
        const idx = waitingTokens.findIndex(t => t.tokenNumber === targetToken?.tokenNumber);
        if (idx !== -1) {
          patientsAhead = idx;
          position = idx + 1;
        }
        estimatedMinutes = WaitTimeService.calculateWaitTime(patientsAhead, doc);
      } else if (targetToken.status === 'CALLED') {
        patientsAhead = 0;
        position = 0;
        estimatedMinutes = 0;
      }
      // Check and record reminder events if within 10 min threshold
      ReminderService.evaluateAndTriggerReminders(targetToken, estimatedMinutes);
    }

    return {
      token: targetToken,
      tokenNumber: targetToken ? targetToken.tokenNumber : null,
      status: targetToken ? targetToken.status : 'NO_ACTIVE_TOKEN',
      position,
      patientsAhead,
      ahead: patientsAhead, // Compatibility with Jayesh's frontend
      estimatedMinutes,
      doctorId: doc ? doc.id : undefined,
      doctorName: doc ? doc.name : 'Dr. Sharma',
      isDoctorAvailable: doc ? doc.isAvailable : true,
      activeQueueCount: waitingTokens.length,
      calledToken
    };
  }

  /**
   * Advances the queue for a doctor.
   * Completes any currently active consultation and calls the next FIFO waiting patient.
   */
  public static callNextPatient(doctorId?: string): { calledToken: Token | null; remainingWaiting: number } {
    const doctors = db.getDoctors();
    const targetDoc = doctorId ? db.getDoctorById(doctorId) : doctors[0];

    if (!targetDoc) {
      throw ApiError.notFound('Doctor not found.', 'DOCTOR_NOT_FOUND');
    }

    if (!targetDoc.isAvailable) {
      throw ApiError.badRequest('Doctor is currently on break and unavailable to call patients.', 'DOCTOR_UNAVAILABLE');
    }

    const tokens = db.getTokens();

    // Mark previous called token as COMPLETED
    const previousCalled = tokens.find(t => t.status === 'CALLED' && t.doctorId === targetDoc.id);
    if (previousCalled) {
      db.updateToken(previousCalled.tokenNumber, {
        status: 'COMPLETED',
        completedAt: new Date().toISOString()
      });
    }

    // Fetch the earliest waiting token (FIFO)
    const waitingTokens = tokens
      .filter(t => t.status === 'WAITING')
      .sort((a, b) => a.sequenceNumber - b.sequenceNumber);

    if (waitingTokens.length > 0) {
      const nextWaiting = waitingTokens[0];
      const updated = db.updateToken(nextWaiting.tokenNumber, {
        status: 'CALLED',
        calledAt: new Date().toISOString(),
        doctorId: targetDoc.id,
        doctorName: targetDoc.name
      });

      // Update doctor's current token
      db.updateDoctor(targetDoc.id, {
        currentTokenId: nextWaiting.id,
        currentTokenNumber: nextWaiting.tokenNumber
      });

      // Trigger called announcement event
      if (updated) {
        ReminderService.evaluateAndTriggerReminders(updated, 0);
      }

      return {
        calledToken: updated,
        remainingWaiting: waitingTokens.length - 1
      };
    }

    // No waiting tokens left
    db.updateDoctor(targetDoc.id, {
      currentTokenId: undefined,
      currentTokenNumber: undefined
    });

    return {
      calledToken: null,
      remainingWaiting: 0
    };
  }

  /**
   * Marks a consultation as complete.
   */
  public static completeConsultation(tokenNumber: string, doctorId?: string): Token {
    const token = db.getTokenByNumber(tokenNumber);
    if (!token) {
      throw ApiError.notFound(`Token ${tokenNumber} does not exist.`, 'TOKEN_NOT_FOUND');
    }

    if (token.status === 'COMPLETED') {
      throw ApiError.badRequest(`Token ${tokenNumber} is already completed.`, 'TOKEN_ALREADY_COMPLETED');
    }

    if (doctorId && token.doctorId && token.doctorId !== doctorId) {
      throw ApiError.badRequest(`Token ${tokenNumber} is not assigned to this doctor.`, 'UNAUTHORIZED_DOCTOR');
    }

    const updated = db.updateToken(token.tokenNumber, {
      status: 'COMPLETED',
      completedAt: new Date().toISOString()
    });

    // Clear doctor's current token if matched
    if (token.doctorId) {
      const doc = db.getDoctorById(token.doctorId);
      if (doc && doc.currentTokenNumber === token.tokenNumber) {
        db.updateDoctor(doc.id, {
          currentTokenId: undefined,
          currentTokenNumber: undefined
        });
      }
    }

    return updated!;
  }

  /**
   * Cancels a patient's token.
   */
  public static cancelToken(tokenNumber: string): Token {
    const token = db.getTokenByNumber(tokenNumber);
    if (!token) {
      throw ApiError.notFound(`Token ${tokenNumber} does not exist.`, 'TOKEN_NOT_FOUND');
    }

    if (token.status === 'COMPLETED' || token.status === 'CANCELLED') {
      throw ApiError.badRequest(`Cannot cancel token with status ${token.status}.`, 'INVALID_TOKEN_STATE');
    }

    const updated = db.updateToken(token.tokenNumber, {
      status: 'CANCELLED',
      cancelledAt: new Date().toISOString()
    });

    return updated!;
  }
}
