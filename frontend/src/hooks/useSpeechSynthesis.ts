import { useState, useEffect, useRef, useCallback } from 'react';
import { SupportedLanguage } from '../types';
import { playSarvamSpeech, stopSarvamSpeech } from '../services/sarvamSpeech';

export interface UseSpeechSynthesisReturn {
  isSpeaking: boolean;
  isSupported: boolean;
  error: string | null;
  speak: (text: string, language: SupportedLanguage) => void;
  stop: () => void;
  replay: () => void;
}

export function useSpeechSynthesis(): UseSpeechSynthesisReturn {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastSpokenRef = useRef<{ text: string; language: SupportedLanguage } | null>(null);

  useEffect(() => () => stopSarvamSpeech(), []);

  const stop = useCallback(() => {
    stopSarvamSpeech();
    setIsSpeaking(false);
  }, []);

  const speak = useCallback((text: string, language: SupportedLanguage) => {
    if (!text) return;
    lastSpokenRef.current = { text, language };
    setError(null);
    void playSarvamSpeech(text, language, () => setIsSpeaking(true), () => setIsSpeaking(false))
      .catch(() => { setIsSpeaking(false); setError('Voice output could not play on this device.'); });
  }, []);

  const replay = useCallback(() => {
    if (lastSpokenRef.current) speak(lastSpokenRef.current.text, lastSpokenRef.current.language);
  }, [speak]);

  return { isSpeaking, isSupported: typeof Audio !== 'undefined', error, speak, stop, replay };
}
