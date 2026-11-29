import { useState, useEffect, useRef, useCallback } from 'react';

export type SupportedLanguage = 'hi' | 'mr' | 'en';

export interface UseSpeechSynthesisReturn {
  isSpeaking: boolean;
  isSupported: boolean;
  error: string | null;
  speak: (text: string, language: SupportedLanguage) => void;
  stop: () => void;
  replay: () => void;
}

const LOCALE_PREFIX: Record<SupportedLanguage, string> = {
  hi: 'hi',
  mr: 'mr',
  en: 'en'
};

export function useSpeechSynthesis(): UseSpeechSynthesisReturn {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lastSpokenRef = useRef<{ text: string; language: SupportedLanguage } | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      setIsSupported(true);

      const updateVoices = () => {
        voicesRef.current = window.speechSynthesis.getVoices();
      };

      updateVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = updateVoices;
      }
    } else {
      setIsSupported(false);
      setError('Speech synthesis not supported in this browser.');
    }

    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, []);

  const speak = useCallback(
    (text: string, language: SupportedLanguage) => {
      if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }

      // Store for replay capability
      lastSpokenRef.current = { text, language };

      // Prevent overlapping speech: Cancel any ongoing audio
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      const prefix = LOCALE_PREFIX[language] || 'hi';

      // Select voice: match exact language prefix if available
      const voices = voicesRef.current.length > 0 ? voicesRef.current : window.speechSynthesis.getVoices();
      const matchedVoice = voices.find(
        (v) => v.lang.toLowerCase().startsWith(prefix) || v.lang.toLowerCase().includes(prefix)
      );

      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      // Set locale and natural speech pacing
      utterance.lang = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-IN';
      utterance.rate = 0.95; // Slightly slower, clearer tempo for elderly patients
      utterance.pitch = 1.0;

      utterance.onstart = () => {
        setIsSpeaking(true);
        setError(null);
      };

      utterance.onend = () => {
        setIsSpeaking(false);
      };

      utterance.onerror = (e: any) => {
        // Synthesis errors should not break UI rendering of the text response
        console.warn('SpeechSynthesis error:', e);
        setIsSpeaking(false);
        setError('Voice output could not play on this device.');
      };

      window.speechSynthesis.speak(utterance);
    },
    []
  );

  const replay = useCallback(() => {
    if (lastSpokenRef.current) {
      speak(lastSpokenRef.current.text, lastSpokenRef.current.language);
    }
  }, [speak]);

  return {
    isSpeaking,
    isSupported,
    error,
    speak,
    stop,
    replay
  };
}
