import { SupportedLanguage } from './types';

/** Copy added for the hospital-ready workflow (PIN, phone, departments, staff link). Same 3 languages as i18n.ts. */
export interface PX {
  phoneLabel: string; phoneHint: string; deptLabel: string;
  pinTitle: string; pinHelp: string; pinShow: string; pinHide: string; pinPlaceholder: string; pinNew: string;
  tokenInvalid: string; tokenEnded: string; staffOnly: string;
  nowServing: string; breakNote: string; staffLink: string; privacyNote: string; room: string; ready: string;
}

const en: PX = {
  phoneLabel: 'Mobile number (optional)', phoneHint: 'Only used to send you a call alert if the hospital has turned SMS on.', deptLabel: 'Department',
  pinTitle: 'Your PIN', pinHelp: 'Keep this PIN with your token number. You need both to open your token on another phone. Ask reception if you lose it.',
  pinShow: 'Show', pinHide: 'Hide', pinPlaceholder: '4-digit PIN', pinNew: 'Write down your PIN now',
  tokenInvalid: 'Token or PIN is not correct. Please check your slip.', tokenEnded: 'Your token is no longer active. You can take a new token.',
  staffOnly: 'Tokens are issued at the reception desk. If you already have a token, use "I have a token".',
  nowServing: 'Now serving', breakNote: 'The doctor is on a short break, so your wait may be longer.', staffLink: 'Staff sign-in',
  privacyNote: 'Public screens show token numbers only — never names.', room: 'Room', ready: 'Ready'
};
const hi: PX = {
  phoneLabel: 'मोबाइल नंबर (वैकल्पिक)', phoneHint: 'यदि अस्पताल ने SMS चालू किया है तो केवल बुलावे की सूचना भेजने के लिए।', deptLabel: 'विभाग',
  pinTitle: 'आपका पिन', pinHelp: 'इस पिन को अपने टोकन नंबर के साथ संभालकर रखें। दूसरे फ़ोन पर टोकन खोलने के लिए दोनों चाहिए। खो जाए तो रिसेप्शन से पूछें।',
  pinShow: 'दिखाएँ', pinHide: 'छिपाएँ', pinPlaceholder: '4 अंकों का पिन', pinNew: 'अभी अपना पिन लिख लें',
  tokenInvalid: 'टोकन या पिन सही नहीं है। कृपया अपनी पर्ची देखें।', tokenEnded: 'आपका टोकन अब सक्रिय नहीं है। आप नया टोकन ले सकते हैं।',
  staffOnly: 'टोकन रिसेप्शन डेस्क पर दिए जाते हैं। यदि आपके पास टोकन है तो "मेरे पास टोकन है" चुनें।',
  nowServing: 'अभी चल रहा', breakNote: 'डॉक्टर थोड़े विराम पर हैं, इसलिए प्रतीक्षा अधिक हो सकती है।', staffLink: 'स्टाफ लॉगिन',
  privacyNote: 'सार्वजनिक स्क्रीन पर केवल टोकन नंबर दिखते हैं — नाम कभी नहीं।', room: 'कक्ष', ready: 'तैयार'
};
const mr: PX = {
  phoneLabel: 'मोबाइल नंबर (ऐच्छिक)', phoneHint: 'रुग्णालयाने SMS सुरू केले असेल तरच बोलावण्याची सूचना पाठवण्यासाठी.', deptLabel: 'विभाग',
  pinTitle: 'तुमचा पिन', pinHelp: 'हा पिन टोकन नंबरसोबत सांभाळून ठेवा. दुसऱ्या फोनवर टोकन उघडण्यासाठी दोन्ही लागतात. हरवल्यास रिसेप्शनला विचारा.',
  pinShow: 'दाखवा', pinHide: 'लपवा', pinPlaceholder: '4 अंकी पिन', pinNew: 'आत्ताच तुमचा पिन लिहून ठेवा',
  tokenInvalid: 'टोकन किंवा पिन बरोबर नाही. कृपया तुमची स्लिप तपासा.', tokenEnded: 'तुमचा टोकन आता सक्रिय नाही. तुम्ही नवीन टोकन घेऊ शकता.',
  staffOnly: 'टोकन रिसेप्शन डेस्कवर दिले जातात. तुमच्याकडे टोकन असल्यास "माझ्याकडे टोकन आहे" निवडा.',
  nowServing: 'सध्या सुरू', breakNote: 'डॉक्टर थोड्या विश्रांतीवर आहेत, त्यामुळे प्रतीक्षा जास्त असू शकते.', staffLink: 'स्टाफ लॉगिन',
  privacyNote: 'सार्वजनिक स्क्रीनवर फक्त टोकन नंबर दिसतात — नावे कधीही नाही.', room: 'खोली', ready: 'तयार'
};

const D: Record<SupportedLanguage, PX> = { en, hi, mr };
export const px = (l: SupportedLanguage): PX => D[l] || en;
