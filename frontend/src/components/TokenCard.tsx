import React from 'react';
import { Ticket, Users, Clock, AlertCircle, CheckCircle2, Stethoscope, XCircle } from 'lucide-react';
import { SupportedLanguage } from '../types';

export interface TokenCardProps {
  tokenNumber: string | null;
  patientsAhead: number;
  estimatedMinutes: number;
  status?: string;
  language: SupportedLanguage;
  doctorName?: string;
  departmentName?: string;
  onCancelToken?: () => void;
}

export const TokenCard: React.FC<TokenCardProps> = ({
  tokenNumber,
  patientsAhead,
  estimatedMinutes,
  status = 'WAITING',
  language,
  doctorName,
  departmentName,
  onCancelToken
}) => {
  const isRegistered = Boolean(tokenNumber && tokenNumber !== 'None');

  const getStatusBadge = () => {
    switch (status) {
      case 'CALLED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {language === 'hi' ? 'बुलाया गया (CALLED)' : language === 'mr' ? 'बोलावले (CALLED)' : 'CALLED NOW'}
          </span>
        );
      case 'IN_CONSULTATION':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40">
            <Stethoscope className="w-3.5 h-3.5" />
            {language === 'hi' ? 'परामर्श जारी' : language === 'mr' ? 'सल्लामसलत सुरू' : 'IN CONSULTATION'}
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-700 text-slate-300">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {language === 'hi' ? 'पूर्ण' : language === 'mr' ? 'पूर्ण' : 'COMPLETED'}
          </span>
        );
      case 'WAITING':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
            <Clock className="w-3.5 h-3.5" />
            {language === 'hi' ? 'प्रतीक्षारत (WAITING)' : language === 'mr' ? 'प्रतीक्षेत (WAITING)' : 'WAITING'}
          </span>
        );
    }
  };

  const labels = {
    hi: {
      yourToken: 'आपका टोकन नंबर',
      noToken: 'टोकन जारी नहीं',
      patientsAhead: 'आगे मरीज़',
      estimatedWait: 'अनुमानित समय',
      disclaimer: '*अनुमानित समय (औसत 5 मिनट प्रति मरीज़ के आधार पर)',
      doctor: 'परामर्श कक्ष / डॉक्टर',
      cancelBtn: 'टोकन रद्द करें'
    },
    mr: {
      yourToken: 'आपला टोकन नंबर',
      noToken: 'टोकन नाही',
      patientsAhead: 'पुढील रुग्ण',
      estimatedWait: 'अंदाजे वेळ',
      disclaimer: '*अंदाजे वेळ (सरासरी 5 मिनिटे प्रति रुग्ण आधारित)',
      doctor: 'तपासणी कक्ष / डॉक्टर',
      cancelBtn: 'टोकन रद्द करा'
    },
    en: {
      yourToken: 'Your Token',
      noToken: 'No Active Token',
      patientsAhead: 'Patients Ahead',
      estimatedWait: 'Estimated Wait',
      disclaimer: '*Estimated time (based on 5 min avg. consultation)',
      doctor: 'Consultation / Doctor',
      cancelBtn: 'Cancel Token'
    }
  }[language];

  return (
    <div className="w-full bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-xl transition-all">
      {/* Top Bar inside Card: Status & Doctor info */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-700/50">
        <div className="flex items-center gap-2">
          <Ticket className="w-4 h-4 text-sky-400" />
          <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            {labels.yourToken}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {getStatusBadge()}
          {isRegistered && onCancelToken && (
            <button
              onClick={onCancelToken}
              className="text-xs text-rose-400 hover:text-rose-300 transition flex items-center gap-1 p-1"
              title={labels.cancelBtn}
            >
              <XCircle className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Grid: Token, Patients Ahead, Estimated Time */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Token Number Card */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3.5 text-center flex flex-col justify-center items-center shadow-inner">
          <span className="text-xs text-slate-400 font-medium mb-1">{labels.yourToken}</span>
          <span
            className={`text-3xl sm:text-4xl font-black tracking-tight ${
              isRegistered ? 'text-sky-400 font-mono' : 'text-slate-500 text-xl'
            }`}
          >
            {isRegistered ? tokenNumber : labels.noToken}
          </span>
          {departmentName && (
            <span className="text-[11px] text-slate-400 mt-1 font-medium">{departmentName}</span>
          )}
        </div>

        {/* Patients Ahead Card */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3.5 text-center flex flex-col justify-center items-center shadow-inner">
          <span className="text-xs text-slate-400 font-medium mb-1">{labels.patientsAhead}</span>
          <div className="flex items-center justify-center gap-1.5 text-3xl sm:text-4xl font-black text-slate-100">
            <Users className="w-6 h-6 text-slate-400 shrink-0" />
            <span>{isRegistered ? Math.max(0, patientsAhead) : '—'}</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1 font-medium">
            {isRegistered
              ? patientsAhead === 0
                ? language === 'hi'
                  ? 'आपकी बारी अगली है'
                  : language === 'mr'
                  ? 'तुमची पाळी पुढची आहे'
                  : 'You are next!'
                : language === 'hi'
                ? 'कतार में'
                : language === 'mr'
                ? 'रांगेत'
                : 'in queue'
              : '—'}
          </span>
        </div>

        {/* Estimated Wait Time Card */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3.5 text-center flex flex-col justify-center items-center shadow-inner">
          <span className="text-xs text-slate-400 font-medium mb-1">{labels.estimatedWait}</span>
          <div className="flex items-center justify-center gap-1.5 text-3xl sm:text-4xl font-black text-amber-400">
            <Clock className="w-6 h-6 text-amber-400/80 shrink-0" />
            <span>{isRegistered ? `~${Math.max(2, estimatedMinutes)}m` : '—'}</span>
          </div>
          <span className="text-[11px] text-amber-300/80 mt-1 font-medium">
            {isRegistered
              ? language === 'hi'
                ? 'मिनट शेष'
                : language === 'mr'
                ? 'मिनिटे शिल्लक'
                : 'mins remaining'
              : '—'}
          </span>
        </div>
      </div>

      {/* Doctor Info and Disclaimer Footer */}
      <div className="mt-3 pt-2.5 border-t border-slate-700/40 flex flex-col sm:flex-row items-center justify-between gap-1 text-[11px] text-slate-400">
        <div className="flex items-center gap-1.5">
          <Stethoscope className="w-3.5 h-3.5 text-sky-400" />
          <span>
            {doctorName ? `${labels.doctor}: ${doctorName}` : 'General OPD 1 (Dr. Sharma)'}
          </span>
        </div>
        <p className="text-slate-400 italic text-center sm:text-right">{labels.disclaimer}</p>
      </div>
    </div>
  );
};

export default TokenCard;
