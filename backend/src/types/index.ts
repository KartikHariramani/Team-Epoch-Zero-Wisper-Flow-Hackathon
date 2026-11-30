export type SupportedLanguage = 'hi' | 'mr' | 'en';

export type TokenStatus =
  | 'WAITING'
  | 'CALLED'
  | 'IN_CONSULTATION'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'SKIPPED';

export type Priority = 'NORMAL' | 'PRIORITY' | 'EMERGENCY';
export type TokenSource = 'SELF' | 'VOICE' | 'RECEPTION';
export type StaffRole = 'ADMIN' | 'RECEPTION' | 'DOCTOR';

export interface Patient {
  id: string;
  fullName: string;
  phoneNumber?: string;
  age?: number;
  language: SupportedLanguage;
  createdAt: string;
}

export interface Department {
  id: string;
  name: string;
  description: string;
  tokenPrefix: string; // unique 1-3 letter prefix, e.g. "G" -> G-001
  isActive: boolean;
}

export interface Doctor {
  id: string;
  name: string;
  departmentId: string;
  roomLabel: string;
  isActive: boolean; // employed / rostered at all
  isAvailable: boolean; // on duty right now (false = on break)
  breakReason?: string;
  currentTokenId?: string;
  currentTokenNumber?: string;
  averageConsultationMinutes: number; // configured baseline
  createdAt: string;
  updatedAt: string;
}

export interface Token {
  id: string;
  tokenNumber: string; // unique per department per day, e.g. G-007
  queueDate: string; // YYYY-MM-DD in hospital time zone
  patientId: string;
  patientName: string;
  departmentId: string;
  departmentName: string;
  doctorId: string;
  doctorName: string;
  language: SupportedLanguage;
  status: TokenStatus;
  priority: Priority;
  priorityReason?: string;
  source: TokenSource;
  sequenceNumber: number;
  pinHash: string;
  registeredAt: string;
  queuedAt: string; // ordering time (re-set when a no-show is recalled)
  calledAt?: string;
  lastCalledAt?: string;
  callCount: number;
  startedAt?: string;
  completedAt?: string;
  diagnosisNote?: string;
  cancelledAt?: string;
  skippedAt?: string;
  cancelReason?: string;
  registeredBy?: string; // staff username for reception registrations
  createdAt: string;
}

export type ReminderEventType = 'TEN_MINUTE_WARNING' | 'CALLED';

export interface ReminderEvent {
  id: string;
  dedupeKey: string;
  tokenId: string;
  tokenNumber: string;
  eventType: ReminderEventType;
  thresholdMinutes: number;
  status: 'PENDING' | 'DELIVERED' | 'FAILED';
  channel?: string;
  attempts: number;
  createdAt: string;
  deliveredAt?: string;
  lastError?: string;
}

export interface Staff {
  id: string;
  username: string;
  displayName: string;
  role: StaffRole;
  doctorId?: string; // required for DOCTOR accounts
  passwordHash: string;
  mustChangePassword: boolean;
  tokenVersion: number; // bump to revoke every live session
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export interface AuditEntry {
  at: string;
  actor: string;
  role: string;
  action: string;
  target?: string;
  details?: Record<string, unknown>;
  ip?: string;
}

/** What a patient (who proved ownership with token + PIN) may see. */
export interface QueueStatusResponse {
  tokenNumber: string | null;
  status: TokenStatus | 'NO_ACTIVE_TOKEN';
  position: number;
  patientsAhead: number;
  ahead: number;
  estimatedMinutes: number;
  doctorId?: string;
  doctorName: string;
  roomLabel?: string;
  departmentName?: string;
  isDoctorAvailable: boolean;
  breakReason?: string;
  activeQueueCount: number;
  callCount: number;
  lastCalledAt?: string;
  priority?: Priority;
  nowServing?: string | null; // token the doctor is currently serving (no patient data)
  token: PublicToken | null;
  calledToken: PublicToken | null; // kept for older UI contracts
}

export interface PublicToken {
  tokenNumber: string;
  status: TokenStatus;
  doctorName: string;
  departmentName: string;
  patientName?: string; // only included for the owner / staff
}

export type IntentType =
  | 'REGISTER_PATIENT'
  | 'CHECK_WAIT_TIME'
  | 'CHECK_QUEUE_POSITION'
  | 'CHECK_TOKEN_STATUS'
  | 'CHECK_DOCTOR_STATUS'
  | 'REPEAT_INFORMATION'
  | 'HELP'
  | 'UNKNOWN';

export interface IntentResult {
  intent: IntentType;
  confidence: number;
  entities: {
    tokenNumber?: string;
    patientName?: string;
    department?: string;
  };
  originalText: string;
  normalizedText: string;
}

export interface VoiceInteractionRequest {
  text: string;
  language: SupportedLanguage;
  tokenNumber?: string;
  pin?: string;
}

export interface VoiceInteractionResponse {
  intent: IntentType;
  responseText: string;
  audioPrompt: boolean;
  data?: any;
}
