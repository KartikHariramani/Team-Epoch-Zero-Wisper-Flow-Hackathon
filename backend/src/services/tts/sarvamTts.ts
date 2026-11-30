import { SarvamAIClient } from 'sarvamai';
import { config } from '../../config';
import { ApiError } from '../../utils/ApiError';
import { SupportedLanguage } from '../../types';

const speakers = {
  hi: 'shubh_hi_customer',
  mr: 'ishita_mr_conversational',
  en: 'simran_en_customer'
} as const satisfies Record<SupportedLanguage, string>;
const languageCodes = { hi: 'hi-IN', mr: 'mr-IN', en: 'en-IN' } as const;

export async function synthesizeSpeech(text: string, language: SupportedLanguage): Promise<Buffer> {
  if (!config.sarvamApiKey) throw new ApiError(503, 'Speech service is not configured. Add a Sarvam API key in backend/src/constants.ts.', 'TTS_NOT_CONFIGURED');

  const client = new SarvamAIClient({ apiSubscriptionKey: config.sarvamApiKey });
  const response = await client.textToSpeech.convert({
    text,
    language_code: languageCodes[language],
    model: 'bulbul:v4-flash',
    speaker: speakers[language],
    output_audio_codec: 'wav'
  });
  return Buffer.from(response.audios[0], 'base64');
}
