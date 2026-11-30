export type SupportedLanguage = 'hi' | 'mr' | 'en';
export type TokenStatus = 'WAITING' | 'CALLED' | 'IN_CONSULTATION' | 'COMPLETED' | 'CANCELLED' | 'SKIPPED';
export type Priority = 'NORMAL' | 'PRIORITY' | 'EMERGENCY';
export type StaffRole = 'ADMIN' | 'RECEPTION' | 'DOCTOR';

/** What a patient sees about their own token (proved with token + PIN). */
export interface PatientStatus {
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
  nowServing?: string | null;
  token: { tokenNumber: string; status: TokenStatus; doctorName: string; departmentName: string; patientName?: string } | null;
}

export interface PatientCreds { tokenNumber: string; pin: string }

export interface DepartmentInfo { id: string; name: string; tokenPrefix: string; doctors: number; doctorsOnDuty: number }
export interface PublicInfo { hospitalName: string; registrationMode: 'open' | 'staff_only'; departments: DepartmentInfo[] }

export interface BoardDoctor {
  doctorId: string; doctorName: string; roomLabel: string; department: string; isAvailable: boolean; breakReason: string | null;
  nowServing: string | null; nowStatus: TokenStatus | null; callCount: number; lastCalledAt: string | null;
  nextUp: string[]; waitingCount: number; avgMinutes: number;
}
export interface Board { hospitalName: string; date: string; updatedAt: string; doctors: BoardDoctor[] }

export interface Staff { id: string; username: string; displayName: string; role: StaffRole; doctorId: string | null; mustChangePassword: boolean; isActive?: boolean; lastLoginAt?: string }

export interface StaffToken {
  id: string; tokenNumber: string; patientName: string; patientAge?: number; phoneNumber?: string; language: SupportedLanguage;
  departmentId: string; departmentName: string; doctorId: string; doctorName: string; status: TokenStatus; priority: Priority; priorityReason?: string;
  source: string; registeredAt: string; queuedAt: string; calledAt?: string; startedAt?: string; completedAt?: string; diagnosisNote?: string; callCount: number;
  position: number; estimatedMinutes: number; registeredBy?: string;
}
export interface StaffDoctor {
  id: string; name: string; departmentId: string; department: string; roomLabel: string; isActive: boolean; isAvailable: boolean; breakReason?: string;
  averageConsultationMinutes: number; avgMinutes: number; waitingCount: number; active: StaffToken | null; nextToken: string | null;
}
export interface Department { id: string; name: string; description: string; tokenPrefix: string; isActive: boolean }
export interface Snapshot { date: string; hospitalName: string; doctors: StaffDoctor[]; tokens: StaffToken[]; departments: Department[] }

export interface ReportDoctor { doctorId: string; doctorName: string; registered: number; completed: number; cancelled: number; noShow: number; stillOpen: number; emergency: number; avgWaitMinutes: number | null; avgConsultMinutes: number | null }
export interface Report { date: string; totals: { registered: number; completed: number; cancelled: number; noShow: number; stillOpen: number }; doctors: ReportDoctor[] }
export interface AuditEntry { at: string; actor: string; role: string; action: string; target?: string; details?: Record<string, unknown>; ip?: string }

export interface VoiceInteractionRequest { text: string; language: SupportedLanguage; tokenNumber?: string; pin?: string }
export interface VoiceInteractionResponse {
  intent: string; responseText: string; audioPrompt: boolean;
  data?: { token?: { tokenNumber: string }; pin?: string; queueStatus?: PatientStatus; needName?: boolean; needToken?: boolean; staffOnly?: boolean; credentialsRejected?: boolean };
}
