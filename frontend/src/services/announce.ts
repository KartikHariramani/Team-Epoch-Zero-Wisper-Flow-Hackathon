import { SupportedLanguage } from '../types';
import { playSarvamSpeech, stopSarvamSpeech } from './sarvamSpeech';
import { playChime } from './chime';

const LOCALES: SupportedLanguage[] = ['en', 'hi', 'mr'];
const spell = (tn: string) => tn.replace('-', ' ').split('').join(' ').replace(/\s+/g, ' ');
let announcement = 0;

export function announceCall(tokenNumber: string, room: string): void {
  playChime();
  stopSarvamSpeech();
  const ownAnnouncement = ++announcement;
  const t = spell(tokenNumber);
  const lines: Record<SupportedLanguage, string> = {
    en: `Token ${t}, please go to ${room}.`,
    hi: `टोकन ${t}, कृपया ${room} में जाइए।`,
    mr: `टोकन ${t}, कृपया ${room} मध्ये जा.`
  };
  window.setTimeout(() => {
    void (async () => {
      for (const language of LOCALES) {
        if (ownAnnouncement !== announcement) return;
        try { await playSarvamSpeech(lines[language], language); } catch { return; }
      }
    })();
  }, 600);
}
