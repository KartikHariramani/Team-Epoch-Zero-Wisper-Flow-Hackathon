import React from 'react';
import { Mic, Loader2 } from 'lucide-react';
import { SupportedLanguage } from '../types';
import { t } from '../i18n';

export interface VoiceOrbProps {
  isListening: boolean;
  isSpeaking: boolean;
  isProcessing?: boolean;
  onToggle: () => void;
  disabled?: boolean;
  language: SupportedLanguage;
  /** Orb diameter class pair, defaults to responsive 160→192px. */
  sizeClass?: string;
}

type OrbState = 'listening' | 'processing' | 'speaking' | 'idle';

// State colours follow WORK_DISTRIBUTION.md: sky = idle, crimson = listening, amber = processing, emerald = speaking.
const STATE_STYLE: Record<OrbState, { core: string; ring: string }> = {
  idle: { core: 'bg-gradient-to-b from-[#4aa6ea] to-status-sky', ring: 'bg-status-sky' },
  listening: { core: 'bg-gradient-to-b from-[#ee4a59] to-status-crimson', ring: 'bg-status-crimson' },
  processing: { core: 'bg-gradient-to-b from-[#f2b33a] to-status-amber', ring: 'bg-status-amber' },
  speaking: { core: 'bg-gradient-to-b from-[#26bb82] to-status-emerald', ring: 'bg-status-emerald' }
};

export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  isListening, isSpeaking, isProcessing = false, onToggle, disabled = false, language, sizeClass = 'h-40 w-40 sm:h-48 sm:w-48'
}) => {
  const d = t(language);
  const state: OrbState = isListening ? 'listening' : isProcessing ? 'processing' : isSpeaking ? 'speaking' : 'idle';
  const label = { idle: d.orbIdle, listening: d.orbListening, processing: d.orbProcessing, speaking: d.orbSpeaking }[state];
  const style = STATE_STYLE[state];

  return (
    <div className="flex flex-col items-center gap-4">
      <div className={`relative ${sizeClass}`}>
        {/* Pulsating ping rings only while listening */}
        {state === 'listening' && (
          <>
            <span className={`absolute inset-0 rounded-full ${style.ring} animate-ping-soft`} aria-hidden />
            <span className={`absolute inset-0 rounded-full ${style.ring} animate-ping-soft [animation-delay:.6s]`} aria-hidden />
          </>
        )}
        <button
          type="button"
          onClick={onToggle}
          disabled={disabled || state === 'processing'}
          aria-pressed={isListening}
          aria-label={label}
          className={`relative flex h-full w-full items-center justify-center rounded-full text-white shadow-orb ring-[6px] ring-cream-paper transition-all duration-300 hover:scale-[1.03] active:scale-95 disabled:cursor-wait ${style.core}`}
        >
          {/* glossy highlight, echoing the lens in the reference hero */}
          <span className="pointer-events-none absolute inset-[7%] rounded-full bg-gradient-to-br from-white/35 via-transparent to-transparent" aria-hidden />
          {state === 'processing' ? (
            <Loader2 className="h-14 w-14 animate-spin" aria-hidden />
          ) : state === 'speaking' ? (
            <span className="flex h-14 items-center gap-1.5" aria-hidden>
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className="h-full w-1.5 origin-center animate-wave rounded-full bg-white" style={{ animationDelay: `${i * 0.12}s` }} />
              ))}
            </span>
          ) : (
            <Mic className="h-14 w-14" strokeWidth={2} aria-hidden />
          )}
        </button>
      </div>
      <p className="min-h-[1.75rem] text-lg font-bold tracking-tight" aria-live="polite">{label}</p>
    </div>
  );
};

export default VoiceOrb;
