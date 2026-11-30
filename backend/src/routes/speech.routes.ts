import { Router } from 'express';
import { rateLimit } from '../security/http';
import { synthesizeSpeech } from '../services/tts/sarvamTts';
import { ApiError } from '../utils/ApiError';
import { SupportedLanguage } from '../types';

export const speechRouter = Router();
const languages: SupportedLanguage[] = ['hi', 'mr', 'en'];

speechRouter.post('/', rateLimit('speech', 60, 60_000), async (req, res, next) => {
  try {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const language = req.body?.language as SupportedLanguage;
    if (!text || text.length > 2500) throw ApiError.badRequest('Text must contain between 1 and 2,500 characters.', 'INVALID_SPEECH_TEXT');
    if (!languages.includes(language)) throw ApiError.badRequest('Language must be hi, mr, or en.', 'INVALID_SPEECH_LANGUAGE');

    const audio = await synthesizeSpeech(text, language);
    res.type('audio/wav').send(audio);
  } catch (error) { next(error); }
});
