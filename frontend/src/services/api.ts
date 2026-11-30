import {
  AuditEntry, Board, Department, PatientCreds, PatientStatus, PublicInfo, Report, Snapshot, Staff, StaffDoctor, StaffToken, SupportedLanguage,
  Priority, VoiceInteractionRequest, VoiceInteractionResponse
} from '../types';

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string, public retryAfterSec?: number) { super(message); }
}

const PRODUCTION_API_URL = 'https://team-epoch-zero-wisper-flow-hackathon.onrender.com/api';

function resolveApiBaseUrl(): string {
  // 1. Explicit environment variable takes highest precedence
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  if (envUrl && typeof envUrl === 'string' && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, '');
  }

  // 2. Browser context checks (Vercel or external host)
  if (typeof window !== 'undefined' && window.location) {
    const { hostname, origin } = window.location;
    // Running on Vercel deployment (production or preview)
    if (hostname.endsWith('.vercel.app') || hostname === 'team-epoch-zero-wisper-flow-hackath.vercel.app') {
      return PRODUCTION_API_URL;
    }
    // If frontend is hosted directly on the Render backend
    if (origin.includes('team-epoch-zero-wisper-flow-hackathon.onrender.com')) {
      return '/api';
    }
  }

  // 3. In production build, default to Render backend unless on local test host
  if (import.meta.env.PROD) {
    if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
      return '/api';
    }
    return PRODUCTION_API_URL;
  }

  // 4. Default for local Vite development server (proxies /api to http://localhost:5000)
  return '/api';
}

export const API_BASE = resolveApiBaseUrl();

export async function synthesizeSpeech(text: string, language: SupportedLanguage): Promise<Blob> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/voice/speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language }),
      cache: 'no-store'
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check the network.', 0, 'NETWORK');
  }
  if (!res.ok) {
    const j = await res.json().catch(() => ({} as any));
    throw new ApiError(typeof j.message === 'string' ? j.message : `Request failed (${res.status})`, res.status, j.error?.code);
  }
  return res.blob();
}

/* ───────── staff session (sessionStorage: dies with the browser tab on shared hospital PCs) ───────── */
const STAFF_KEY = 'mediflow.staff.session';
let staffToken: string | null = null;
let onStaffUnauthorized: (() => void) | null = null;
try { staffToken = window.sessionStorage.getItem(STAFF_KEY); } catch { /* storage blocked */ }

export const staffSession = {
  get: () => staffToken,
  set(token: string | null) {
    staffToken = token;
    try { token ? window.sessionStorage.setItem(STAFF_KEY, token) : window.sessionStorage.removeItem(STAFF_KEY); } catch { /* ignore */ }
  },
  onUnauthorized(fn: (() => void) | null) { onStaffUnauthorized = fn; }
};

async function request<T>(endpoint: string, opts: { method?: string; body?: unknown; headers?: Record<string, string>; staff?: boolean; raw?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(opts.headers || {}) };
  if (opts.staff && staffToken) headers.Authorization = `Bearer ${staffToken}`;
  let res: Response;
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  try {
    res = await fetch(`${API_BASE}${path}`, { method: opts.method || 'GET', headers, body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined, cache: 'no-store' });
  } catch {
    throw new ApiError('Cannot reach the server. Check the network.', 0, 'NETWORK');
  }
  if (!res.ok) {
    const j = await res.json().catch(() => ({} as any));
    const message = typeof j.message === 'string' && j.message ? j.message : `Request failed (${res.status})`;
    const err = new ApiError(message, res.status, j.error?.code, j.error?.details?.retryAfterSec);
    if (res.status === 401 && opts.staff && onStaffUnauthorized) onStaffUnauthorized();
    throw err;
  }
  return (opts.raw ? (res as unknown) : await res.json()) as T;
}

const credHeaders = (c: PatientCreds) => ({ 'X-Token-Number': c.tokenNumber, 'X-Token-Pin': c.pin });
const post = <T>(url: string, body: unknown = {}, staff = true) => request<T>(url, { method: 'POST', body, staff });

export const api = {
  /* ───── public ───── */
  publicInfo: () => request<PublicInfo & { success: boolean }>('/public/info'),
  board: () => request<Board & { success: boolean }>('/public/board'),

  /* ───── patient ───── */
  register: (p: { patientName: string; language: SupportedLanguage; phoneNumber?: string; departmentId?: string }) =>
    request<{ token: { tokenNumber: string }; pin: string; status: PatientStatus }>('/queue/register', { method: 'POST', body: p }),
  patientStatus: (c: PatientCreds) => request<PatientStatus>('/queue/me', { headers: credHeaders(c) }),
  releaseToken: (c: PatientCreds) => request<{ success: boolean }>('/queue/cancel', { method: 'POST', headers: credHeaders(c), body: {} }),
  interactVoice: (p: VoiceInteractionRequest) => request<VoiceInteractionResponse>('/voice/interact', { method: 'POST', body: p }),

  /* ───── staff auth ───── */
  login: (username: string, password: string) =>
    request<{ token: string; staff: Staff; hospitalName: string }>('/auth/login', { method: 'POST', body: { username, password } }),
  demoLogin: () =>
    request<{ token: string; staff: Staff; hospitalName: string }>('/auth/demo-login', { method: 'POST', body: {} }),
  me: () => request<{ staff: Staff; hospitalName: string }>('/auth/me', { staff: true }),
  changePassword: (currentPassword: string, newPassword: string) =>
    post<{ token: string; staff: Staff }>('/auth/change-password', { currentPassword, newPassword }),
  logout: () => post<{ success: boolean }>('/auth/logout'),

  /* ───── staff queue ───── */
  snapshot: () => request<Snapshot & { success: boolean }>('/staff/snapshot', { staff: true }),
  staffRegister: (b: { patientName: string; phoneNumber?: string; age?: number; language: SupportedLanguage; departmentId: string; doctorId?: string; priority: Priority; priorityReason?: string }) =>
    post<{ token: StaffToken; pin: string; status: PatientStatus }>('/staff/register', b),
  cancelToken: (tokenNumber: string, reason?: string) => post<{ token: StaffToken }>('/staff/tokens/cancel', { tokenNumber, reason }),
  transferToken: (tokenNumber: string, doctorId: string) => post<{ token: StaffToken }>('/staff/tokens/transfer', { tokenNumber, doctorId }),
  setPriority: (tokenNumber: string, priority: Priority, reason?: string) => post<{ token: StaffToken }>('/staff/tokens/priority', { tokenNumber, priority, reason }),
  reissuePin: (tokenNumber: string) => post<{ token: StaffToken; pin: string }>('/staff/tokens/reissue-pin', { tokenNumber }),
  requeueToken: (tokenNumber: string) => post<{ token: StaffToken }>('/staff/tokens/requeue', { tokenNumber }),
  setAvailability: (isAvailable: boolean, reason?: string, doctorId?: string) =>
    post<{ doctor: StaffDoctor }>('/staff/doctor/availability', { isAvailable, reason, doctorId }),

  /* ───── doctor cabin ───── */
  callNext: (doctorId?: string) => post<{ calledToken: StaffToken | null; remainingWaiting: number }>('/staff/doctor/call-next', { doctorId }),
  startConsultation: (tokenNumber: string, doctorId?: string) => post<{ token: StaffToken }>('/staff/doctor/start', { tokenNumber, doctorId }),
  completeConsultation: (tokenNumber: string, callNext = false, doctorId?: string, diagnosisNote?: string) =>
    post<{ token: StaffToken; calledToken: StaffToken | null }>('/staff/doctor/complete', { tokenNumber, callNext, doctorId, diagnosisNote }),
  markNoShow: (tokenNumber: string, doctorId?: string) => post<{ token: StaffToken }>('/staff/doctor/no-show', { tokenNumber, doctorId }),
  recall: (tokenNumber: string, doctorId?: string) => post<{ token: StaffToken }>('/staff/doctor/recall', { tokenNumber, doctorId }),

  /* ───── admin ───── */
  adminDoctors: () => request<{ doctors: StaffDoctor[] }>('/admin/doctors', { staff: true }),
  adminCreateDoctor: (b: { name: string; departmentId: string; roomLabel: string; averageConsultationMinutes: number }) => post<{ doctor: StaffDoctor }>('/admin/doctors', b),
  adminUpdateDoctor: (id: string, b: Record<string, unknown>) => request<{ doctor: StaffDoctor }>(`/admin/doctors/${id}`, { method: 'PATCH', body: b, staff: true }),
  adminCreateDepartment: (b: { name: string; tokenPrefix: string; description?: string }) => post<{ department: Department }>('/admin/departments', b),
  adminUpdateDepartment: (id: string, b: Record<string, unknown>) => request<{ department: Department }>(`/admin/departments/${id}`, { method: 'PATCH', body: b, staff: true }),
  adminStaff: () => request<{ staff: Staff[] }>('/admin/staff', { staff: true }),
  adminCreateStaff: (b: { username: string; displayName: string; role: string; doctorId?: string }) => post<{ staff: Staff; temporaryPassword: string }>('/admin/staff', b),
  adminResetPassword: (id: string) => post<{ temporaryPassword: string }>(`/admin/staff/${id}/reset-password`),
  adminSetStaffActive: (id: string, isActive: boolean) => request<{ staff: Staff }>(`/admin/staff/${id}`, { method: 'PATCH', body: { isActive }, staff: true }),
  adminAudit: (limit = 200) => request<{ entries: AuditEntry[] }>(`/admin/audit?limit=${limit}`, { staff: true }),
  adminReport: (date: string) => request<Report & { success: boolean }>(`/admin/report?date=${encodeURIComponent(date)}`, { staff: true }),
  async downloadReportCsv(date: string) {
    const res = await request<Response>(`/admin/report?date=${encodeURIComponent(date)}&format=csv`, { staff: true, raw: true });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `mediflow-${date}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
};

export default api;
