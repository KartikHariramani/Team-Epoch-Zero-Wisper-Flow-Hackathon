import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, MessageSquare, Send, Sparkles, UserPlus, Volume2, RotateCcw, Search } from 'lucide-react';
import { PatientCreds, SupportedLanguage } from './types';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { usePolling } from './hooks/usePolling';
import { ApiError, api } from './services/api';
import { QUICK_QUERIES, calledAnnouncement, t } from './i18n';
import { px } from './i18nExtra';
import { playChime } from './services/chime';
import { store } from './services/store';
import VoiceOrb from './components/VoiceOrb';
import TokenCard from './components/TokenCard';
import PinCard from './components/PinCard';
import NotificationBanner from './components/NotificationBanner';
import HeroArt from './components/HeroArt';
import Shell from './components/Shell';
import { ChevronDot, ConfirmDialog, StackIcon, ToastProvider, useToast } from './components/ui';

const CREDS_KEY = 'mediflow.session';
const LANG_KEY = 'mediflow.lang';
const SOUND_KEY = 'mediflow.sound';
const isLang = (v: string | null): v is SupportedLanguage => v === 'hi' || v === 'mr' || v === 'en';

function loadCreds(): PatientCreds | null {
  try {
    const c = JSON.parse(store.get(CREDS_KEY) || 'null');
    return c && typeof c.tokenNumber === 'string' && typeof c.pin === 'string' ? c : null;
  } catch { return null; }
}

function PatientApp() {
  const toast = useToast();
  const [language, setLanguage] = useState<SupportedLanguage>(() => { const s = store.get(LANG_KEY); return isLang(s) ? s : 'hi'; });
  const [creds, setCreds] = useState<PatientCreds | null>(loadCreds);
  const [freshPin, setFreshPin] = useState(false); // true right after a token was issued on this device
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => store.get(SOUND_KEY) !== 'off');
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);
  const [response, setResponse] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');
  const [regMode, setRegMode] = useState<'new' | 'existing'>('new');
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regDept, setRegDept] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [regBusy, setRegBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmRelease, setConfirmRelease] = useState(false);
  const lastCallRef = useRef<{ token: string; count: number } | null>(null);

  const d = t(language);
  const x = px(language);

  useEffect(() => { document.documentElement.lang = language; store.set(LANG_KEY, language); }, [language]);
  useEffect(() => { store.set(SOUND_KEY, soundEnabled ? 'on' : 'off'); }, [soundEnabled]);
  useEffect(() => { store.set(CREDS_KEY, creds ? JSON.stringify(creds) : null); lastCallRef.current = null; }, [creds]);

  const { isSpeaking, speak, replay } = useSpeechSynthesis();

  const { data: statusData, error: statusErr, loading: statusLoading, refresh } = usePolling(
    () => (creds ? api.patientStatus(creds) : Promise.resolve(null)), 4000, true, [creds?.tokenNumber, creds?.pin]
  );
  const { data: info, error: infoErr } = usePolling(() => api.publicInfo(), 30000);

  // A token that is no longer valid (new day, closed, PIN reissued) is dropped once, with a clear message.
  useEffect(() => {
    if (creds && statusErr instanceof ApiError && statusErr.status === 401) { setCreds(null); setFreshPin(false); toast.push('info', x.tokenEnded); }
  }, [statusErr]); // eslint-disable-line react-hooks/exhaustive-deps

  const own = creds && statusData?.tokenNumber === creds.tokenNumber ? statusData : null;
  const room = own?.roomLabel || '';
  const isOffline = [statusErr, infoErr].some((e) => e instanceof ApiError && e.code === 'NETWORK');
  const departments = info?.departments || [];
  const staffOnly = info?.registrationMode === 'staff_only';
  useEffect(() => { if (!regDept && departments[0]) setRegDept(departments[0].id); }, [departments, regDept]);

  const say = useCallback((text: string) => { if (soundEnabled) speak(text, language); }, [soundEnabled, speak, language]);

  // Announce when the doctor calls this token – and again every time the doctor re-announces (callCount grows).
  useEffect(() => {
    if (!own || own.status !== 'CALLED' || !own.tokenNumber) { if (own) lastCallRef.current = null; return; }
    const prev = lastCallRef.current;
    if (!prev || prev.token !== own.tokenNumber || own.callCount > prev.count) {
      if (soundEnabled) { playChime(); speak(calledAnnouncement(language, own.tokenNumber, room), language); }
    }
    lastCallRef.current = { token: own.tokenNumber, count: own.callCount };
  }, [own?.status, own?.callCount, own?.tokenNumber]); // eslint-disable-line react-hooks/exhaustive-deps

  const adoptToken = (tokenNumber: string, pin: string, fresh: boolean) => { setCreds({ tokenNumber, pin }); setFreshPin(fresh); };

  const processQuery = async (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    setIsProcessingVoice(true);
    try {
      const res = await api.interactVoice({ text, language, tokenNumber: creds?.tokenNumber, pin: creds?.pin });
      setResponse(res.responseText);
      if (res.audioPrompt) say(res.responseText);
      if (res.data?.credentialsRejected) { setCreds(null); setFreshPin(false); }
      // A token is adopted only when THIS request created one for the patient.
      if (res.intent === 'REGISTER_PATIENT' && res.data?.token?.tokenNumber && res.data.pin) adoptToken(res.data.token.tokenNumber, res.data.pin, true);
      void refresh();
    } catch (err) {
      const msg = err instanceof ApiError && err.status !== 0 && err.status < 500 ? err.message : d.serverError;
      setResponse(msg); toast.push('error', msg);
    } finally { setIsProcessingVoice(false); }
  };

  const { transcript, interimTranscript, isListening, isSupported: micSupported, error: speechError, startListening, stopListening } =
    useSpeechRecognition({ onFinalTranscript: (txt: string) => { void processQuery(txt); } });
  const toggleMic = () => (isListening ? stopListening() : startListening(language));

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = regName.trim();
    if (!name) return;
    setRegBusy(true); setFormError(null);
    try {
      const r = await api.register({ patientName: name, language, phoneNumber: regPhone.trim() || undefined, departmentId: regDept || undefined });
      adoptToken(r.token.tokenNumber, r.pin, true);
      setRegName(''); setRegPhone('');
      const msg = d.registered(r.token.tokenNumber);
      setResponse(msg); say(msg); toast.push('success', msg);
      void refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : d.genericError);
    } finally { setRegBusy(false); }
  };

  const handleFindToken = async (e: React.FormEvent) => {
    e.preventDefault();
    const candidate = { tokenNumber: tokenInput.trim().toUpperCase(), pin: pinInput.trim() };
    if (!candidate.tokenNumber || !candidate.pin) return;
    setRegBusy(true); setFormError(null);
    try {
      await api.patientStatus(candidate);
      adoptToken(candidate.tokenNumber, candidate.pin, false);
      setTokenInput(''); setPinInput('');
      toast.push('success', d.welcomeBack(candidate.tokenNumber));
    } catch (err) {
      setFormError(err instanceof ApiError && err.status === 401 ? x.tokenInvalid : err instanceof Error ? err.message : d.genericError);
    } finally { setRegBusy(false); }
  };

  const handleRelease = async () => {
    setConfirmRelease(false);
    if (!creds) return;
    try { await api.releaseToken(creds); setCreds(null); setFreshPin(false); toast.push('success', d.tokenCancelled); }
    catch (err) { toast.push('error', err instanceof Error ? err.message : d.genericError); }
    void refresh();
  };

  const headlineTrack = language === 'en' ? 'tracking-tighter leading-[1.02]' : 'tracking-tight leading-[1.2]';
  const showTranscript = Boolean(transcript || interimTranscript);
  const canRelease = own?.status === 'WAITING';

  return (
    <Shell
      language={language} onLanguageChange={(l) => { setLanguage(l); setResponse(null); }}
      soundEnabled={soundEnabled} onSoundChange={setSoundEnabled}
      onHelp={() => void processQuery(QUICK_QUERIES[language][4])}
    >
      <div className="flex flex-col gap-10">
        <NotificationBanner
          status={own?.status} estimatedMinutes={own?.estimatedMinutes} tokenNumber={own?.tokenNumber}
          language={language} errorMessage={speechError} isOffline={isOffline} room={room}
          onReplayAudio={() => { if (own?.status === 'CALLED') speak(calledAnnouncement(language, own.tokenNumber || '', room), language); else replay(); }}
        />

        <section className="grid items-center gap-10 lg:grid-cols-2">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-cream-paper px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
              <span className="h-2 w-2 animate-pulse rounded-full bg-status-emerald" aria-hidden />{info?.hospitalName || d.liveOpd}
            </p>
            <h1 className={`mt-5 text-[32px] font-medium min-[400px]:text-[40px] sm:text-6xl xl:text-7xl ${headlineTrack}`}>
              <span className="block">{d.heroLines[0]}</span>
              <span className="flex items-center gap-3"><StackIcon className="h-[0.9em] w-[0.9em] shrink-0" />{d.heroLines[1]}</span>
              <span className="block">{d.heroLines[2]}</span>
            </h1>
            <button type="button" onClick={toggleMic} disabled={!micSupported} className="group mt-8 flex w-full max-w-sm items-center gap-3 border-b border-ink/70 pb-3 text-left text-base font-semibold disabled:opacity-50">
              <ChevronDot className="transition-transform group-hover:translate-x-1" />{d.speakCta}
            </button>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">{micSupported ? d.heroBody : d.micUnsupported}</p>
          </div>
          <HeroArt>
            <VoiceOrb isListening={isListening} isSpeaking={isSpeaking} isProcessing={isProcessingVoice} onToggle={toggleMic} language={language} sizeClass="h-32 w-32 sm:h-40 sm:w-40" />
          </HeroArt>
        </section>

        <section className="grid gap-5 lg:grid-cols-5">
          <div className="flex flex-col gap-5 lg:col-span-3">
            <TokenCard
              tokenNumber={creds?.tokenNumber ?? null}
              patientsAhead={own?.ahead ?? 0} estimatedMinutes={own?.estimatedMinutes ?? 0}
              status={own?.status || 'WAITING'} language={language}
              doctorName={own ? `${own.doctorName}${room ? ` · ${room}` : ''}` : undefined} departmentName={own?.departmentName}
              isLoading={Boolean(creds) && !own && statusLoading}
              onCancelToken={canRelease ? () => setConfirmRelease(true) : undefined}
            />
            {own && own.status === 'WAITING' && !own.isDoctorAvailable && (
              <p role="status" className="rounded-2xl border border-status-amber/40 bg-status-amber/10 px-5 py-3 text-sm font-semibold">{x.breakNote}</p>
            )}
            {creds && <PinCard pin={creds.pin} language={language} fresh={freshPin} />}
          </div>
          <div className="flex flex-col gap-4 lg:col-span-2">
            {own?.nowServing && (
              <p className="card px-5 py-3 text-sm"><span className="eyebrow mr-2">{x.nowServing}</span><span className="text-xl font-extrabold">{own.nowServing}</span>{room && <span className="ml-2 text-muted">· {room}</span>}</p>
            )}
            {showTranscript && (
              <p className="card animate-fade-up px-5 py-3 text-sm" aria-live="polite">
                <span className="eyebrow mr-2">{d.youSaid}</span><span className="font-semibold italic">“{transcript || interimTranscript}”</span>
              </p>
            )}
            <div className="card flex-1 p-5" aria-live="polite">
              <div className="flex items-center justify-between border-b border-cream-line pb-3">
                <span className="eyebrow flex items-center gap-2"><Volume2 className="h-4 w-4" aria-hidden />{d.assistantTitle}</span>
                <button type="button" onClick={replay} className="btn-ghost min-h-[40px] px-3"><RotateCcw className="h-4 w-4" aria-hidden />{d.replay}</button>
              </div>
              <p className="pt-4 text-lg font-semibold leading-relaxed sm:text-xl">{response ?? d.welcome}</p>
            </div>
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <p className="eyebrow flex items-center gap-2"><Sparkles className="h-4 w-4" aria-hidden />{d.quickTitle}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {QUICK_QUERIES[language].map((q) => (
              <button key={q} type="button" disabled={isProcessingVoice} onClick={() => void processQuery(q)} className="min-h-[44px] rounded-full border border-ink/20 bg-white px-4 text-sm font-semibold transition hover:border-ink hover:bg-ink hover:text-cream active:scale-[0.98] disabled:opacity-50">{q}</button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (textInput.trim()) { void processQuery(textInput); setTextInput(''); } }} className="mt-5 flex items-center gap-2">
            <label className="relative flex-1">
              <span className="sr-only">{d.typePlaceholder}</span>
              <MessageSquare className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
              <input type="text" maxLength={200} value={textInput} onChange={(e) => setTextInput(e.target.value)} placeholder={d.typePlaceholder} className="field pl-12" />
            </label>
            <button type="submit" disabled={!textInput.trim() || isProcessingVoice} className="btn-primary">
              <Send className="h-4 w-4" aria-hidden /><span className="hidden sm:inline">{d.send}</span><span className="sr-only sm:hidden">{d.send}</span>
            </button>
          </form>
        </section>

        {!creds && (
          <section className="card p-5 sm:p-6">
            <div role="tablist" className="inline-flex rounded-full border border-ink/20 p-1">
              {(['new', 'existing'] as const).map((m) => (
                <button key={m} type="button" role="tab" aria-selected={regMode === m} onClick={() => { setRegMode(m); setFormError(null); }}
                  className={`min-h-[40px] rounded-full px-4 text-sm font-semibold transition-colors ${regMode === m ? 'bg-ink text-cream' : 'hover:bg-ink/5'}`}>
                  {m === 'new' ? d.getTokenTab : d.haveTokenTab}
                </button>
              ))}
            </div>
            {regMode === 'new' ? (
              staffOnly ? <p className="mt-4 text-base font-semibold">{x.staffOnly}</p> : (
                <form onSubmit={handleRegister} className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className="sm:col-span-2"><span className="sr-only">{d.namePlaceholder}</span>
                    <input required minLength={2} maxLength={80} value={regName} onChange={(e) => setRegName(e.target.value)} placeholder={d.namePlaceholder} className="field" autoComplete="name" />
                  </label>
                  <label><span className="eyebrow mb-1 block pl-2">{x.phoneLabel}</span>
                    <input type="tel" inputMode="tel" maxLength={16} value={regPhone} onChange={(e) => setRegPhone(e.target.value)} className="field" autoComplete="tel" aria-describedby="phone-hint" />
                  </label>
                  {departments.length > 1 && (
                    <label><span className="eyebrow mb-1 block pl-2">{x.deptLabel}</span>
                      <select value={regDept} onChange={(e) => setRegDept(e.target.value)} className="field appearance-none">
                        {departments.map((dep) => <option key={dep.id} value={dep.id}>{dep.name}</option>)}
                      </select>
                    </label>
                  )}
                  <p id="phone-hint" className="text-xs text-muted sm:col-span-2">{x.phoneHint}</p>
                  <button type="submit" disabled={regBusy || regName.trim().length < 2} className="btn-accent sm:col-span-2">
                    {regBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <UserPlus className="h-4 w-4" aria-hidden />}{d.getToken}
                  </button>
                </form>
              )
            ) : (
              <form onSubmit={handleFindToken} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                <label><span className="sr-only">{d.tokenPlaceholder}</span>
                  <input required maxLength={12} value={tokenInput} onChange={(e) => { setTokenInput(e.target.value); setFormError(null); }} placeholder={d.tokenPlaceholder} className="field uppercase" autoCapitalize="characters" />
                </label>
                <label><span className="sr-only">{x.pinPlaceholder}</span>
                  <input required inputMode="numeric" pattern="\d{4}" maxLength={4} value={pinInput} onChange={(e) => { setPinInput(e.target.value.replace(/\D/g, '')); setFormError(null); }} placeholder={x.pinPlaceholder} className="field" autoComplete="off" />
                </label>
                <button type="submit" disabled={regBusy || !tokenInput.trim() || pinInput.length !== 4} className="btn-primary">
                  {regBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />}{d.findToken}
                </button>
              </form>
            )}
            {formError && <p role="alert" className="mt-3 text-sm font-semibold text-status-crimson">{formError}</p>}
          </section>
        )}
      </div>

      <ConfirmDialog
        open={confirmRelease} tone="danger" title={d.cancelConfirmTitle} body={d.cancelConfirmBody(creds?.tokenNumber || '')}
        confirmLabel={d.confirm} cancelLabel={d.keep} onConfirm={() => void handleRelease()} onCancel={() => setConfirmRelease(false)}
      />
    </Shell>
  );
}

export default function App() {
  return (<ToastProvider><PatientApp /></ToastProvider>);
}
