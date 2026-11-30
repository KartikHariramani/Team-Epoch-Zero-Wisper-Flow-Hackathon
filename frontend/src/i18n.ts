import { SupportedLanguage, TokenStatus } from './types';

/**
 * Single source of UI copy for Hindi, Marathi and English.
 * Components read from `t(language)`; nothing else should branch on language for display text.
 */
export interface Dict {
  tagline: string;
  navPatient: string;
  navDoctor: string;
  needHelp: string;
  heroLines: [string, string, string];
  heroBody: string;
  speakCta: string;
  liveOpd: string;
  voiceAnnouncements: string;
  on: string;
  off: string;
  language: string;
  // Voice orb
  orbIdle: string;
  orbListening: string;
  orbProcessing: string;
  orbSpeaking: string;
  micUnsupported: string;
  youSaid: string;
  assistantTitle: string;
  replay: string;
  welcome: string;
  // Token card
  yourToken: string;
  patientsAhead: string;
  estimatedWait: string;
  minutesShort: string;
  estimateNote: string;
  doctor: string;
  department: string;
  cancelToken: string;
  noTokenTitle: string;
  noTokenBody: string;
  status: Record<TokenStatus | 'NO_ACTIVE_TOKEN', string>;
  // Registration
  getTokenTab: string;
  haveTokenTab: string;
  namePlaceholder: string;
  getToken: string;
  tokenPlaceholder: string;
  findToken: string;
  tokenNotFound: string;
  registered: (token: string) => string;
  welcomeBack: (token: string) => string;
  // Query
  quickTitle: string;
  typePlaceholder: string;
  send: string;
  // Banners / feedback
  calledTitle: string;
  calledBody: (room: string) => string;
  soonTitle: string;
  soonBody: (minutes: number) => string;
  replayAnnouncement: string;
  offline: string;
  serverError: string;
  genericError: string;
  // Confirm
  cancelConfirmTitle: string;
  cancelConfirmBody: (token: string) => string;
  confirm: string;
  keep: string;
  tokenCancelled: string;
  // Doctor cabin
  cabinTitle: string;
  onDuty: string;
  offDuty: string;
  dutyToggle: string;
  callNext: string;
  nowServing: string;
  nobodyServing: string;
  complete: string;
  waiting: string;
  called: string;
  completed: string;
  avgConsult: string;
  search: string;
  filterAll: string;
  tableToken: string;
  tablePatient: string;
  tableLanguage: string;
  tableStatus: string;
  tableAction: string;
  emptyQueueTitle: string;
  emptyQueueBody: string;
  noMatches: string;
  refresh: string;
  selectDoctor: string;
  patientCalled: (token: string) => string;
  consultationDone: (token: string) => string;
  dutyOn: string;
  dutyOff: string;
  noWaiting: string;
  // Footer
  footerPrivacy: string;
  footerCopy: string;
}

const en: Dict = {
  tagline: 'Your Hospital. Your Language. Your Voice.',
  navPatient: 'Patient View',
  navDoctor: 'Doctor Cabin',
  needHelp: 'Need help?',
  heroLines: ['Your hospital.', 'Your language.', 'Your voice.'],
  heroBody: 'Tap the microphone and ask about your turn, the wait or the doctor, in Hindi, Marathi or English. No forms, no reading.',
  speakCta: 'Tap to speak',
  liveOpd: 'Live OPD queue',
  voiceAnnouncements: 'Voice announcements',
  on: 'On',
  off: 'Off',
  language: 'Language',
  orbIdle: 'Tap & Speak',
  orbListening: 'Listening...',
  orbProcessing: 'Understanding...',
  orbSpeaking: 'Speaking...',
  micUnsupported: 'Voice input is not available in this browser. Please type your question below.',
  youSaid: 'You said:',
  assistantTitle: 'Assistant response',
  replay: 'Replay',
  welcome: 'Welcome! Say "I want to see the doctor" or "When is my turn?", or tap a quick question below.',
  yourToken: 'Your token',
  patientsAhead: 'Patients ahead',
  estimatedWait: 'Estimated wait',
  minutesShort: 'min',
  estimateNote: 'Estimated time — the actual wait may vary.',
  doctor: 'Doctor',
  department: 'Department',
  cancelToken: 'Release my token',
  noTokenTitle: 'You do not have a token yet',
  noTokenBody: 'Say "I want to see the doctor", or register with your name below.',
  status: {
    WAITING: 'Waiting',
    CALLED: 'Called',
    IN_CONSULTATION: 'In consultation',
    COMPLETED: 'Completed',
    CANCELLED: 'Cancelled',
    SKIPPED: 'Skipped',
    NO_ACTIVE_TOKEN: 'No token'
  },
  getTokenTab: 'Get a token',
  haveTokenTab: 'I have a token',
  namePlaceholder: 'Patient full name',
  getToken: 'Get token',
  tokenPlaceholder: 'Token number, e.g. A-103',
  findToken: 'Find my token',
  tokenNotFound: 'That token was not found. Please check the number on your slip.',
  registered: (n) => `Registration successful! Your token is ${n}.`,
  welcomeBack: (n) => `Token ${n} found. Showing your live status.`,
  quickTitle: 'Quick questions',
  typePlaceholder: 'Too noisy? Type your question here',
  send: 'Send',
  calledTitle: 'It is your turn!',
  calledBody: (r) => `Please go to ${r} now.`,
  soonTitle: 'Your turn is coming up',
  soonBody: (m) => `About ${m} minute${m === 1 ? '' : 's'} to go. Please stay close to the consultation room.`,
  replayAnnouncement: 'Replay announcement',
  offline: 'Connection lost. Retrying automatically — your token is safe.',
  serverError: 'Sorry, could not reach the server. Please try again.',
  genericError: 'Something went wrong. Please try again.',
  cancelConfirmTitle: 'Release this token?',
  cancelConfirmBody: (t) => `Token ${t} will be removed from the queue and you will lose your place.`,
  confirm: 'Yes, release',
  keep: 'Keep my token',
  tokenCancelled: 'Your token was released.',
  cabinTitle: 'Consultation desk',
  onDuty: 'On duty',
  offDuty: 'Off duty',
  dutyToggle: 'Duty status',
  callNext: 'Call next patient',
  nowServing: 'Now serving',
  nobodyServing: 'No patient is currently called.',
  complete: 'Mark complete',
  waiting: 'Waiting',
  called: 'Called',
  completed: 'Completed',
  avgConsult: 'Avg. consult',
  search: 'Search token or name',
  filterAll: 'All',
  tableToken: 'Token',
  tablePatient: 'Patient',
  tableLanguage: 'Language',
  tableStatus: 'Status',
  tableAction: 'Action',
  emptyQueueTitle: 'The queue is empty',
  emptyQueueBody: 'New patients will appear here as soon as they register.',
  noMatches: 'No tokens match your search.',
  refresh: 'Refresh',
  selectDoctor: 'Doctor',
  patientCalled: (t) => `Token ${t} called.`,
  consultationDone: (t) => `Token ${t} marked complete.`,
  dutyOn: 'You are now on duty.',
  dutyOff: 'You are now off duty. New calls are paused.',
  noWaiting: 'No patients are waiting.',
  footerPrivacy: 'Your token is stored only on this device.',
  footerCopy: 'MediFlow Voice · Outpatient queue assistant'
};

const hi: Dict = {
  tagline: 'आपका अस्पताल। आपकी भाषा। आपकी आवाज़।',
  navPatient: 'मरीज़ डैशबोर्ड',
  navDoctor: 'डॉक्टर केबिन',
  needHelp: 'मदद चाहिए?',
  heroLines: ['आपका अस्पताल।', 'आपकी भाषा।', 'आपकी आवाज़।'],
  heroBody: 'माइक्रोफ़ोन दबाएँ और अपनी बारी, प्रतीक्षा समय या डॉक्टर के बारे में हिंदी, मराठी या अंग्रेज़ी में पूछें। न फ़ॉर्म, न पढ़ना।',
  speakCta: 'बोलने के लिए छुएँ',
  liveOpd: 'लाइव ओपीडी कतार',
  voiceAnnouncements: 'आवाज़ घोषणाएँ',
  on: 'चालू',
  off: 'बंद',
  language: 'भाषा',
  orbIdle: 'बोलने के लिए छुएं',
  orbListening: 'सुन रहा है...',
  orbProcessing: 'समझ रहा है...',
  orbSpeaking: 'बोल रहा है...',
  micUnsupported: 'इस ब्राउज़र में आवाज़ से पूछना उपलब्ध नहीं है। कृपया नीचे टाइप करें।',
  youSaid: 'आपने कहा:',
  assistantTitle: 'सहायक का उत्तर',
  replay: 'पुनः सुनें',
  welcome: 'नमस्ते! "डॉक्टर से मिलना है" या "मेरा नंबर कब आएगा" बोलें या नीचे प्रश्न चुनें।',
  yourToken: 'आपका टोकन',
  patientsAhead: 'आपके आगे मरीज़',
  estimatedWait: 'अनुमानित समय',
  minutesShort: 'मिनट',
  estimateNote: 'अनुमानित समय — वास्तविक प्रतीक्षा भिन्न हो सकती है।',
  doctor: 'डॉक्टर',
  department: 'विभाग',
  cancelToken: 'मेरा टोकन छोड़ें',
  noTokenTitle: 'अभी आपके पास टोकन नहीं है',
  noTokenBody: '"मुझे डॉक्टर से मिलना है" बोलें, या नीचे अपने नाम से पंजीकरण करें।',
  status: {
    WAITING: 'प्रतीक्षा में',
    CALLED: 'बुलाया गया',
    IN_CONSULTATION: 'परामर्श जारी',
    COMPLETED: 'पूर्ण',
    CANCELLED: 'रद्द',
    SKIPPED: 'छोड़ा गया',
    NO_ACTIVE_TOKEN: 'टोकन नहीं'
  },
  getTokenTab: 'टोकन लें',
  haveTokenTab: 'मेरे पास टोकन है',
  namePlaceholder: 'मरीज़ का पूरा नाम',
  getToken: 'टोकन प्राप्त करें',
  tokenPlaceholder: 'टोकन नंबर, जैसे A-103',
  findToken: 'मेरा टोकन खोजें',
  tokenNotFound: 'यह टोकन नहीं मिला। कृपया पर्ची पर नंबर जाँचें।',
  registered: (n) => `सफलतापूर्वक पंजीकरण हो गया! आपका टोकन नंबर ${n} है।`,
  welcomeBack: (n) => `टोकन ${n} मिल गया। आपकी लाइव स्थिति दिखाई जा रही है।`,
  quickTitle: 'त्वरित प्रश्न',
  typePlaceholder: 'शोर है? अपना प्रश्न यहाँ टाइप करें',
  send: 'भेजें',
  calledTitle: 'आपकी बारी आ गई है!',
  calledBody: (r) => `कृपया तुरंत ${r} में जाएँ।`,
  soonTitle: 'आपकी बारी आने वाली है',
  soonBody: (m) => `लगभग ${m} मिनट बाकी। कृपया परामर्श कक्ष के पास रहें।`,
  replayAnnouncement: 'घोषणा फिर सुनें',
  offline: 'कनेक्शन टूट गया। अपने आप दोबारा कोशिश हो रही है — आपका टोकन सुरक्षित है।',
  serverError: 'क्षमा करें, सर्वर से संपर्क नहीं हो पाया। कृपया पुनः प्रयास करें।',
  genericError: 'कुछ गड़बड़ हो गई। कृपया फिर कोशिश करें।',
  cancelConfirmTitle: 'यह टोकन छोड़ें?',
  cancelConfirmBody: (t) => `टोकन ${t} कतार से हट जाएगा और आपकी जगह चली जाएगी।`,
  confirm: 'हाँ, छोड़ें',
  keep: 'टोकन रखें',
  tokenCancelled: 'आपका टोकन छोड़ दिया गया।',
  cabinTitle: 'परामर्श डेस्क',
  onDuty: 'ड्यूटी पर',
  offDuty: 'ड्यूटी से बाहर',
  dutyToggle: 'ड्यूटी स्थिति',
  callNext: 'अगला मरीज़ बुलाएँ',
  nowServing: 'अभी देख रहे हैं',
  nobodyServing: 'अभी कोई मरीज़ नहीं बुलाया गया है।',
  complete: 'पूर्ण करें',
  waiting: 'प्रतीक्षा में',
  called: 'बुलाए गए',
  completed: 'पूर्ण',
  avgConsult: 'औसत परामर्श',
  search: 'टोकन या नाम खोजें',
  filterAll: 'सभी',
  tableToken: 'टोकन',
  tablePatient: 'मरीज़',
  tableLanguage: 'भाषा',
  tableStatus: 'स्थिति',
  tableAction: 'कार्रवाई',
  emptyQueueTitle: 'कतार खाली है',
  emptyQueueBody: 'नए मरीज़ पंजीकरण करते ही यहाँ दिखेंगे।',
  noMatches: 'खोज से कोई टोकन नहीं मिला।',
  refresh: 'ताज़ा करें',
  selectDoctor: 'डॉक्टर',
  patientCalled: (t) => `टोकन ${t} बुलाया गया।`,
  consultationDone: (t) => `टोकन ${t} पूर्ण किया गया।`,
  dutyOn: 'आप अब ड्यूटी पर हैं।',
  dutyOff: 'आप ड्यूटी से बाहर हैं। नई कॉल रुकी हैं।',
  noWaiting: 'कोई मरीज़ प्रतीक्षा में नहीं है।',
  footerPrivacy: 'आपका टोकन केवल इसी डिवाइस पर रहता है।',
  footerCopy: 'मेडीफ़्लो वॉइस · ओपीडी कतार सहायक'
};

const mr: Dict = {
  tagline: 'तुमचे रुग्णालय. तुमची भाषा. तुमचा आवाज.',
  navPatient: 'रुग्ण विभाग',
  navDoctor: 'डॉक्टर केबिन',
  needHelp: 'मदत हवी?',
  heroLines: ['तुमचे रुग्णालय.', 'तुमची भाषा.', 'तुमचा आवाज.'],
  heroBody: 'मायक्रोफोन दाबा आणि तुमची पाळी, प्रतीक्षा वेळ किंवा डॉक्टरांबद्दल मराठी, हिंदी किंवा इंग्रजीत विचारा. फॉर्म नाही, वाचणे नाही.',
  speakCta: 'बोलण्यासाठी दाबा',
  liveOpd: 'लाइव्ह ओपीडी रांग',
  voiceAnnouncements: 'आवाजी घोषणा',
  on: 'चालू',
  off: 'बंद',
  language: 'भाषा',
  orbIdle: 'बोलण्यासाठी दाबा',
  orbListening: 'ऐकत आहे...',
  orbProcessing: 'प्रक्रिया सुरू आहे...',
  orbSpeaking: 'बोलत आहे...',
  micUnsupported: 'या ब्राउझरमध्ये आवाजाने विचारणे उपलब्ध नाही. कृपया खाली टाइप करा.',
  youSaid: 'तुम्ही म्हणालात:',
  assistantTitle: 'मदतनीसाचे उत्तर',
  replay: 'पुन्हा ऐका',
  welcome: 'नमस्कार! "डॉक्टरांना भेटायचे आहे" किंवा "माझा नंबर कधी येईल" बोला किंवा खालील प्रश्न निवडा.',
  yourToken: 'तुमचा टोकन',
  patientsAhead: 'तुमच्या पुढे रुग्ण',
  estimatedWait: 'अंदाजे वेळ',
  minutesShort: 'मिनिटे',
  estimateNote: 'अंदाजे वेळ — प्रत्यक्ष प्रतीक्षा वेगळी असू शकते.',
  doctor: 'डॉक्टर',
  department: 'विभाग',
  cancelToken: 'माझा टोकन सोडा',
  noTokenTitle: 'अजून तुमच्याकडे टोकन नाही',
  noTokenBody: '"डॉक्टरांना भेटायचे आहे" बोला, किंवा खाली नावाने नोंदणी करा.',
  status: {
    WAITING: 'प्रतीक्षेत',
    CALLED: 'बोलावले',
    IN_CONSULTATION: 'तपासणी सुरू',
    COMPLETED: 'पूर्ण',
    CANCELLED: 'रद्द',
    SKIPPED: 'वगळले',
    NO_ACTIVE_TOKEN: 'टोकन नाही'
  },
  getTokenTab: 'टोकन घ्या',
  haveTokenTab: 'माझ्याकडे टोकन आहे',
  namePlaceholder: 'रुग्णाचे पूर्ण नाव',
  getToken: 'टोकन मिळवा',
  tokenPlaceholder: 'टोकन नंबर, उदा. A-103',
  findToken: 'माझा टोकन शोधा',
  tokenNotFound: 'हा टोकन सापडला नाही. कृपया पावतीवरील नंबर तपासा.',
  registered: (n) => `नोंदणी यशस्वी झाली! आपला टोकन नंबर ${n} आहे.`,
  welcomeBack: (n) => `टोकन ${n} सापडला. तुमची थेट स्थिती दाखवत आहे.`,
  quickTitle: 'द्रुत प्रश्न',
  typePlaceholder: 'गोंगाट आहे? तुमचा प्रश्न इथे टाइप करा',
  send: 'पाठवा',
  calledTitle: 'तुमची पाळी आली आहे!',
  calledBody: (r) => `कृपया लगेच ${r} मध्ये जा.`,
  soonTitle: 'तुमची पाळी जवळ आली आहे',
  soonBody: (m) => `सुमारे ${m} मिनिटे बाकी. कृपया तपासणी खोलीजवळ थांबा.`,
  replayAnnouncement: 'घोषणा पुन्हा ऐका',
  offline: 'कनेक्शन तुटले. आपोआप पुन्हा प्रयत्न सुरू आहे — तुमचा टोकन सुरक्षित आहे.',
  serverError: 'माफ करा, सर्व्हरशी संपर्क होऊ शकला नाही. कृपया पुन्हा प्रयत्न करा.',
  genericError: 'काहीतरी चुकले. कृपया पुन्हा प्रयत्न करा.',
  cancelConfirmTitle: 'हा टोकन सोडायचा?',
  cancelConfirmBody: (t) => `टोकन ${t} रांगेतून काढला जाईल आणि तुमची जागा जाईल.`,
  confirm: 'हो, सोडा',
  keep: 'टोकन ठेवा',
  tokenCancelled: 'तुमचा टोकन सोडला गेला.',
  cabinTitle: 'तपासणी डेस्क',
  onDuty: 'कर्तव्यावर',
  offDuty: 'कर्तव्याबाहेर',
  dutyToggle: 'कर्तव्य स्थिती',
  callNext: 'पुढचा रुग्ण बोलवा',
  nowServing: 'सध्या तपासणीत',
  nobodyServing: 'सध्या कोणालाही बोलावलेले नाही.',
  complete: 'पूर्ण करा',
  waiting: 'प्रतीक्षेत',
  called: 'बोलावले',
  completed: 'पूर्ण',
  avgConsult: 'सरासरी तपासणी',
  search: 'टोकन किंवा नाव शोधा',
  filterAll: 'सर्व',
  tableToken: 'टोकन',
  tablePatient: 'रुग्ण',
  tableLanguage: 'भाषा',
  tableStatus: 'स्थिती',
  tableAction: 'कृती',
  emptyQueueTitle: 'रांग रिकामी आहे',
  emptyQueueBody: 'नवीन रुग्ण नोंदणी करताच इथे दिसतील.',
  noMatches: 'शोधाशी जुळणारा टोकन नाही.',
  refresh: 'रिफ्रेश करा',
  selectDoctor: 'डॉक्टर',
  patientCalled: (t) => `टोकन ${t} बोलावला.`,
  consultationDone: (t) => `टोकन ${t} पूर्ण केला.`,
  dutyOn: 'तुम्ही आता कर्तव्यावर आहात.',
  dutyOff: 'तुम्ही कर्तव्याबाहेर आहात. नवीन कॉल थांबवले आहेत.',
  noWaiting: 'कोणीही रुग्ण प्रतीक्षेत नाही.',
  footerPrivacy: 'तुमचा टोकन फक्त याच डिव्हाइसवर राहतो.',
  footerCopy: 'मेडीफ्लो व्हॉइस · ओपीडी रांग सहायक'
};

const DICTS: Record<SupportedLanguage, Dict> = { en, hi, mr };

export function t(language: SupportedLanguage): Dict {
  return DICTS[language] || en;
}

/** Quick-tap questions. Every phrase here is asserted against the real NLP in backend/test_ui_contract.js. */
export const QUICK_QUERIES: Record<SupportedLanguage, string[]> = {
  hi: ['मुझे डॉक्टर से मिलना है', 'मेरा नंबर कब आएगा?', 'मेरे आगे कितने लोग हैं?', 'डॉक्टर उपलब्ध हैं क्या?', 'मदद चाहिए'],
  mr: ['मला डॉक्टरांना भेटायचे आहे', 'माझा नंबर कधी येईल?', 'माझ्या पुढे किती रुग्ण आहेत?', 'डॉक्टर उपलब्ध आहेत का?', 'मदत हवी आहे'],
  en: ['I want to see the doctor', 'When is my turn?', 'How many patients ahead of me?', 'Is the doctor available?', 'Help me']
};

export const LANGUAGE_LABELS: Record<SupportedLanguage, { native: string; badge: string }> = {
  hi: { native: 'हिन्दी', badge: 'HI' },
  mr: { native: 'मराठी', badge: 'MR' },
  en: { native: 'English', badge: 'EN' }
};

/** Pulls "OPD Cabin 1" out of "Dr. Sharma (OPD Cabin 1)"; falls back to the full name. */
export function roomLabel(doctorName?: string | null): string {
  if (!doctorName) return '';
  const m = doctorName.match(/\(([^)]+)\)/);
  return (m ? m[1] : doctorName).trim();
}

/** Spoken call announcement used by the patient view (auto + manual replay). */
export function calledAnnouncement(language: SupportedLanguage, token: string, room: string): string {
  const where = room || (language === 'en' ? 'the consultation room' : language === 'hi' ? 'परामर्श कक्ष' : 'तपासणी खोली');
  if (language === 'hi') return `टोकन ${token}, आपकी बारी आ गई है। कृपया तुरंत ${where} में जाएँ।`;
  if (language === 'mr') return `टोकन ${token}, तुमची पाळी आली आहे. कृपया लगेच ${where} मध्ये जा.`;
  return `Token ${token}, your turn has arrived. Please proceed to ${where}.`;
}

export function languageName(code: SupportedLanguage): string {
  return LANGUAGE_LABELS[code]?.native ?? code;
}
