export type SupportedLanguage = 'hi' | 'mr' | 'en';

export type TokenStatus = 'WAITING' | 'CALLED' | 'IN_CONSULTATION' | 'COMPLETED' | 'SKIPPED';

export interface Token {
  id: string;
  tokenNumber: string;
  patientName: string;
  department: string;
  language: SupportedLanguage;
  status: TokenStatus;
  doctorId?: string;
  createdAt: string;
  calledAt?: string;
  completedAt?: string;
}

export interface Doctor {
  id: string;
  name: string;
  department: string;
  isAvailable: boolean;
  avgConsultationMinutes: number;
  currentToken?: string;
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
  data?: any;
}
