import React, { useState, useEffect, useRef } from 'react';
import {
  Activity,
  Stethoscope,
  Users,
  Send,
  UserPlus,
  Volume2,
  VolumeX,
  RotateCcw,
  Sparkles,
  MessageSquare,
  HelpCircle
} from 'lucide-react';
import { SupportedLanguage, Token } from './types';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { useQueuePolling } from './hooks/useQueuePolling';
import { api } from './services/api';
import VoiceOrb from './components/VoiceOrb';
import TokenCard from './components/TokenCard';
import LanguageSelector from './components/LanguageSelector';
import NotificationBanner from './components/NotificationBanner';
import DoctorDashboard from './components/DoctorDashboard';

/**
 * Built-in Web Audio API chime for immediate, zero-asset audio alerts.
 */
function playNotificationChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.2); // A5

    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.45);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch (_) {
    // Audio context may require interaction in certain browsers
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'patient' | 'doctor'>('patient');
  const [language, setLanguage] = useState<SupportedLanguage>('hi');
  const [currentToken, setCurrentToken] = useState<string | null>('A-102');
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [textInput, setTextInput] = useState('');
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [regPatientName, setRegPatientName] = useState('');

  // Default welcome response message by language
  const getWelcomeMsg = (lang: SupportedLanguage) => {
    switch (lang) {
      case 'hi':
        return 'नमस्ते! "डॉक्टर से मिलना है" या "मेरा नंबर कब आएगा" बोलें या नीचे प्रश्न चुनें।';
      case 'mr':
        return 'नमस्कार! "डॉक्टरांना भेटायचे आहे" किंवा "माझा नंबर कधी येईल" बोला किंवा खालील प्रश्न निवडा.';
      case 'en':
      default:
        return 'Welcome! Say "I want to see the doctor" or "When is my turn?" or tap a quick query below.';
    }
  };

  const [responseMessage, setResponseMessage] = useState(getWelcomeMsg('hi'));
  const prevStatusRef = useRef<string | null>(null);

  // Audio Hooks (Kamal's TTS)
  const { isSpeaking, speak, replay } = useSpeechSynthesis();

  // Queue Polling Hook (Jayesh)
  const {
    queueStatus,
    tokensList,
    doctorsList,
    calledToken,
    isLoading: isQueueLoading,
    refresh: refreshQueue
  } = useQueuePolling({
    tokenNumber: currentToken,
    pollingInterval: 3500,
    enabled: true
  });

  // Track token calls and trigger chime / notification
  useEffect(() => {
    if (queueStatus?.status) {
      if (prevStatusRef.current !== 'CALLED' && queueStatus.status === 'CALLED') {
        if (soundEnabled) {
          playNotificationChime();
          const announcement =
            language === 'hi'
              ? `टोकन ${queueStatus.tokenNumber || ''}, आपकी बारी आ गई है। कृपया कक्ष 1 में जाएं।`
              : language === 'mr'
              ? `टोकन ${queueStatus.tokenNumber || ''}, तुमची पाळी आली आहे. कृपया खोली 1 मध्ये जा.`
              : `Token ${queueStatus.tokenNumber || ''}, your turn has arrived. Please proceed to Room 1.`;
          speak(announcement, language);
        }
      }
      prevStatusRef.current = queueStatus.status;
    }
  }, [queueStatus?.status, queueStatus?.tokenNumber, soundEnabled, language, speak]);

  // Update initial message when language changes if untouched
  const handleLanguageChange = (newLang: SupportedLanguage) => {
    setLanguage(newLang);
    setResponseMessage(getWelcomeMsg(newLang));
  };

  // Central query dispatcher for both voice transcripts and manual text input
  const processQuery = async (queryText: string) => {
    const text = queryText.trim();
    if (!text) return;

    setIsProcessingVoice(true);
    try {
      const data = await api.interactVoice({
        text,
        language,
        tokenNumber: currentToken || undefined
      });

      setResponseMessage(data.responseText);

      if (data.audioPrompt && soundEnabled) {
        speak(data.responseText, language);
      }

      // If a new patient token was created
      if (data.data?.token?.tokenNumber) {
        setCurrentToken(data.data.token.tokenNumber);
      } else if (data.data?.queueStatus?.tokenNumber) {
        setCurrentToken(data.data.queueStatus.tokenNumber);
      }

      refreshQueue();
    } catch (err: any) {
      console.error('Interaction error:', err);
      const fallbackMsg =
        language === 'hi'
          ? 'क्षमा करें, सर्वर से संपर्क नहीं हो पाया। कृपया पुनः प्रयास करें।'
          : language === 'mr'
          ? 'माफ करा, सर्व्हरशी संपर्क होऊ शकला नाही. कृपया पुन्हा प्रयत्न करा.'
          : 'Sorry, could not connect to server. Please try again.';
      setResponseMessage(fallbackMsg);
    } finally {
      setIsProcessingVoice(false);
    }
  };

  // Speech Recognition Hook (Kamal)
  const {
    transcript,
    interimTranscript,
    isListening,
    error: speechError,
    startListening,
    stopListening
  } = useSpeechRecognition({
    onFinalTranscript: (finalText) => {
      processQuery(finalText);
    }
  });

  const toggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening(language);
    }
  };

  // Manual Patient Registration Form Handler
  const handleManualRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regPatientName.trim()) return;

    try {
      const result = await api.registerPatient(regPatientName.trim(), language);
      setCurrentToken(result.token.tokenNumber);
      setRegPatientName('');
      setShowRegisterForm(false);

      const successMsg =
        language === 'hi'
          ? `सफलतापूर्वक पंजीकरण हो गया! आपका टोकन नंबर ${result.token.tokenNumber} है।`
          : language === 'mr'
          ? `नोंदणी यशस्वी झाली! आपला टोकन नंबर ${result.token.tokenNumber} आहे.`
          : `Registration successful! Your token is ${result.token.tokenNumber}.`;

      setResponseMessage(successMsg);
      if (soundEnabled) speak(successMsg, language);
      refreshQueue();
    } catch (err: any) {
      alert(err?.message || 'Failed to register patient');
    }
  };

  // Doctor cabin actions
  const handleDoctorCallNext = async () => {
    const res = await api.callNextPatient();
    if (res.calledToken) {
      if (soundEnabled) playNotificationChime();
    }
    await refreshQueue();
  };

  const handleDoctorComplete = async (tokenNum: string) => {
    await api.completeConsultation(tokenNum);
    await refreshQueue();
  };

  const handleDoctorToggleDuty = async (isAvailable: boolean) => {
    await api.toggleDoctorAvailability(isAvailable);
    await refreshQueue();
  };

  // Quick query chips based on selected language
  const quickQueries = {
    hi: [
      'मुझे डॉक्टर से मिलना है',
      'मेरा नंबर कब आएगा?',
      'मेरे आगे कितने लोग हैं?',
      'डॉक्टर उपलब्ध हैं क्या?',
      'मदद चाहिए'
    ],
    mr: [
      'मला डॉक्टरांना भेटायचे आहे',
      'माझा नंबर कधी येईल?',
      'माझ्या पुढे किती रुग्ण आहेत?',
      'डॉक्टर उपलब्ध आहेत का?',
      'मदत हवी आहे'
    ],
    en: [
      'I want to see the doctor',
      'When is my turn?',
      'How many patients ahead of me?',
      'Is the doctor available?',
      'Help me'
    ]
  }[language];

  const currentDoctor = doctorsList.length > 0 ? doctorsList[0] : null;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-between selection:bg-sky-500 selection:text-white">
      {/* Top Application Bar */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-slate-900/90 border-b border-slate-800">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Hospital Logo & Brand */}
          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 bg-gradient-to-tr from-sky-600 to-sky-400 rounded-xl flex items-center justify-center shadow-lg shadow-sky-500/20">
                <Activity className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-black tracking-tight text-white flex items-center gap-1.5">
                  MediFlow <span className="text-sky-400">Voice</span>
                </h1>
                <p className="text-[10px] text-slate-400 font-medium">
                  Your Hospital. Your Language. Your Voice.
                </p>
              </div>
            </div>

            {/* Live Queue Pulse Indicator */}
            <div className="flex sm:hidden items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full text-[10px] text-emerald-400 font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live OPD
            </div>
          </div>

          {/* Navigation & Controls */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end flex-wrap">
            {/* View Switcher: Patient View vs. Doctor Cabin */}
            <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700/80 shadow-inner">
              <button
                type="button"
                onClick={() => setActiveTab('patient')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  activeTab === 'patient'
                    ? 'bg-sky-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {language === 'hi' ? 'मरीज़ डैशबोर्ड' : language === 'mr' ? 'रुग्ण विभाग' : 'Patient View'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('doctor')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1 ${
                  activeTab === 'doctor'
                    ? 'bg-sky-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Stethoscope className="w-3.5 h-3.5" />
                <span>
                  {language === 'hi' ? 'डॉक्टर केबिन' : language === 'mr' ? 'डॉक्टर केबिन' : 'Doctor Cabin'}
                </span>
              </button>
            </div>

            {/* Language Selector Component */}
            <LanguageSelector
              selectedLanguage={language}
              onLanguageChange={handleLanguageChange}
              compact
            />

            {/* Sound Toggle Button */}
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? 'Mute Audio Announcements' : 'Enable Audio Announcements'}
              className={`p-2 rounded-xl border transition ${
                soundEnabled
                  ? 'bg-slate-800 border-slate-700 text-sky-400 hover:text-white'
                  : 'bg-slate-800/60 border-slate-700 text-slate-500'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-4xl mx-auto w-full px-4 py-6 sm:py-8 flex-1">
        {activeTab === 'patient' ? (
          <div className="flex flex-col items-center space-y-6 sm:space-y-8 max-w-xl mx-auto">
            {/* Proactive Notification / Called Banner */}
            <NotificationBanner
              status={queueStatus?.status}
              estimatedMinutes={queueStatus?.estimatedMinutes}
              tokenNumber={queueStatus?.tokenNumber || currentToken}
              language={language}
              errorMessage={speechError}
              onReplayAudio={() => {
                if (queueStatus?.status === 'CALLED') {
                  const announcement =
                    language === 'hi'
                      ? `टोकन ${queueStatus.tokenNumber || ''}, आपकी बारी आ गई है। कृपया तुरंत डॉक्टर कक्ष 1 में प्रवेश करें।`
                      : language === 'mr'
                      ? `टोकन ${queueStatus.tokenNumber || ''}, तुमची पाळी आली आहे. कृपया त्वरित डॉक्टर खोली 1 मध्ये जा.`
                      : `Token ${queueStatus.tokenNumber || ''}, your turn has arrived. Please proceed to Consultation Room 1.`;
                  speak(announcement, language);
                } else {
                  replay();
                }
              }}
            />

            {/* Central Animated Voice Orb */}
            <VoiceOrb
              isListening={isListening}
              isSpeaking={isSpeaking}
              isProcessing={isProcessingVoice}
              onToggle={toggleMic}
              language={language}
            />

            {/* Speech Transcript Preview */}
            {(transcript || interimTranscript) && (
              <div className="w-full bg-slate-800/90 border border-slate-700 px-4 py-2.5 rounded-2xl text-slate-200 text-sm text-center shadow-md animate-fadeIn">
                <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider mr-2">
                  {language === 'hi' ? 'आपने कहा:' : language === 'mr' ? 'तुम्ही म्हणालात:' : 'You said:'}
                </span>
                <span className="font-medium italic text-sky-300">
                  "{transcript || interimTranscript}"
                </span>
              </div>
            )}

            {/* Assistant Localized Spoken Feedback Card */}
            <div className="w-full bg-slate-800/90 border border-slate-700/80 rounded-2xl p-5 shadow-xl relative">
              <div className="flex items-center justify-between pb-3 border-b border-slate-700/50 text-xs text-sky-400 font-bold tracking-wide uppercase">
                <span className="flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4 text-sky-400" />
                  {language === 'hi'
                    ? 'सहायक का उत्तर'
                    : language === 'mr'
                    ? 'मदतनीसाचे उत्तर'
                    : 'Assistant Response'}
                </span>
                <button
                  type="button"
                  onClick={replay}
                  className="flex items-center gap-1 text-slate-400 hover:text-white transition px-2 py-0.5 rounded-lg hover:bg-slate-700/60"
                  title="Replay Voice Announcement"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{language === 'hi' ? 'पुनः सुनें' : language === 'mr' ? 'पुन्हा ऐका' : 'Replay'}</span>
                </button>
              </div>
              <p className="text-base sm:text-lg text-slate-100 pt-3.5 leading-relaxed font-semibold">
                {responseMessage}
              </p>
            </div>

            {/* Live Queue Cards Component */}
            <TokenCard
              tokenNumber={queueStatus?.tokenNumber || currentToken}
              patientsAhead={queueStatus?.ahead ?? queueStatus?.patientsAhead ?? 0}
              estimatedMinutes={queueStatus?.estimatedMinutes ?? 0}
              status={queueStatus?.status || 'WAITING'}
              language={language}
              doctorName={queueStatus?.doctorName || 'Dr. Sharma (OPD 1)'}
              departmentName="General Medicine OPD"
              onCancelToken={() => {
                if (window.confirm('Do you want to reset active token?')) {
                  setCurrentToken(null);
                  refreshQueue();
                }
              }}
            />

            {/* Quick Queries Buttons */}
            <div className="w-full text-center space-y-2.5 pt-1">
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                <span>
                  {language === 'hi'
                    ? 'त्वरित प्रश्न चुनें (Quick Queries):'
                    : language === 'mr'
                    ? 'द्रुत प्रश्न निवडा:'
                    : 'Quick Tap Queries:'}
                </span>
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {quickQueries.map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => processQuery(prompt)}
                    className="bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700/80 text-xs px-3.5 py-2 rounded-xl transition shadow-sm active:scale-95"
                  >
                    "{prompt}"
                  </button>
                ))}
              </div>
            </div>

            {/* Text Input Fallback for Loud OPD Rooms / Denied Mic */}
            <div className="w-full pt-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (textInput.trim()) {
                    processQuery(textInput);
                    setTextInput('');
                  }
                }}
                className="flex items-center gap-2 bg-slate-800/80 border border-slate-700/80 p-1.5 rounded-2xl shadow-lg"
              >
                <MessageSquare className="w-4 h-4 text-slate-400 ml-2.5 shrink-0" />
                <input
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder={
                    language === 'hi'
                      ? 'शोर होने पर यहाँ टाइप करें (उदा. मुझे डॉक्टर से मिलना है)...'
                      : language === 'mr'
                      ? 'आवाजात टाईप करा (उदा. मला डॉक्टरांना भेटायचे आहे)...'
                      : 'Type query if noisy (e.g. When is my turn?)...'
                  }
                  className="bg-transparent flex-1 text-xs sm:text-sm text-white placeholder-slate-400 outline-none px-2 py-1"
                />
                <button
                  type="submit"
                  disabled={!textInput.trim() || isProcessingVoice}
                  className="bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white p-2 sm:px-3 sm:py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </div>

            {/* Direct Patient Registration Fallback Accordion */}
            <div className="w-full text-center pt-1">
              <button
                type="button"
                onClick={() => setShowRegisterForm(!showRegisterForm)}
                className="text-xs text-sky-400 hover:text-sky-300 font-semibold inline-flex items-center gap-1.5 underline decoration-sky-500/40 underline-offset-4"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>
                  {showRegisterForm
                    ? language === 'hi'
                      ? 'पंजीकरण फ़ॉर्म छुपाएं'
                      : language === 'mr'
                      ? 'नोंदणी फॉर्म लपवा'
                      : 'Hide Registration Form'
                    : language === 'hi'
                    ? 'नया पर्ची / टोकन सीधे नाम से बनाएं'
                    : language === 'mr'
                    ? 'थेट नावाने नवीन टोकन काढा'
                    : 'Register New Patient by Name Directly'}
                </span>
              </button>

              {showRegisterForm && (
                <form
                  onSubmit={handleManualRegister}
                  className="mt-3 bg-slate-800/90 border border-slate-700 p-4 rounded-2xl shadow-xl flex flex-col sm:flex-row gap-2.5 text-left animate-fadeIn"
                >
                  <input
                    type="text"
                    required
                    value={regPatientName}
                    onChange={(e) => setRegPatientName(e.target.value)}
                    placeholder={
                      language === 'hi'
                        ? 'मरीज़ का पूरा नाम लिखें...'
                        : language === 'mr'
                        ? 'रुग्णाचे पूर्ण नाव...'
                        : 'Enter patient full name...'
                    }
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-xl shadow-md transition flex items-center justify-center gap-1.5"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>
                      {language === 'hi'
                        ? 'टोकन प्राप्त करें'
                        : language === 'mr'
                        ? 'टोकन मिळवा'
                        : 'Get Token'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </div>
        ) : (
          /* Doctor / Receptionist Cabin View */
          <DoctorDashboard
            doctor={currentDoctor}
            tokens={tokensList}
            calledToken={calledToken}
            language={language}
            isLoading={isQueueLoading}
            onCallNext={handleDoctorCallNext}
            onCompleteConsultation={handleDoctorComplete}
            onToggleDuty={handleDoctorToggleDuty}
            onRefresh={refreshQueue}
          />
        )}
      </main>

      {/* Accessible Footer with Verification Metadata */}
      <footer className="w-full bg-slate-900/90 border-t border-slate-800 py-4 px-4 text-center text-xs text-slate-400">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>
            MediFlow Voice • Built by{' '}
            <span className="text-slate-200 font-bold">Team Epoch Zero</span> (Kamal, Keshava, Jayesh)
          </p>
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span>Docker: 100% Zero-Config</span>
            <span>•</span>
            <span>PWA Ready</span>
            <span>•</span>
            <span className="text-sky-400 font-mono">Port :5000</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
