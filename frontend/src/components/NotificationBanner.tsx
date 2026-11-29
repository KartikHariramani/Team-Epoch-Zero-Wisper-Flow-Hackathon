import React from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle, Volume2, RotateCcw } from 'lucide-react';
import { SupportedLanguage } from '../types';

export interface NotificationBannerProps {
  status?: string;
  estimatedMinutes?: number;
  tokenNumber?: string | null;
  language: SupportedLanguage;
  errorMessage?: string | null;
  onReplayAudio?: () => void;
  onDismissError?: () => void;
}

export const NotificationBanner: React.FC<NotificationBannerProps> = ({
  status,
  estimatedMinutes = 999,
  tokenNumber,
  language,
  errorMessage,
  onReplayAudio,
  onDismissError
}) => {
  const isCalled = status === 'CALLED';
  const isTenMinWarning = status === 'WAITING' && estimatedMinutes <= 10 && estimatedMinutes > 0;

  if (errorMessage) {
    return (
      <div
        role="alert"
        className="w-full bg-rose-500/15 border border-rose-500/40 text-rose-200 p-3.5 rounded-2xl flex items-center justify-between gap-3 shadow-lg shadow-rose-950/40 animate-fadeIn"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-rose-500/20 rounded-xl shrink-0">
            <AlertCircle className="w-5 h-5 text-rose-400" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-rose-300">
              {language === 'hi' ? 'माइक्रोफ़ोन त्रुटि' : language === 'mr' ? 'मायक्रोफोन त्रुटी' : 'Audio Error'}
            </p>
            <p className="text-xs sm:text-sm text-rose-100 font-medium">{errorMessage}</p>
          </div>
        </div>
        {onDismissError && (
          <button
            onClick={onDismissError}
            className="text-xs bg-rose-900/50 hover:bg-rose-800 text-rose-200 px-2.5 py-1 rounded-lg border border-rose-700/60"
          >
            {language === 'hi' ? 'हटाएं' : language === 'mr' ? 'बंद करा' : 'Dismiss'}
          </button>
        )}
      </div>
    );
  }

  // 1. Prominent Called Announcement Banner
  if (isCalled) {
    const calledText = {
      hi: {
        title: 'आपकी बारी आ गई है!',
        desc: `टोकन ${tokenNumber || ''}: कृपया तुरंत डॉक्टर परामर्श कक्ष (OPD 1) में प्रवेश करें।`,
        replay: 'पुनः सुनें'
      },
      mr: {
        title: 'तुमची पाळी आली आहे!',
        desc: `टोकन ${tokenNumber || ''}: कृपया त्वरित डॉक्टर तपासणी कक्ष (OPD 1) मध्ये जा.`,
        replay: 'पुन्हा ऐका'
      },
      en: {
        title: 'Your Turn Has Arrived!',
        desc: `Token ${tokenNumber || ''}: Please proceed to Consultation Room 1 immediately.`,
        replay: 'Replay Call'
      }
    }[language];

    return (
      <div
        role="alert"
        className="w-full bg-emerald-500/20 border-2 border-emerald-500 text-emerald-100 p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl shadow-emerald-950/50 animate-pulse"
      >
        <div className="flex items-center gap-3.5 text-center sm:text-left">
          <div className="p-2.5 bg-emerald-500 text-slate-900 rounded-2xl shrink-0 shadow-lg">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center justify-center sm:justify-start gap-2">
              <span>{calledText.title}</span>
              <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-400 text-slate-900 font-black">
                {tokenNumber || 'ACTIVE'}
              </span>
            </h3>
            <p className="text-xs sm:text-sm text-emerald-200 font-medium mt-0.5">
              {calledText.desc}
            </p>
          </div>
        </div>

        {onReplayAudio && (
          <button
            type="button"
            onClick={onReplayAudio}
            className="shrink-0 flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-md transition-all active:scale-95"
            title={calledText.replay}
          >
            <RotateCcw className="w-4 h-4" />
            <span>{calledText.replay}</span>
          </button>
        )}
      </div>
    );
  }

  // 2. 10-Minute Countdown Warning Banner
  if (isTenMinWarning) {
    const warningText = {
      hi: {
        title: 'तैयार रहें (Get Ready)',
        desc: `आपकी बारी लगभग ${estimatedMinutes} मिनट में आने वाली है। कृपया काउंटर के पास रहें।`,
        replay: 'घोषणा सुनें'
      },
      mr: {
        title: 'तयार रहा (Get Ready)',
        desc: `तुमची पाळी अंदाजे ${estimatedMinutes} मिनिटांत येणार आहे. कृपया कक्षाजवळ उपस्थित राहा.`,
        replay: 'घोषणा ऐका'
      },
      en: {
        title: 'Get Ready (Upcoming)',
        desc: `Your turn is expected in approximately ${estimatedMinutes} minutes. Please stay near OPD 1.`,
        replay: 'Replay'
      }
    }[language];

    return (
      <div
        role="alert"
        className="w-full bg-amber-500/15 border border-amber-500/40 text-amber-200 p-4 rounded-2xl flex items-center justify-between gap-3 shadow-lg shadow-amber-950/30"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-amber-500/20 text-amber-400 rounded-xl shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-extrabold uppercase tracking-wide text-amber-300">
              {warningText.title}
            </h4>
            <p className="text-xs sm:text-sm text-amber-100 font-medium mt-0.5">
              {warningText.desc}
            </p>
          </div>
        </div>

        {onReplayAudio && (
          <button
            type="button"
            onClick={onReplayAudio}
            className="shrink-0 p-2 text-amber-300 hover:text-white hover:bg-amber-500/20 rounded-xl transition"
            title={warningText.replay}
          >
            <Volume2 className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  }

  return null;
};

export default NotificationBanner;
