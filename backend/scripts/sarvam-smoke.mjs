import { writeFile } from 'node:fs/promises';
import { SarvamAIClient } from 'sarvamai';

if (!process.env.SARVAM_API_KEY) {
  throw new Error('SARVAM_API_KEY is missing. Set it in the environment before running this script.');
}

const client = new SarvamAIClient();
const response = await client.textToSpeech.convert({
  text: 'नमस्ते, सरवम एआई।',
  language_code: 'hi-IN',
  model: 'bulbul:v4-flash',
  speaker: 'shubh_hi_customer',
  output_audio_codec: 'wav'
});

await writeFile(new URL('../sarvam-first-call.wav', import.meta.url), Buffer.from(response.audios[0], 'base64'));
process.stdout.write('Sarvam TTS call succeeded. Audio saved to backend/sarvam-first-call.wav\n');
