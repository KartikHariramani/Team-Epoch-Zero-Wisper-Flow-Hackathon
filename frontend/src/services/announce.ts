import { SupportedLanguage } from '../types';
import { playSarvamSpeech, stopSarvamSpeech } from './sarvamSpeech';
import { playChime } from './chime';

const LOCALES: SupportedLanguage[] = ['en', 'hi', 'mr'];
const spell = (tn: string) => tn.replace('-', ' ').split('').join(' ').replace(/\s+/g, ' ');
let announcement = 0;

function claimCallout(tokenNumber: string, callCount?: number): boolean {
  if (callCount === undefined) return true;
  try {
    const prefix = 'mediflow.voice-callout:';
    const day = new Date().toISOString().slice(0, 10);
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const key = localStorage.key(i);
      if (key?.startsWith(prefix) && !key.startsWith(`${prefix}${day}:`)) localStorage.removeItem(key);
    }
    const key = `${prefix}${day}:${tokenNumber}`;
    if (localStorage.getItem(key) === String(callCount)) return false;
    localStorage.setItem(key, String(callCount));
  } catch { /* If storage is unavailable, keep the announcement audible. */ }
  return true;
}

export function announceCall(tokenNumber: string, room: string, callCount?: number): void {
  if (!claimCallout(tokenNumber, callCount)) return;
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
