import React from 'react';
import { AlertTriangle, BellRing, Timer, Volume2, WifiOff } from 'lucide-react';
import { SupportedLanguage } from '../types';
import { t } from '../i18n';

export interface NotificationBannerProps {
  status?: string | null;
  estimatedMinutes?: number | null;
  tokenNumber?: string | null;
  language: SupportedLanguage;
  /** Speech-recognition or other user-facing error (shown in crimson). */
  errorMessage?: string | null;
  /** Polling lost contact with the server. */
  isOffline?: boolean;
  /** e.g. "OPD Cabin 1" — shown in the called message. */
  room?: string;
  onReplayAudio?: () => void;
}

/**
 * Stack of proactive banners. Order of importance: CALLED (emerald, pulsing) →
 * ≤10-minute warning (amber) → connectivity → recognition errors.
 */
export const NotificationBanner: React.FC<NotificationBannerProps> = ({
  status, estimatedMinutes, tokenNumber, language, errorMessage, isOffline, room, onReplayAudio
}) => {
  const d = t(language);
  const isCalled = status === 'CALLED';
  const isSoon = status === 'WAITING' && typeof estimatedMinutes === 'number' && estimatedMinutes <= 10;

  return (
    <div className="flex w-full flex-col gap-3">
      {isCalled && (
        <div role="alert" className="flex animate-pulse-ring flex-col gap-4 rounded-card bg-status-emerald p-5 text-white sm:flex-row sm:items-center">
          <BellRing className="h-9 w-9 shrink-0" aria-hidden />
          <div className="flex-1">
            <p className="text-2xl font-extrabold leading-tight tracking-tight">{d.calledTitle}{tokenNumber ? ` · ${tokenNumber}` : ''}</p>
            <p className="mt-1 text-lg font-semibold leading-snug text-white/95">{d.calledBody(room || '')}</p>
          </div>
          {onReplayAudio && (
            <button type="button" onClick={onReplayAudio} className="btn bg-white text-status-emerald hover:bg-cream">
              <Volume2 className="h-4 w-4" aria-hidden />{d.replayAnnouncement}
            </button>
          )}
        </div>
      )}

      {isSoon && (
        <div role="status" className="flex items-center gap-4 rounded-card border border-status-amber/50 bg-[#fff4dc] p-4">
          <Timer className="h-7 w-7 shrink-0 text-status-amber" aria-hidden />
          <div className="flex-1">
            <p className="text-lg font-bold leading-tight text-[#7a4a00]">{d.soonTitle}</p>
            <p className="text-sm font-medium text-[#7a4a00]/85">{d.soonBody(Math.max(1, estimatedMinutes as number))}</p>
          </div>
        </div>
      )}

      {isOffline && (
        <div role="status" className="flex items-center gap-3 rounded-card border border-ink/20 bg-cream-deep px-4 py-3 text-sm font-semibold">
          <WifiOff className="h-5 w-5 shrink-0" aria-hidden />{d.offline}
        </div>
      )}

      {errorMessage && (
        <div role="alert" className="flex items-start gap-3 rounded-card border border-status-crimson/40 bg-status-crimson/5 px-4 py-3 text-sm font-semibold text-[#a51f2d]">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />{errorMessage}
        </div>
      )}
    </div>
  );
};

export default NotificationBanner;
