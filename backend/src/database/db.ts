import fs from 'fs';
import path from 'path';
import { Doctor, Token } from '../types';

interface DatabaseState {
  doctors: Doctor[];
  tokens: Token[];
  tokenCounter: number;
}

const dbFilePath = process.env.DB_PATH || path.resolve(__dirname, '../../data/mediflow.json');

// Initial default state with synthetic OPD doctors
const defaultState: DatabaseState = {
  doctors: [
    {
      id: 'doc-1',
      name: 'Dr. Sharma (OPD Cabin 1)',
      department: 'General OPD',
      isAvailable: true,
      avgConsultationMinutes: parseInt(process.env.DEFAULT_AVG_CONSULT_MINUTES || '5', 10),
      currentToken: undefined
    }
  ],
  tokens: [
    {
      id: 'tok-1',
      tokenNumber: 'A-101',
      patientName: 'Ramesh Kumar',
      department: 'General OPD',
      language: 'hi',
      status: 'CALLED',
      doctorId: 'doc-1',
      createdAt: new Date(Date.now() - 15 * 60000).toISOString(),
      calledAt: new Date(Date.now() - 2 * 60000).toISOString()
    },
    {
      id: 'tok-2',
      tokenNumber: 'A-102',
      patientName: 'Sunita Patil',
      department: 'General OPD',
      language: 'mr',
      status: 'WAITING',
      createdAt: new Date(Date.now() - 10 * 60000).toISOString()
    }
  ],
  tokenCounter: 102
};

class JsonDatabase {
  private state: DatabaseState;

  constructor() {
    this.state = this.load();
  }

  private load(): DatabaseState {
    try {
      const dir = path.dirname(dbFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      if (fs.existsSync(dbFilePath)) {
        const data = fs.readFileSync(dbFilePath, 'utf-8');
        return JSON.parse(data);
      }
    } catch (e) {
      console.warn('Could not read existing DB file, initializing with defaults:', e);
    }
    this.save(defaultState);
    return defaultState;
  }

  public save(newState?: DatabaseState): void {
    try {
      if (newState) this.state = newState;
      const dir = path.dirname(dbFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(dbFilePath, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to write database file:', e);
    }
  }

  public getDoctors(): Doctor[] {
    return this.state.doctors;
  }

  public getTokens(): Token[] {
    return this.state.tokens;
  }

  public addToken(token: Token): void {
    this.state.tokens.push(token);
    this.save();
  }

  public updateToken(tokenNumber: string, updates: Partial<Token>): Token | null {
    const token = this.state.tokens.find(t => t.tokenNumber === tokenNumber);
    if (!token) return null;
    Object.assign(token, updates);
    this.save();
    return token;
  }

  public getNextTokenNumber(): string {
    this.state.tokenCounter += 1;
    this.save();
    return `A-${this.state.tokenCounter}`;
  }

  public toggleDoctorAvailability(doctorId: string, isAvailable: boolean): Doctor | null {
    const doc = this.state.doctors.find(d => d.id === doctorId);
    if (!doc) return null;
    doc.isAvailable = isAvailable;
    this.save();
    return doc;
  }
}

export const db = new JsonDatabase();
