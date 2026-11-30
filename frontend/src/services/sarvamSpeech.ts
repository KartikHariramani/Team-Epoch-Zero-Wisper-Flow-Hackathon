import { SupportedLanguage } from '../types';
import { synthesizeSpeech } from './api';

let generation = 0;
let activeAudio: HTMLAudioElement | null = null;
let activeUrl: string | null = null;

export function stopSarvamSpeech(): void {
  generation += 1;
  activeAudio?.pause();
  activeAudio = null;
  if (activeUrl) URL.revokeObjectURL(activeUrl);
  activeUrl = null;
}

export async function playSarvamSpeech(
  text: string,
  language: SupportedLanguage,
  onStart?: () => void,
  onEnd?: () => void
): Promise<void> {
  stopSarvamSpeech();
  const ownGeneration = generation;
  const blob = await synthesizeSpeech(text, language);
  if (ownGeneration !== generation) return;

  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  activeAudio = audio;
  activeUrl = url;

  await new Promise<void>((resolve, reject) => {
    audio.onplay = () => onStart?.();
    audio.onended = () => { onEnd?.(); stopSarvamSpeech(); resolve(); };
    audio.onerror = () => { onEnd?.(); stopSarvamSpeech(); reject(new Error('Voice output could not play on this device.')); };
    audio.play().catch((error) => { onEnd?.(); stopSarvamSpeech(); reject(error); });
  });
}
