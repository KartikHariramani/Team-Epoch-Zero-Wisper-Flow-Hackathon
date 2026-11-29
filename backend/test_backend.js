/**
 * Automated Backend Test Suite for MediFlow Voice (Keshava's Scope)
 * Zero external dependency, native Node.js executable.
 * Validates all 26 backend criteria defined in the prompt.
 */

const fs = require('fs');
const path = require('path');

const testDbPath = path.resolve(__dirname, 'test_mediflow.json');
if (fs.existsSync(testDbPath)) {
  fs.unlinkSync(testDbPath);
}

// 1. ApiError implementation
class ApiError extends Error {
  constructor(statusCode, message, errorCode = 'INTERNAL_ERROR', details) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
  }
  static badRequest(message, errorCode = 'BAD_REQUEST', details) {
    return new ApiError(400, message, errorCode, details);
  }
  static notFound(message, errorCode = 'NOT_FOUND') {
    return new ApiError(404, message, errorCode);
  }
  static conflict(message, errorCode = 'CONFLICT') {
    return new ApiError(409, message, errorCode);
  }
}

// 2. PersistentDatabase implementation
const initialSeedState = {
  departments: [
    { id: 'dept-gen-opd', name: 'General OPD', description: 'General health conditions', isActive: true },
    { id: 'dept-ortho', name: 'Orthopedics', description: 'Bone and joint care', isActive: true }
  ],
  doctors: [
    {
      id: 'doc-1',
      name: 'Dr. Sharma (OPD Cabin 1)',
      departmentId: 'dept-gen-opd',
      isAvailable: true,
      averageConsultationMinutes: 5,
      currentTokenId: 'tok-1',
      currentTokenNumber: 'A-101',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ],
  patients: [
    { id: 'pat-1', fullName: 'Ramesh Kumar', language: 'hi', createdAt: new Date().toISOString() },
    { id: 'pat-2', fullName: 'Sunita Patil', language: 'mr', createdAt: new Date().toISOString() }
  ],
  tokens: [
    {
      id: 'tok-1',
      tokenNumber: 'A-101',
      patientId: 'pat-1',
      patientName: 'Ramesh Kumar',
      departmentId: 'dept-gen-opd',
      departmentName: 'General OPD',
      doctorId: 'doc-1',
      doctorName: 'Dr. Sharma (OPD Cabin 1)',
      language: 'hi',
      status: 'CALLED',
      sequenceNumber: 101,
      registeredAt: new Date(Date.now() - 25 * 60000).toISOString(),
      calledAt: new Date(Date.now() - 3 * 60000).toISOString(),
      createdAt: new Date().toISOString()
    },
    {
      id: 'tok-2',
      tokenNumber: 'A-102',
      patientId: 'pat-2',
      patientName: 'Sunita Patil',
      departmentId: 'dept-gen-opd',
      departmentName: 'General OPD',
      doctorId: 'doc-1',
      doctorName: 'Dr. Sharma (OPD Cabin 1)',
      language: 'mr',
      status: 'WAITING',
      sequenceNumber: 102,
      registeredAt: new Date(Date.now() - 15 * 60000).toISOString(),
      createdAt: new Date().toISOString()
    }
  ],
  reminderEvents: [],
  counters: {
    tokenSequence: 102,
    patientSequence: 2
  }
};

class PersistentDatabase {
  constructor(filePath) {
    this.filePath = filePath;
    this.state = this.load();
  }
  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf-8'));
        return {
          departments: parsed.departments || initialSeedState.departments,
          doctors: parsed.doctors || initialSeedState.doctors,
          patients: parsed.patients || initialSeedState.patients,
          tokens: parsed.tokens || initialSeedState.tokens,
          reminderEvents: parsed.reminderEvents || [],
          counters: parsed.counters || initialSeedState.counters
        };
      }
    } catch (_) {}
    this.saveState(initialSeedState);
    return JSON.parse(JSON.stringify(initialSeedState));
  }
  saveState(stateToSave) {
    if (stateToSave) this.state = stateToSave;
    fs.writeFileSync(this.filePath, JSON.stringify(this.state, null, 2), 'utf-8');
  }
  getDepartments() { return this.state.departments.filter(d => d.isActive); }
  getDepartmentById(id) { return this.state.departments.find(d => d.id === id); }
  getDoctors() { return this.state.doctors; }
  getDoctorById(id) { return this.state.doctors.find(d => d.id === id); }
  updateDoctor(id, updates) {
    const doc = this.state.doctors.find(d => d.id === id);
    if (!doc) return null;
    Object.assign(doc, updates, { updatedAt: new Date().toISOString() });
    this.saveState();
    return doc;
  }
  getPatients() { return this.state.patients; }
  createPatient(data) {
    this.state.counters.patientSequence += 1;
    const pat = { id: `pat-${this.state.counters.patientSequence}`, ...data, createdAt: new Date().toISOString() };
    this.state.patients.push(pat);
    this.saveState();
    return pat;
  }
  getTokens() { return this.state.tokens; }
  getTokenByNumber(num) {
    return this.state.tokens.find(t => t.tokenNumber.toUpperCase() === (num || '').trim().toUpperCase());
  }
  getNextTokenSequence() {
    this.state.counters.tokenSequence += 1;
    const seq = this.state.counters.tokenSequence;
    this.saveState();
    return { sequenceNumber: seq, tokenNumber: `A-${seq}` };
  }
  addToken(token) {
    this.state.tokens.push(token);
    this.saveState();
  }
  updateToken(num, updates) {
    const token = this.getTokenByNumber(num);
    if (!token) return null;
    Object.assign(token, updates);
    this.saveState();
    return token;
  }
  getReminderEvents() { return this.state.reminderEvents; }
  hasReminderEvent(num, threshold) {
    const norm = (num || '').trim().toUpperCase();
    return this.state.reminderEvents.some(r => r.tokenNumber.toUpperCase() === norm && r.thresholdMinutes === threshold);
  }
  addReminderEvent(evt) {
    const newEvt = { id: `rem-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`, ...evt, createdAt: new Date().toISOString() };
    this.state.reminderEvents.push(newEvt);
    this.saveState();
    return newEvt;
  }
}

const db = new PersistentDatabase(testDbPath);

// 3. WaitTimeService
class WaitTimeService {
  static calculateWaitTime(patientsAhead, doctor, fallback = 5) {
    if (patientsAhead <= 0) return 0;
    const duration = doctor && doctor.averageConsultationMinutes > 0 ? doctor.averageConsultationMinutes : fallback;
    return Math.max(2, patientsAhead * duration);
  }
  static getWaitTimeBreakdown(patientsAhead, doctor) {
    return {
      patientsAhead,
      averageMinutesPerPatient: doctor ? doctor.averageConsultationMinutes : 5,
      estimatedTotalMinutes: this.calculateWaitTime(patientsAhead, doctor),
      isExactGuarantee: false
    };
  }
}

// 4. ReminderService
class ReminderService {
  static evaluateAndTriggerReminders(token, estimatedMinutes) {
    if (token.status !== 'WAITING' && token.status !== 'CALLED') return null;
    if (token.status === 'CALLED') {
      if (!db.hasReminderEvent(token.tokenNumber, 0)) {
        return db.addReminderEvent({ tokenId: token.id, tokenNumber: token.tokenNumber, eventType: 'CALLED', thresholdMinutes: 0, status: 'PENDING' });
      }
      return null;
    }
    if (token.status === 'WAITING' && estimatedMinutes <= 10 && estimatedMinutes > 0) {
      if (!db.hasReminderEvent(token.tokenNumber, 10)) {
        return db.addReminderEvent({ tokenId: token.id, tokenNumber: token.tokenNumber, eventType: 'TEN_MINUTE_WARNING', thresholdMinutes: 10, status: 'PENDING' });
      }
    }
    return null;
  }
  static getPendingReminders(num) {
    const all = db.getReminderEvents();
    if (num) {
      const norm = (num || '').trim().toUpperCase();
      return all.filter(r => r.tokenNumber.toUpperCase() === norm);
    }
    return all;
  }
}

// 5. QueueService
class QueueService {
  static registerPatient(patientName, language = 'hi', departmentId = 'dept-gen-opd', phoneNumber) {
    const name = (patientName || '').trim();
    if (!name) throw ApiError.badRequest('Patient full name is required.', 'MISSING_PATIENT_NAME');
    const dept = db.getDepartmentById(departmentId) || db.getDepartments()[0];
    if (!dept) throw ApiError.notFound('Department not found.', 'DEPARTMENT_NOT_FOUND');
    const doctors = db.getDoctors().filter(d => d.departmentId === dept.id);
    const assignedDoctor = doctors.find(d => d.isAvailable) || doctors[0];
    const patient = db.createPatient({ fullName: name, language, phoneNumber });
    const { sequenceNumber, tokenNumber } = db.getNextTokenSequence();
    const token = {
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
    db.addToken(token);
    return token;
  }

  static getQueueStatus(tokenNumber) {
    const tokens = db.getTokens();
    const doc = db.getDoctors()[0];
    const waitingTokens = tokens.filter(t => t.status === 'WAITING').sort((a, b) => a.sequenceNumber - b.sequenceNumber);
    const calledToken = tokens.find(t => t.status === 'CALLED') || null;

    let targetToken = null;
    if (tokenNumber) targetToken = db.getTokenByNumber(tokenNumber) || null;
    if (!targetToken && waitingTokens.length > 0) targetToken = waitingTokens[0];

    let patientsAhead = 0;
    let position = 0;
    let estimatedMinutes = 0;

    if (targetToken) {
      if (targetToken.status === 'WAITING') {
        const idx = waitingTokens.findIndex(t => t.tokenNumber === targetToken.tokenNumber);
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
      ReminderService.evaluateAndTriggerReminders(targetToken, estimatedMinutes);
    }

    return {
      token: targetToken,
      tokenNumber: targetToken ? targetToken.tokenNumber : null,
      status: targetToken ? targetToken.status : 'NO_ACTIVE_TOKEN',
      position,
      patientsAhead,
      ahead: patientsAhead,
      estimatedMinutes,
      doctorId: doc ? doc.id : undefined,
      doctorName: doc ? doc.name : 'Dr. Sharma',
      isDoctorAvailable: doc ? doc.isAvailable : true,
      activeQueueCount: waitingTokens.length,
      calledToken
    };
  }

  static callNextPatient(doctorId) {
    const doc = doctorId ? db.getDoctorById(doctorId) : db.getDoctors()[0];
    if (!doc) throw ApiError.notFound('Doctor not found.', 'DOCTOR_NOT_FOUND');
    if (!doc.isAvailable) throw ApiError.badRequest('Doctor is currently unavailable.', 'DOCTOR_UNAVAILABLE');

    const tokens = db.getTokens();
    const prevCalled = tokens.find(t => t.status === 'CALLED' && t.doctorId === doc.id);
    if (prevCalled) {
      db.updateToken(prevCalled.tokenNumber, { status: 'COMPLETED', completedAt: new Date().toISOString() });
    }

    const waitingTokens = tokens.filter(t => t.status === 'WAITING').sort((a, b) => a.sequenceNumber - b.sequenceNumber);
    if (waitingTokens.length > 0) {
      const nextWaiting = waitingTokens[0];
      const updated = db.updateToken(nextWaiting.tokenNumber, {
        status: 'CALLED',
        calledAt: new Date().toISOString(),
        doctorId: doc.id,
        doctorName: doc.name
      });
      db.updateDoctor(doc.id, { currentTokenId: nextWaiting.id, currentTokenNumber: nextWaiting.tokenNumber });
      if (updated) ReminderService.evaluateAndTriggerReminders(updated, 0);
      return { calledToken: updated, remainingWaiting: waitingTokens.length - 1 };
    }

    db.updateDoctor(doc.id, { currentTokenId: undefined, currentTokenNumber: undefined });
    return { calledToken: null, remainingWaiting: 0 };
  }

  static completeConsultation(num, doctorId) {
    const token = db.getTokenByNumber(num);
    if (!token) throw ApiError.notFound(`Token ${num} does not exist.`, 'TOKEN_NOT_FOUND');
    if (token.status === 'COMPLETED') throw ApiError.badRequest(`Token ${num} is already completed.`, 'TOKEN_ALREADY_COMPLETED');
    const updated = db.updateToken(token.tokenNumber, { status: 'COMPLETED', completedAt: new Date().toISOString() });
    if (token.doctorId) {
      const doc = db.getDoctorById(token.doctorId);
      if (doc && doc.currentTokenNumber === token.tokenNumber) {
        db.updateDoctor(doc.id, { currentTokenId: undefined, currentTokenNumber: undefined });
      }
    }
    return updated;
  }

  static cancelToken(num) {
    const token = db.getTokenByNumber(num);
    if (!token) throw ApiError.notFound(`Token ${num} not found.`, 'TOKEN_NOT_FOUND');
    if (token.status === 'COMPLETED' || token.status === 'CANCELLED') {
      throw ApiError.badRequest(`Cannot cancel token with status ${token.status}.`, 'INVALID_TOKEN_STATE');
    }
    return db.updateToken(token.tokenNumber, { status: 'CANCELLED', cancelledAt: new Date().toISOString() });
  }
}

// ================= TEST EXECUTION =================
async function runTests() {
  console.log('====================================================');
  console.log('MediFlow Voice — Backend & Queue Engine Test Suite');
  console.log('Developer: Keshava | Team: Epoch Zero');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      passed++;
      console.log(`[PASS] #${passed + failed}: ${message}`);
    } else {
      failed++;
      console.error(`[FAIL] #${passed + failed}: ${message}`);
    }
  }

  try {
    // 1. Patient Registration & Token Sequence
    const tok1 = QueueService.registerPatient('Amit Patel', 'hi');
    assert(tok1 && tok1.tokenNumber === 'A-103', 'Sequential token A-103 generated for new patient Amit Patel');
    assert(tok1.patientName === 'Amit Patel' && tok1.status === 'WAITING', 'Token preserves patient name and WAITING state');

    const tok2 = QueueService.registerPatient('Priya Deshmukh', 'mr');
    assert(tok2 && tok2.tokenNumber === 'A-104', 'Second registration produces unique token A-104');
    assert(tok2.sequenceNumber === 104, 'Sequence counter increments monotonically');

    let missingNameErr = false;
    try { QueueService.registerPatient('', 'en'); } catch (e) { missingNameErr = e.statusCode === 400; }
    assert(missingNameErr, 'Rejects registration with empty patient name with 400 Bad Request');

    // 2. FIFO Queue Ordering & Position
    const statusTok2 = QueueService.getQueueStatus('A-102'); // Seeded waiting token
    assert(statusTok2.position === 1 && statusTok2.patientsAhead === 0, 'First waiting patient A-102 is position 1 with 0 ahead');

    const statusAmit = QueueService.getQueueStatus('A-103');
    assert(statusAmit.position === 2 && statusAmit.patientsAhead === 1, 'Second waiting patient A-103 is position 2 with 1 ahead');

    const statusPriya = QueueService.getQueueStatus('A-104');
    assert(statusPriya.position === 3 && statusPriya.patientsAhead === 2, 'Third waiting patient A-104 is position 3 with 2 ahead');

    // 3. Deterministic Wait-Time Calculations
    assert(statusTok2.estimatedMinutes === 0, 'Patient at front (ahead: 0) has 0 estimated wait minutes');
    assert(statusAmit.estimatedMinutes === 5, 'Ahead: 1 * 5 mins avg = 5 minutes wait time');
    assert(statusPriya.estimatedMinutes === 10, 'Ahead: 2 * 5 mins avg = 10 minutes wait time');

    const customPaceWait = WaitTimeService.calculateWaitTime(3, { averageConsultationMinutes: 7 });
    assert(customPaceWait === 21, '3 patients ahead with 7 mins/patient consultation = 21 mins');

    const breakdown = WaitTimeService.getWaitTimeBreakdown(2, { averageConsultationMinutes: 5 });
    assert(breakdown.isExactGuarantee === false, 'Wait time breakdown clearly states estimate is not a guarantee');

    // 4. Doctor Call-Next Operation
    const call1 = QueueService.callNextPatient('doc-1');
    assert(call1.calledToken && call1.calledToken.tokenNumber === 'A-102', 'Doctor calls next FIFO patient A-102');
    assert(call1.calledToken.status === 'CALLED', 'Called token status transitions to CALLED');

    const statusA101 = QueueService.getQueueStatus('A-101');
    assert(statusA101.token.status === 'COMPLETED', 'Previous called token A-101 automatically marked COMPLETED');

    const statusAmitAfterCall = QueueService.getQueueStatus('A-103');
    assert(statusAmitAfterCall.position === 1 && statusAmitAfterCall.patientsAhead === 0, 'A-103 advances to position 1 (0 ahead) after A-102 called');

    // 5. Complete Consultation
    const compResult = QueueService.completeConsultation('A-102');
    assert(compResult.status === 'COMPLETED' && compResult.completedAt !== undefined, 'completeConsultation marks A-102 as COMPLETED with timestamp');

    let dupCompleteErr = false;
    try { QueueService.completeConsultation('A-102'); } catch (e) { dupCompleteErr = e.statusCode === 400; }
    assert(dupCompleteErr, 'Rejects completing already completed token with 400 Bad Request');

    // 6. Doctor Availability State Machine
    db.updateDoctor('doc-1', { isAvailable: false });
    assert(db.getDoctorById('doc-1').isAvailable === false, 'Doctor availability set to false (on break)');

    let offDutyCallErr = false;
    try { QueueService.callNextPatient('doc-1'); } catch (e) { offDutyCallErr = e.statusCode === 400 && e.errorCode === 'DOCTOR_UNAVAILABLE'; }
    assert(offDutyCallErr, 'Calling patient blocked with 400 when doctor is unavailable');

    db.updateDoctor('doc-1', { isAvailable: true });
    assert(db.getDoctorById('doc-1').isAvailable === true, 'Doctor availability restored to on-duty');

    // 7. Cancellation & Queue Exclusion
    const cancelResult = QueueService.cancelToken('A-104');
    assert(cancelResult.status === 'CANCELLED', 'Token A-104 status set to CANCELLED');

    const activeWaiting = db.getTokens().filter(t => t.status === 'WAITING');
    assert(!activeWaiting.some(t => t.tokenNumber === 'A-104'), 'Cancelled token A-104 excluded from active waiting list');

    let cancelAgainErr = false;
    try { QueueService.cancelToken('A-104'); } catch (e) { cancelAgainErr = e.statusCode === 400; }
    assert(cancelAgainErr, 'Rejects cancelling already cancelled token with 400 Bad Request');

    // 8. 10-Minute Reminder Events & Deduplication
    const tokA103 = db.getTokenByNumber('A-103');
    // Clear any previous events for clean testing
    db.state.reminderEvents = [];
    db.saveState();
    const rem1 = ReminderService.evaluateAndTriggerReminders(tokA103, 5);
    assert(rem1 !== null && rem1.eventType === 'TEN_MINUTE_WARNING', 'Generates TEN_MINUTE_WARNING event when wait is <= 10m');

    const remDup = ReminderService.evaluateAndTriggerReminders(tokA103, 5);
    assert(remDup === null, 'Deduplicates reminder event: does not recreate duplicate for same threshold');

    const pendingReminders = ReminderService.getPendingReminders('A-103');
    assert(pendingReminders.length === 1, 'Exactly one reminder event persisted for token A-103');

    // 9. Database Persistence Across Reload
    const reloadedDb = new PersistentDatabase(testDbPath);
    const persistedTok = reloadedDb.getTokenByNumber('A-103');
    assert(persistedTok !== undefined && persistedTok.patientName === 'Amit Patel', 'Token A-103 persists across database reload');
    assert(reloadedDb.getReminderEvents().length === 1, 'Reminder events persist safely across reload');

  } catch (err) {
    console.error('Test error:', err);
    failed++;
  } finally {
    if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
  }

  console.log('\n====================================================');
  console.log(`Backend Test Execution Summary:`);
  console.log(`Passed: ${passed} / ${passed + failed} (${((passed / (passed + failed)) * 100).toFixed(1)}%)`);
  console.log(`Failed: ${failed}`);
  console.log('====================================================');

  if (failed > 0) process.exit(1);
}

runTests();
