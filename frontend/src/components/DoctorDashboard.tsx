import React, { useState } from 'react';
import {
  Stethoscope,
  Users,
  CheckCircle2,
  PhoneCall,
  Clock,
  Power,
  RotateCw,
  Search,
  Filter,
  Check,
  AlertCircle
} from 'lucide-react';
import { Token, Doctor, SupportedLanguage } from '../types';

export interface DoctorDashboardProps {
  doctor?: Doctor | null;
  tokens: Token[];
  calledToken: Token | null;
  language: SupportedLanguage;
  isLoading?: boolean;
  onCallNext: () => Promise<void>;
  onCompleteConsultation: (tokenNumber: string) => Promise<void>;
  onToggleDuty: (isAvailable: boolean) => Promise<void>;
  onRefresh: () => Promise<void>;
}

export const DoctorDashboard: React.FC<DoctorDashboardProps> = ({
  doctor,
  tokens,
  calledToken,
  language,
  isLoading = false,
  onCallNext,
  onCompleteConsultation,
  onToggleDuty,
  onRefresh
}) => {
  const [filter, setFilter] = useState<'ALL' | 'WAITING' | 'CALLED' | 'COMPLETED'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const isAvailable = doctor ? doctor.isAvailable : true;
  const doctorName = doctor ? doctor.name : 'Dr. Sharma (OPD 1)';
  const avgMinutes = doctor?.avgConsultationMinutes || doctor?.averageConsultationMinutes || 5;

  const handleCallNextClick = async () => {
    setActionLoading('callNext');
    try {
      await onCallNext();
    } finally {
      setActionLoading(null);
    }
  };

  const handleCompleteClick = async (tokenNum: string) => {
    setActionLoading(`complete-${tokenNum}`);
    try {
      await onCompleteConsultation(tokenNum);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDutyToggle = async () => {
    setActionLoading('toggleDuty');
    try {
      await onToggleDuty(!isAvailable);
    } finally {
      setActionLoading(null);
    }
  };

  // Filtered tokens
  const filteredTokens = tokens.filter((tok) => {
    const matchesFilter =
      filter === 'ALL'
        ? true
        : filter === 'WAITING'
        ? tok.status === 'WAITING'
        : filter === 'CALLED'
        ? tok.status === 'CALLED' || tok.status === 'IN_CONSULTATION'
        : tok.status === 'COMPLETED';

    const matchesSearch =
      tok.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tok.tokenNumber.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  const waitingCount = tokens.filter((t) => t.status === 'WAITING').length;
  const completedCount = tokens.filter((t) => t.status === 'COMPLETED').length;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Doctor Header & Control Console */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-slate-700/60">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-600 to-sky-400 flex items-center justify-center text-white shadow-lg shadow-sky-500/20">
              <Stethoscope className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-white">{doctorName}</h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    isAvailable
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  }`}
                >
                  {isAvailable ? 'ON DUTY' : 'ON BREAK'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                General OPD Consultation Desk • Avg. {avgMinutes} min/patient
              </p>
            </div>
          </div>

          {/* Duty Switch Button */}
          <button
            type="button"
            onClick={handleDutyToggle}
            disabled={actionLoading === 'toggleDuty'}
            className={`flex items-center gap-2 text-xs font-bold px-3.5 py-2 rounded-xl transition shadow-sm ${
              isAvailable
                ? 'bg-slate-700/80 hover:bg-slate-700 text-slate-200 border border-slate-600'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            <Power className="w-4 h-4" />
            <span>{isAvailable ? 'Go on Break' : 'Resume Duty'}</span>
          </button>
        </div>

        {/* Current Active Consultation and Call Next Action Bar */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
          {/* Active Consultation Box */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <PhoneCall className="w-4 h-4 text-emerald-400" /> Currently In Consultation / Called
            </span>
            {calledToken ? (
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-black font-mono text-emerald-400">
                      {calledToken.tokenNumber}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/20 text-emerald-300">
                      {calledToken.status}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-white mt-1">{calledToken.patientName}</p>
                  <p className="text-xs text-slate-400">
                    Language: {calledToken.language?.toUpperCase() || 'HI'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCompleteClick(calledToken.tokenNumber)}
                  disabled={actionLoading === `complete-${calledToken.tokenNumber}`}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2.5 rounded-xl shadow-md transition flex items-center gap-1.5 active:scale-95"
                >
                  <Check className="w-4 h-4" />
                  <span>Complete</span>
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic py-2">
                No patient currently called. Click "Call Next Patient" to advance the queue.
              </p>
            )}
          </div>

          {/* Quick Stats & Call Next Action */}
          <div className="flex flex-col justify-between gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl text-center">
                <span className="text-xs text-slate-400 font-medium">Waiting In Line</span>
                <span className="text-xl font-black text-amber-400 block mt-0.5">{waitingCount}</span>
              </div>
              <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl text-center">
                <span className="text-xs text-slate-400 font-medium">Consulted Today</span>
                <span className="text-xl font-black text-emerald-400 block mt-0.5">{completedCount}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCallNextClick}
              disabled={actionLoading === 'callNext' || waitingCount === 0 || !isAvailable}
              className={`w-full py-3 px-4 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-all active:scale-98 ${
                waitingCount === 0 || !isAvailable
                  ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-700/30 ring-2 ring-emerald-500/50'
              }`}
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>
                {waitingCount === 0 ? 'No Waiting Patients' : 'Call Next Patient in Queue'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Queue Token Management Table */}
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl overflow-hidden shadow-xl">
        {/* Table Controls: Search, Filter Tabs, Refresh */}
        <div className="p-4 sm:p-5 border-b border-slate-700/60 bg-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search token or name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-900/90 border border-slate-700 text-xs text-white pl-9 pr-3 py-2 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="p-2 bg-slate-700/70 hover:bg-slate-700 text-slate-300 rounded-xl transition"
              title="Refresh Queue"
            >
              <RotateCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Filter Tabs */}
          <div className="flex bg-slate-900/80 p-1 rounded-xl border border-slate-700/80 w-full sm:w-auto justify-center">
            {(['ALL', 'WAITING', 'CALLED', 'COMPLETED'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                  filter === tab
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Tokens List Content */}
        <div className="divide-y divide-slate-700/50 max-h-96 overflow-y-auto">
          {filteredTokens.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs sm:text-sm">
              <Users className="w-8 h-8 mx-auto mb-2 text-slate-500" />
              No matching patients found in queue.
            </div>
          ) : (
            filteredTokens.map((tok) => {
              const isTokCalled = tok.status === 'CALLED' || tok.status === 'IN_CONSULTATION';
              const isTokCompleted = tok.status === 'COMPLETED';

              return (
                <div
                  key={tok.id || tok.tokenNumber}
                  className={`p-3.5 sm:p-4 flex items-center justify-between gap-3 transition-colors ${
                    isTokCalled ? 'bg-emerald-950/20' : 'hover:bg-slate-700/30'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-base font-extrabold text-sky-400 w-16">
                      {tok.tokenNumber}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">{tok.patientName}</p>
                      <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                        <span className="px-1.5 py-0.2 rounded bg-slate-700 text-[10px] font-mono font-semibold">
                          {tok.language?.toUpperCase() || 'HI'}
                        </span>
                        {tok.createdAt && (
                          <span>Reg: {new Date(tok.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                        isTokCalled
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse'
                          : isTokCompleted
                          ? 'bg-slate-700 text-slate-400'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      }`}
                    >
                      {tok.status}
                    </span>

                    {/* Quick action button */}
                    {isTokCalled && (
                      <button
                        type="button"
                        onClick={() => handleCompleteClick(tok.tokenNumber)}
                        disabled={actionLoading === `complete-${tok.tokenNumber}`}
                        className="bg-emerald-700 hover:bg-emerald-600 text-white text-xs px-2.5 py-1 rounded-lg transition"
                      >
                        Finish
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default DoctorDashboard;
