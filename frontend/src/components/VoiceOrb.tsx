import React from 'react';
import { Mic, MicOff, Loader2, Volume2 } from 'lucide-react';
import { SupportedLanguage } from '../types';

export interface VoiceOrbProps {
  isListening: boolean;
  isSpeaking: boolean;
  isProcessing?: boolean;
  onToggle: () => void;
  disabled?: boolean;
  language: SupportedLanguage;
}

export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  isListening,
  isSpeaking,
  isProcessing = false,
  onToggle,
  disabled = false,
  language
}) => {
  // Multilingual state labels
  const getLabel = () => {
    if (isListening) {
      if (language === 'hi') return 'सुन रहा है...';
      if (language === 'mr') return 'ऐकत आहे...';
      return 'Listening...';
    }
    if (isProcessing) {
      if (language === 'hi') return 'समझ रहा है...';
      if (language === 'mr') return 'प्रक्रिया सुरू आहे...';
      return 'Understanding...';
    }
    if (isSpeaking) {
      if (language === 'hi') return 'बोल रहा है...';
      if (language === 'mr') return 'बोलत आहे...';
      return 'Speaking...';
    }
    // Idle state
    if (language === 'hi') return 'बोलने के लिए छुएं';
    if (language === 'mr') return 'बोलण्यासाठी टॅप करा';
    return 'Tap & Speak';
  };

  // Determine state styling according to WORK_DISTRIBUTION.md
  // Idle: Sky blue with mic icon
  // Listening: Crimson red with pulsating ping animation
  // Processing: Amber spinner
  // Speaking: Emerald green with audio wave visualizer
  let orbBgClass = 'bg-sky-600 hover:bg-sky-500 shadow-sky-600/40';
  let ringBorderClass = 'border-sky-400';

  if (isListening) {
    orbBgClass = 'bg-rose-500 shadow-rose-500/50 scale-105';
    ringBorderClass = 'border-rose-400';
  } else if (isProcessing) {
    orbBgClass = 'bg-amber-500 shadow-amber-500/50 animate-pulse';
    ringBorderClass = 'border-amber-400';
  } else if (isSpeaking) {
    orbBgClass = 'bg-emerald-600 shadow-emerald-500/40';
    ringBorderClass = 'border-emerald-400';
  }

  return (
    <div className="relative flex flex-col items-center justify-center my-4 select-none">
      {/* Outer pulsating ping ring when listening */}
      {isListening && (
        <>
          <div className="absolute w-40 h-40 sm:w-44 sm:h-44 rounded-full border-4 border-rose-400 opacity-75 animate-ping pointer-events-none" />
          <div className="absolute w-48 h-48 sm:w-52 sm:h-52 rounded-full border-2 border-rose-500/30 animate-pulse pointer-events-none" />
        </>
      )}

      {/* Ripple ring when speaking */}
      {isSpeaking && (
        <div className="absolute w-44 h-44 rounded-full border-2 border-emerald-400/50 animate-ping pointer-events-none" />
      )}

      {/* Central Pulsating Voice Orb Button */}
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled}
        aria-label={getLabel()}
        title={getLabel()}
        className={`relative z-10 w-36 h-36 sm:w-40 sm:h-40 rounded-full flex flex-col items-center justify-center transition-all duration-300 transform active:scale-95 shadow-2xl focus:outline-none focus:ring-4 focus:ring-sky-400/40 ${orbBgClass} ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        {isListening ? (
          <div className="flex flex-col items-center justify-center">
            <Mic className="w-14 h-14 text-white animate-pulse" />
            <span className="text-[11px] uppercase font-extrabold tracking-wider text-rose-100 mt-1.5 px-2 py-0.5 rounded-full bg-rose-700/60">
              {getLabel()}
            </span>
          </div>
        ) : isProcessing ? (
          <div className="flex flex-col items-center justify-center">
            <Loader2 className="w-14 h-14 text-white animate-spin" />
            <span className="text-[11px] uppercase font-extrabold tracking-wider text-amber-100 mt-1.5 px-2 py-0.5 rounded-full bg-amber-700/60">
              {getLabel()}
            </span>
          </div>
        ) : isSpeaking ? (
          <div className="flex flex-col items-center justify-center">
            <Volume2 className="w-14 h-14 text-white animate-bounce" />
            {/* Audio Wave Visualizer Bars */}
            <div className="flex items-center gap-1 mt-1">
              <span className="w-1 h-3 bg-emerald-200 rounded-full animate-[pulse_0.6s_ease-in-out_infinite]" />
              <span className="w-1 h-5 bg-white rounded-full animate-[pulse_0.4s_ease-in-out_infinite]" />
              <span className="w-1 h-4 bg-emerald-200 rounded-full animate-[pulse_0.5s_ease-in-out_infinite]" />
              <span className="w-1 h-6 bg-white rounded-full animate-[pulse_0.3s_ease-in-out_infinite]" />
              <span className="w-1 h-3 bg-emerald-200 rounded-full animate-[pulse_0.5s_ease-in-out_infinite]" />
            </div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-100 mt-1">
              {getLabel()}
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center">
            <Mic className="w-14 h-14 text-white" />
            <span className="text-[11px] uppercase font-extrabold tracking-wider text-sky-100 mt-1.5 px-2 py-0.5 rounded-full bg-sky-800/60">
              {getLabel()}
            </span>
          </div>
        )}
      </button>

      {/* Accessible hint under button */}
      <p className="mt-3 text-xs sm:text-sm font-medium text-slate-300 tracking-wide text-center">
        {isListening
          ? language === 'hi'
            ? 'अपनी बात बोलें, सिस्टम सुन रहा है...'
            : language === 'mr'
            ? 'आपले प्रश्न बोला, सिस्टम ऐकत आहे...'
            : 'Speak now, system is listening...'
          : isSpeaking
          ? language === 'hi'
            ? 'सहायक उत्तर दे रहा है...'
            : language === 'mr'
            ? 'मदतनीस उत्तर देत आहे...'
            : 'Assistant is answering...'
          : language === 'hi'
          ? 'माइक दबाकर बोलें या नीचे प्रश्न चुनें'
          : language === 'mr'
          ? 'माइक दाबून बोला किंवा खालील प्रश्न निवडा'
          : 'Tap mic to speak or select a quick query below'}
      </p>
    </div>
  );
};

export default VoiceOrb;
