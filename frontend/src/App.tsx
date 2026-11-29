import React, { useState, useEffect } from 'react';
import {
  Mic,
  Volume2,
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Stethoscope,
  Activity,
  Languages,
  RotateCcw,
  AlertCircle
} from 'lucide-react';
import { SupportedLanguage } from './types';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { sendVoiceInteraction } from './services/voiceAssistant';

interface QueueStatus {
  tokenNumber: string | null;
  status: string;
  position: number;
  ahead: number;
  estimatedMinutes: number;
  isDoctorAvailable: boolean;
  doctorName: string;
  calledToken: any;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'patient' | 'doctor'>('patient');
  const [language, setLanguage] = useState<SupportedLanguage>('hi');
  const [responseMessage, setResponseMessage] = useState(
    'नमस्ते! "डॉक्टर से मिलना है" या "मेरा नंबर कब आएगा" बोलें।'
  );
  const [currentToken, setCurrentToken] = useState<string | null>('A-102');
  const [queueStatus, setQueueStatus] = useState<QueueStatus>({
    tokenNumber: 'A-102',
    status: 'WAITING',
    position: 2,
    ahead: 1,
    estimatedMinutes: 5,
    isDoctorAvailable: true,
    doctorName: 'Dr. Sharma (OPD 1)',
    calledToken: null
  });
  const [tokensList, setTokensList] = useState<any[]>([]);

  // Kamal's Audio Hooks
  const { isSpeaking, speak, replay } = useSpeechSynthesis();

  const handleVoiceQuery = async (queryText: string) => {
    if (!queryText.trim()) return;

    try {
      const data = await sendVoiceInteraction({
        text: queryText,
        language,
        tokenNumber: currentToken || undefined
      });

      setResponseMessage(data.responseText);
      if (data.audioPrompt) {
        speak(data.responseText, language);
      }

      if (data.data?.token?.tokenNumber) {
        setCurrentToken(data.data.token.tokenNumber);
      }
    } catch (err: any) {
      console.error('Voice interaction failed:', err);
      const fallbackMsg = language === 'hi' 
        ? 'क्षमा करें, सर्वर से संपर्क नहीं हो पाया। कृपया पुनः प्रयास करें।'
        : language === 'mr'
        ? 'माफ करा, सर्व्हरशी संपर्क होऊ शकला नाही.'
        : 'Sorry, could not connect to server. Please try again.';
      setResponseMessage(fallbackMsg);
    }
  };

  const {
    transcript,
    interimTranscript,
    isListening,
    error: speechError,
    startListening,
    stopListening
  } = useSpeechRecognition({
    onFinalTranscript: (finalText) => {
      handleVoiceQuery(finalText);
    }
  });

  // Poll queue status periodically
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch(`/api/queue/status/${currentToken || ''}`);
        if (res.ok) {
          const data = await res.json();
          setQueueStatus(data);
          if (data.tokenNumber) setCurrentToken(data.tokenNumber);
        }

        const listRes = await fetch('/api/queue/list');
        if (listRes.ok) {
          const listData = await listRes.json();
          setTokensList(listData.tokens || []);
        }
      } catch (err) {
        // Safe backend fetch fallback
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 4000);
    return () => clearInterval(interval);
  }, [currentToken]);

  const toggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening(language);
    }
  };

  // Doctor Action: Call Next Patient
  const handleCallNext = async () => {
    try {
      const res = await fetch('/api/doctor/call-next', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data.calledToken) {
          alert(`Called Token: ${data.calledToken.tokenNumber}`);
        } else {
          alert('No more waiting patients in queue.');
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 min-h-screen flex flex-col justify-between">
      {/* Header */}
      <header className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-sky-600 rounded-2xl flex items-center justify-center shadow-lg shadow-sky-500/20">
            <Activity className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              MediFlow <span className="text-sky-400">Voice</span>
            </h1>
            <p className="text-xs text-slate-400 font-medium">Your Hospital. Your Language. Your Voice.</p>
          </div>
        </div>

        {/* Top Controls: Language + Tab Selector */}
        <div className="flex items-center gap-3">
          <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700">
            <button
              onClick={() => setActiveTab('patient')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'patient'
                  ? 'bg-sky-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Patient View
            </button>
            <button
              onClick={() => setActiveTab('doctor')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'doctor'
                  ? 'bg-sky-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Doctor Cabin
            </button>
          </div>

          <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-xl border border-slate-700">
            <Languages className="w-4 h-4 text-slate-400 ml-2" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="bg-transparent text-xs text-white px-2 py-1 outline-none font-medium"
            >
              <option value="hi" className="bg-slate-800">हिन्दी (Hindi)</option>
              <option value="mr" className="bg-slate-800">मराठी (Marathi)</option>
              <option value="en" className="bg-slate-800">English</option>
            </select>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 py-8">
        {activeTab === 'patient' ? (
          <div className="flex flex-col items-center max-w-xl mx-auto space-y-8">
            {/* Proactive 10-Min / Called Banner */}
            {queueStatus.status === 'CALLED' ? (
              <div className="w-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 p-4 rounded-2xl flex items-center gap-3 shadow-lg animate-pulse">
                <CheckCircle2 className="w-6 h-6 shrink-0 text-emerald-400" />
                <div className="text-sm">
                  <span className="font-bold">आपकी बारी आ गई है!</span> कृपया तुरंत डॉक्टर कक्ष में प्रवेश करें।
                </div>
              </div>
            ) : queueStatus.estimatedMinutes <= 10 && queueStatus.status === 'WAITING' ? (
              <div className="w-full bg-amber-500/10 border border-amber-500/30 text-amber-300 p-4 rounded-2xl flex items-center gap-3 shadow-lg">
                <AlertTriangle className="w-6 h-6 shrink-0 text-amber-400" />
                <div className="text-sm">
                  <span className="font-bold">तैयार रहें (Ready):</span> आपकी बारी 10 मिनट में आने वाली है।
                </div>
              </div>
            ) : null}

            {/* Error Banner if mic denied */}
            {speechError && (
              <div className="w-full bg-rose-500/10 border border-rose-500/30 text-rose-300 p-3 rounded-2xl flex items-center gap-2 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{speechError}</span>
              </div>
            )}

            {/* Central Voice Pulsating Orb */}
            <div className="relative flex flex-col items-center">
              <button
                onClick={toggleMic}
                className={`relative w-36 h-36 rounded-full flex flex-col items-center justify-center transition-all duration-300 transform active:scale-95 shadow-2xl ${
                  isListening
                    ? 'bg-rose-500 shadow-rose-500/50 scale-105'
                    : isSpeaking
                    ? 'bg-emerald-500 shadow-emerald-500/40'
                    : 'bg-sky-600 hover:bg-sky-500 shadow-sky-600/40'
                }`}
                title="Click to speak"
              >
                {isListening ? (
                  <>
                    <Mic className="w-14 h-14 text-white animate-pulse" />
                    <span className="text-[10px] uppercase font-bold tracking-wider text-rose-100 mt-1">Listening...</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-14 h-14 text-white" />
                    <span className="text-[10px] uppercase font-bold tracking-wider text-sky-100 mt-1">Tap & Speak</span>
                  </>
                )}
              </button>

              {/* Pulsating animation ring */}
              {isListening && (
                <div className="absolute inset-0 w-36 h-36 rounded-full border-4 border-rose-400 animate-ping pointer-events-none" />
              )}
            </div>

            {/* Speech Transcript Indicator */}
            {(transcript || interimTranscript) && (
              <div className="bg-slate-800/80 border border-slate-700/60 px-4 py-2.5 rounded-2xl text-slate-300 text-sm max-w-md text-center">
                <span className="text-slate-500 text-xs mr-2">You said:</span>
                "{transcript || interimTranscript}"
              </div>
            )}

            {/* Assistant Spoken Response Card */}
            <div className="w-full bg-slate-800/90 border border-slate-700/80 rounded-2xl p-5 shadow-xl relative">
              <div className="flex items-center justify-between pb-3 border-b border-slate-700/50 text-xs text-sky-400 font-semibold tracking-wide uppercase">
                <span className="flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4" /> Spoken Feedback
                </span>
                <button
                  onClick={replay}
                  className="flex items-center gap-1 text-slate-400 hover:text-white transition"
                  title="Replay Voice"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Replay
                </button>
              </div>
              <p className="text-base text-slate-100 pt-3 leading-relaxed font-medium">
                {responseMessage}
              </p>
            </div>

            {/* Live Queue Cards */}
            <div className="w-full grid grid-cols-3 gap-3">
              <div className="bg-slate-800/60 border border-slate-700/50 p-4 rounded-2xl text-center">
                <span className="text-xs text-slate-400 font-medium block mb-1">Your Token</span>
                <span className="text-2xl font-black text-sky-400 tracking-tight">
                  {currentToken || 'None'}
                </span>
              </div>
              <div className="bg-slate-800/60 border border-slate-700/50 p-4 rounded-2xl text-center">
                <span className="text-xs text-slate-400 font-medium block mb-1">Patients Ahead</span>
                <div className="flex items-center justify-center gap-1 text-2xl font-black text-slate-200">
                  <Users className="w-5 h-5 text-slate-400" />
                  {queueStatus.ahead}
                </div>
              </div>
              <div className="bg-slate-800/60 border border-slate-700/50 p-4 rounded-2xl text-center">
                <span className="text-xs text-slate-400 font-medium block mb-1">Estimated Wait</span>
                <div className="flex items-center justify-center gap-1 text-2xl font-black text-amber-400">
                  <Clock className="w-5 h-5 text-amber-400/80" />
                  ~{queueStatus.estimatedMinutes}m
                </div>
              </div>
            </div>

            {/* Helpful Quick Voice Prompts */}
            <div className="w-full text-center space-y-2 pt-2">
              <p className="text-xs text-slate-400">Or tap a quick query below:</p>
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  'Mujhe doctor se milna hai',
                  'Mera number kab aayega?',
                  'Mere aage kitne log hain?',
                  'Doctor available hain kya?'
                ].map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      handleVoiceQuery(prompt);
                    }}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/80 text-xs px-3 py-1.5 rounded-xl transition"
                  >
                    "{prompt}"
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Doctor / Receptionist View */
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="bg-slate-800/90 border border-slate-700 rounded-2xl p-6 shadow-xl flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Stethoscope className="w-5 h-5 text-sky-400" />
                  {queueStatus.doctorName}
                </h2>
                <p className="text-xs text-slate-400 mt-1">General OPD Consultation Desk</p>
              </div>

              <button
                onClick={handleCallNext}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-emerald-600/30 transition flex items-center gap-2"
              >
                <CheckCircle2 className="w-5 h-5" /> Call Next Patient
              </button>
            </div>

            {/* Live Queue Table */}
            <div className="bg-slate-800/80 border border-slate-700 rounded-2xl overflow-hidden shadow-lg">
              <div className="px-5 py-3 border-b border-slate-700 bg-slate-800/50 flex justify-between items-center">
                <h3 className="text-sm font-semibold text-white">Active OPD Queue Tokens</h3>
                <span className="text-xs text-slate-400">Total: {tokensList.length}</span>
              </div>
              <div className="divide-y divide-slate-700/50">
                {tokensList.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-400">No active patients in queue.</div>
                ) : (
                  tokensList.map((tok) => (
                    <div key={tok.id} className="p-4 flex items-center justify-between hover:bg-slate-700/30 transition">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-base font-bold text-sky-400">{tok.tokenNumber}</span>
                        <div>
                          <p className="text-sm font-medium text-white">{tok.patientName}</p>
                          <span className="text-xs text-slate-400">Lang: {tok.language.toUpperCase()}</span>
                        </div>
                      </div>
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                          tok.status === 'CALLED'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                            : tok.status === 'COMPLETED'
                            ? 'bg-slate-700 text-slate-400'
                            : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                        }`}
                      >
                        {tok.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="text-center pt-6 pb-2 text-xs text-slate-500 border-t border-slate-800">
        MediFlow Voice Prototype • Built by <span className="text-slate-300 font-semibold">Team Epoch Zero</span> (Kamal, Keshava, Jayesh)
      </footer>
    </div>
  );
}
