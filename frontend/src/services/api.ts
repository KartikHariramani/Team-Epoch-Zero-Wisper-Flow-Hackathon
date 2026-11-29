import {
  SupportedLanguage,
  Token,
  Doctor,
  QueueStatusResponse,
  QueueListResponse,
  ReminderEvent,
  VoiceInteractionRequest,
  VoiceInteractionResponse
} from '../types';

const BASE_URL = '/api';

/**
 * Robust HTTP request helper that wraps JSON parse and descriptive error handling.
 */
async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${BASE_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const response = await fetch(url, {
    ...options,
    headers
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const message =
      errorBody.error?.message ||
      errorBody.error ||
      errorBody.message ||
      `HTTP ${response.status}: Failed request to ${endpoint}`;
    throw new Error(message);
  }

  return response.json();
}

export const api = {
  // --- Voice Interaction (Kamal + Jayesh integration) ---
  interactVoice: async (payload: VoiceInteractionRequest): Promise<VoiceInteractionResponse> => {
    return request<VoiceInteractionResponse>('/voice/interact', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // --- Queue Services (Keshava + Jayesh) ---
  registerPatient: async (
    patientName: string,
    language: SupportedLanguage = 'hi',
    departmentId?: string,
    phoneNumber?: string
  ): Promise<{ token: Token; status: QueueStatusResponse }> => {
    const data = await request<{
      success: boolean;
      data: { token: Token; status: QueueStatusResponse };
      token: Token;
      status: QueueStatusResponse;
    }>('/queue/register', {
      method: 'POST',
      body: JSON.stringify({ patientName, language, departmentId, phoneNumber })
    });
    return data.data || { token: data.token, status: data.status };
  },

  getQueueStatus: async (tokenNumber?: string | null): Promise<QueueStatusResponse> => {
    const endpoint = tokenNumber ? `/queue/status/${encodeURIComponent(tokenNumber)}` : '/queue/status';
    return request<QueueStatusResponse>(endpoint);
  },

  getQueueList: async (): Promise<QueueListResponse> => {
    return request<QueueListResponse>('/queue/list');
  },

  cancelToken: async (tokenNumber: string): Promise<{ success: boolean; message: string }> => {
    return request<{ success: boolean; message: string }>('/queue/cancel', {
      method: 'POST',
      body: JSON.stringify({ tokenNumber })
    });
  },

  // --- Doctor Cabin Services ---
  callNextPatient: async (
    doctorId?: string
  ): Promise<{ success: boolean; calledToken: Token | null; remainingWaiting: number }> => {
    const data = await request<any>('/doctor/call-next', {
      method: 'POST',
      body: JSON.stringify({ doctorId })
    });
    return {
      success: data.success,
      calledToken: data.calledToken || data.data?.calledToken || null,
      remainingWaiting: data.remainingWaiting ?? data.data?.remainingWaiting ?? 0
    };
  },

  completeConsultation: async (
    tokenNumber: string,
    doctorId?: string
  ): Promise<{ success: boolean; message: string; data: Token }> => {
    return request<any>('/doctor/complete', {
      method: 'POST',
      body: JSON.stringify({ tokenNumber, doctorId })
    });
  },

  toggleDoctorAvailability: async (
    isAvailable: boolean,
    doctorId?: string
  ): Promise<{ success: boolean; doctor: Doctor }> => {
    const data = await request<any>('/doctor/toggle-availability', {
      method: 'POST',
      body: JSON.stringify({ isAvailable, doctorId })
    });
    return {
      success: data.success,
      doctor: data.doctor || data.data
    };
  },

  getDoctorsList: async (): Promise<Doctor[]> => {
    const data = await request<any>('/doctor/list');
    return data.doctors || data.data || [];
  },

  // --- Reminders & Notifications ---
  getPendingReminders: async (tokenNumber?: string | null): Promise<ReminderEvent[]> => {
    const endpoint = tokenNumber
      ? `/reminders/pending/${encodeURIComponent(tokenNumber)}`
      : '/reminders/pending';
    const data = await request<any>(endpoint);
    return data.reminders || data.data || [];
  },

  // --- System Health ---
  checkHealth: async () => {
    return request<any>('/health');
  }
};

export default api;
