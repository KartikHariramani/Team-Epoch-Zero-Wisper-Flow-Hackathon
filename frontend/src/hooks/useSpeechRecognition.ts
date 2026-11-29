import { useState, useEffect, useRef, useCallback } from 'react';

export type SupportedLanguage = 'hi' | 'mr' | 'en';

export type RecognitionState = 'IDLE' | 'LISTENING' | 'PROCESSING' | 'SUCCESS' | 'ERROR';

export interface UseSpeechRecognitionOptions {
  onFinalTranscript?: (transcript: string) => void;
  onError?: (errorMessage: string) => void;
}

export interface UseSpeechRecognitionReturn {
  transcript: string;
  interimTranscript: string;
  isListening: boolean;
  state: RecognitionState;
  isSupported: boolean;
  error: string | null;
  startListening: (language: SupportedLanguage) => void;
  stopListening: () => void;
  resetTranscript: () => void;
}

const LOCALE_MAP: Record<SupportedLanguage, string> = {
  hi: 'hi-IN',
  mr: 'mr-IN',
  en: 'en-IN'
};

export function useSpeechRecognition(
  options: UseSpeechRecognitionOptions = {}
): UseSpeechRecognitionReturn {
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [state, setState] = useState<RecognitionState>('IDLE');
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(false);

  const recognitionRef = useRef<any>(null);
  const activeLangRef = useRef<SupportedLanguage>('hi');
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      setIsSupported(true);
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setState('LISTENING');
        setError(null);
      };

      recognition.onresult = (event: any) => {
        let currentInterim = '';
        let currentFinal = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const item = event.results[i];
          if (item.isFinal) {
            currentFinal += item[0].transcript;
          } else {
            currentInterim += item[0].transcript;
          }
        }

        if (currentInterim) {
          setInterimTranscript(currentInterim);
        }

        if (currentFinal) {
          setTranscript(currentFinal);
          setInterimTranscript('');
          setState('SUCCESS');
          if (optionsRef.current.onFinalTranscript) {
            optionsRef.current.onFinalTranscript(currentFinal.trim());
          }
        }
      };

      recognition.onerror = (event: any) => {
        let msg = 'Speech recognition error occurred.';
        if (event.error === 'not-allowed') {
          msg = 'Microphone permission denied. Please allow microphone access.';
        } else if (event.error === 'no-speech') {
          msg = 'No speech detected. Please tap the mic and try speaking again.';
        } else if (event.error === 'network') {
          msg = 'Network connection issue with speech service.';
        } else {
          msg = `Speech error: ${event.error}`;
        }
        setError(msg);
        setState('ERROR');
        setIsListening(false);
        if (optionsRef.current.onError) {
          optionsRef.current.onError(msg);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        if (state !== 'ERROR' && state !== 'SUCCESS') {
          setState('IDLE');
        }
      };

      recognitionRef.current = recognition;
    } else {
      setIsSupported(false);
      setError('Web Speech API is not supported in this browser.');
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (_) {}
      }
    };
  }, []);

  const startListening = useCallback(
    (language: SupportedLanguage) => {
      if (!recognitionRef.current) {
        setError('Speech recognition not available.');
        return;
      }

      // Prevent duplicate start sessions
      if (isListening) {
        try {
          recognitionRef.current.stop();
        } catch (_) {}
      }

      activeLangRef.current = language;
      recognitionRef.current.lang = LOCALE_MAP[language] || 'hi-IN';

      setTranscript('');
      setInterimTranscript('');
      setError(null);
      setState('LISTENING');

      try {
        recognitionRef.current.start();
      } catch (err: any) {
        // Recognition already started or busy
        console.warn('Recognition start exception:', err);
      }
    },
    [isListening]
  );

  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListening) {
      try {
        recognitionRef.current.stop();
      } catch (_) {}
      setIsListening(false);
      setState('IDLE');
    }
  }, [isListening]);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    setError(null);
    setState('IDLE');
  }, []);

  return {
    transcript,
    interimTranscript,
    isListening,
    state,
    isSupported,
    error,
    startListening,
    stopListening,
    resetTranscript
  };
}
