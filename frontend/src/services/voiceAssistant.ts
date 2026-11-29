import { SupportedLanguage, VoiceInteractionRequest, VoiceInteractionResponse } from '../types';

/**
 * Service to communicate with the MediFlow Voice Backend API.
 * Follows the canonical contracts established in WORK_DISTRIBUTION.md.
 */
export async function sendVoiceInteraction(
  request: VoiceInteractionRequest
): Promise<VoiceInteractionResponse> {
  const response = await fetch('/api/voice/interact', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(request)
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ error: 'Voice interaction failed' }));
    throw new Error(errorBody.error || `HTTP ${response.status}: Failed to process voice query`);
  }

  return response.json();
}
