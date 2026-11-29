export type SupportedLanguage = 'hi' | 'mr' | 'en';

export type TokenStatus = 'WAITING' | 'CALLED' | 'IN_CONSULTATION' | 'COMPLETED' | 'CANCELLED' | 'SKIPPED';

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
  isActive: boolean;
}

export interface Doctor {
  id: string;
  name: string;
  departmentId?: string;
  department?: string;
  isAvailable: boolean;
  currentTokenId?: string;
  currentTokenNumber?: string;
  currentToken?: string;
  averageConsultationMinutes?: number;
  avgConsultationMinutes?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Token {
  id: string;
  tokenNumber: string;
  patientId?: string;
  patientName: string;
  departmentId?: string;
  departmentName?: string;
  department?: string;
  doctorId?: string;
  doctorName?: string;
  language: SupportedLanguage;
  status: TokenStatus;
  sequenceNumber?: number;
  registeredAt?: string;
  calledAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  skippedAt?: string;
  createdAt?: string;
}

export type ReminderEventType = 'TEN_MINUTE_WARNING' | 'CALLED';

export interface ReminderEvent {
  id: string;
  tokenId: string;
  tokenNumber: string;
  eventType: ReminderEventType;
  thresholdMinutes: number;
  status: 'PENDING' | 'DELIVERED';
  createdAt: string;
  deliveredAt?: string;
}

export interface QueueStatusResponse {
  tokenNumber: string | null;
  status: TokenStatus | 'NO_ACTIVE_TOKEN' | string;
  position: number;
  patientsAhead: number;
  ahead: number;
  estimatedMinutes: number;
  doctorId?: string;
  doctorName: string;
  isDoctorAvailable: boolean;
  activeQueueCount: number;
  calledToken: Token | null;
  token: Token | null;
}

export interface QueueListResponse {
  success: boolean;
  tokens: Token[];
  doctors: Doctor[];
  waitingCount: number;
  calledToken: Token | null;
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
}

export interface VoiceInteractionResponse {
  intent: IntentType;
  responseText: string;
  audioPrompt: boolean;
  data?: {
    token?: Token;
    queueStatus?: QueueStatusResponse;
    doctor?: Doctor;
    [key: string]: any;
  };
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    code: string;
    details?: any;
  };
}
