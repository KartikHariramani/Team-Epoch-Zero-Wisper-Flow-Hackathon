import fs from 'fs';
import path from 'path';
import { Department, Doctor, Patient, ReminderEvent, Token } from '../types';

export interface DatabaseState {
  departments: Department[];
  doctors: Doctor[];
  patients: Patient[];
  tokens: Token[];
  reminderEvents: ReminderEvent[];
  counters: {
    tokenSequence: number;
    patientSequence: number;
  };
}

const dbFilePath = process.env.DB_PATH || path.resolve(__dirname, '../../data/mediflow.json');

const initialSeedState: DatabaseState = {
  departments: [
    {
      id: 'dept-gen-opd',
      name: 'General OPD',
      description: 'Outpatient consultation for general health conditions',
      isActive: true
    },
    {
      id: 'dept-ortho',
      name: 'Orthopedics',
      description: 'Bone, joint, and musculoskeletal care',
      isActive: true
    },
    {
      id: 'dept-pediatrics',
      name: 'Pediatrics',
      description: 'Child and adolescent healthcare',
      isActive: true
    }
  ],
  doctors: [
    {
      id: 'doc-1',
      name: 'Dr. Sharma (OPD Cabin 1)',
      departmentId: 'dept-gen-opd',
      isAvailable: true,
      averageConsultationMinutes: parseInt(process.env.DEFAULT_AVG_CONSULT_MINUTES || '5', 10),
      currentTokenId: 'tok-1',
      currentTokenNumber: 'A-101',
      createdAt: new Date(Date.now() - 60 * 60000).toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'doc-2',
      name: 'Dr. Verma (OPD Cabin 2)',
      departmentId: 'dept-gen-opd',
      isAvailable: true,
      averageConsultationMinutes: 6,
      createdAt: new Date(Date.now() - 60 * 60000).toISOString(),
      updatedAt: new Date().toISOString()
    }
  ],
  patients: [
    {
      id: 'pat-1',
      fullName: 'Ramesh Kumar',
      language: 'hi',
      createdAt: new Date(Date.now() - 30 * 60000).toISOString()
    },
    {
      id: 'pat-2',
      fullName: 'Sunita Patil',
      language: 'mr',
      createdAt: new Date(Date.now() - 20 * 60000).toISOString()
    }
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
      createdAt: new Date(Date.now() - 25 * 60000).toISOString()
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
      createdAt: new Date(Date.now() - 15 * 60000).toISOString()
    }
  ],
  reminderEvents: [],
  counters: {
    tokenSequence: 102,
    patientSequence: 2
  }
};

export class PersistentDatabase {
  private state: DatabaseState;
  private readonly filePath: string;

  constructor(customFilePath?: string) {
    this.filePath = customFilePath || dbFilePath;
    this.state = this.load();
  }

  private load(): DatabaseState {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        // Ensure all required collections exist
        return {
          departments: parsed.departments || initialSeedState.departments,
          doctors: parsed.doctors || initialSeedState.doctors,
          patients: parsed.patients || initialSeedState.patients,
          tokens: parsed.tokens || initialSeedState.tokens,
          reminderEvents: parsed.reminderEvents || [],
          counters: parsed.counters || initialSeedState.counters
        };
      }
    } catch (err) {
      console.warn(`[Database] Initializing with default seed state due to load error:`, err);
    }
    this.saveState(initialSeedState);
    return JSON.parse(JSON.stringify(initialSeedState));
  }

  public saveState(stateToSave?: DatabaseState): void {
    try {
      if (stateToSave) this.state = stateToSave;
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.filePath, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch (err) {
      console.error(`[Database] Failed to save state to ${this.filePath}:`, err);
    }
  }

  // --- Transactions / Reset ---
  public resetToSeed(): void {
    this.state = JSON.parse(JSON.stringify(initialSeedState));
    this.saveState();
  }

  public getState(): DatabaseState {
    return this.state;
  }

  // --- Departments ---
  public getDepartments(): Department[] {
    return this.state.departments.filter(d => d.isActive);
  }

  public getDepartmentById(id: string): Department | undefined {
    return this.state.departments.find(d => d.id === id);
  }

  // --- Doctors ---
  public getDoctors(): Doctor[] {
    return this.state.doctors;
  }

  public getDoctorById(id: string): Doctor | undefined {
    return this.state.doctors.find(d => d.id === id);
  }

  public updateDoctor(id: string, updates: Partial<Doctor>): Doctor | null {
    const doctor = this.state.doctors.find(d => d.id === id);
    if (!doctor) return null;
    Object.assign(doctor, updates, { updatedAt: new Date().toISOString() });
    this.saveState();
    return doctor;
  }

  // --- Patients ---
  public getPatients(): Patient[] {
    return this.state.patients;
  }

  public getPatientById(id: string): Patient | undefined {
    return this.state.patients.find(p => p.id === id);
  }

  public createPatient(patientData: Omit<Patient, 'id' | 'createdAt'>): Patient {
    this.state.counters.patientSequence += 1;
    const newPatient: Patient = {
      id: `pat-${this.state.counters.patientSequence}`,
      ...patientData,
      createdAt: new Date().toISOString()
    };
    this.state.patients.push(newPatient);
    this.saveState();
    return newPatient;
  }

  // --- Tokens ---
  public getTokens(): Token[] {
    return this.state.tokens;
  }

  public getTokenById(id: string): Token | undefined {
    return this.state.tokens.find(t => t.id === id);
  }

  public getTokenByNumber(tokenNumber: string): Token | undefined {
    const normalized = tokenNumber.trim().toUpperCase();
    return this.state.tokens.find(t => t.tokenNumber.toUpperCase() === normalized);
  }

  public getNextTokenSequence(): { sequenceNumber: number; tokenNumber: string } {
    this.state.counters.tokenSequence += 1;
    const seq = this.state.counters.tokenSequence;
    this.saveState();
    return {
      sequenceNumber: seq,
      tokenNumber: `A-${seq}`
    };
  }

  public addToken(token: Token): void {
    this.state.tokens.push(token);
    this.saveState();
  }

  public updateToken(tokenNumber: string, updates: Partial<Token>): Token | null {
    const normalized = tokenNumber.trim().toUpperCase();
    const token = this.state.tokens.find(t => t.tokenNumber.toUpperCase() === normalized);
    if (!token) return null;
    Object.assign(token, updates);
    this.saveState();
    return token;
  }

  // --- Reminder Events ---
  public getReminderEvents(): ReminderEvent[] {
    return this.state.reminderEvents;
  }

  public hasReminderEvent(tokenNumber: string, thresholdMinutes: number): boolean {
    const normalized = tokenNumber.trim().toUpperCase();
    return this.state.reminderEvents.some(
      r => r.tokenNumber.toUpperCase() === normalized && r.thresholdMinutes === thresholdMinutes
    );
  }

  public addReminderEvent(event: Omit<ReminderEvent, 'id' | 'createdAt'>): ReminderEvent {
    const newEvent: ReminderEvent = {
      id: `rem-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      ...event,
      createdAt: new Date().toISOString()
    };
    this.state.reminderEvents.push(newEvent);
    this.saveState();
    return newEvent;
  }

  // Legacy compatibility accessor
  public getNextTokenNumber(): string {
    return this.getNextTokenSequence().tokenNumber;
  }

  public toggleDoctorAvailability(doctorId: string, isAvailable: boolean): Doctor | null {
    return this.updateDoctor(doctorId, { isAvailable });
  }
}

export const db = new PersistentDatabase();
