import { VoiceInteractionRequest, VoiceInteractionResponse } from '../types';
import { api } from './api';

/**
 * Service to communicate with the MediFlow Voice Backend API.
 * Delegates to the unified API client while preserving Kamal's signature.
 */
export async function sendVoiceInteraction(
  request: VoiceInteractionRequest
): Promise<VoiceInteractionResponse> {
  return api.interactVoice(request);
}
