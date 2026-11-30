import { IntentResult, IntentType, SupportedLanguage } from '../../types';
import { normalizeSpeechText } from './normalizer';

interface IntentPattern {
  intent: IntentType;
  regex: RegExp;
  minConfidence: number;
}

// Ordered pattern matching: Specific query patterns evaluated before broad ones
const INTENT_PATTERNS: IntentPattern[] = [
  // 1. REPEAT_INFORMATION
  {
    intent: 'REPEAT_INFORMATION',
    regex: /(phir se|dobara|repeat|punha sanga|punha|say again|bataiye phir|dobara batao|ek baar aur|ekda sanga|again please|repeat please|फिर से|पुन्हा सांगा|पुन्हा|दोबारा)/i,
    minConfidence: 0.92
  },
  // 2. HELP
  {
    intent: 'HELP',
    regex: /(madad|help|kya pooch|what can i ask|kasa vapraycha|kaise use kare|madad chahiye|mala madat havi|how does this work|kya kar sakta|मदत|मदद|काय विचारू|क्या पूछ)/i,
    minConfidence: 0.90
  },
  // 3. CHECK_WAIT_TIME ("Mera number kab aayega?", "माझा नंबर कधी येईल?", "मेरा नंबर कब आएगा?")
  {
    intent: 'CHECK_WAIT_TIME',
    regex: /(when is my turn|when is my number|माझी पाळी कधी|kab aayega|kitna time|kitna samay|wait time|kiti vel|kitna intezar|when will my turn|how long|kiti vel lagel|meri bari kab|number kab|bari kab aayegi|kiti wel|कब आएगा|कधी येईल|किती वेळ|कितना समय|प्रतीक्षा|बारी कब)/i,
    minConfidence: 0.88
  },
  // 4. CHECK_QUEUE_POSITION ("Mere aage kitne log hain?", "माझ्या पुढे किती लोक आहेत?", "मेरे आगे कितने मरीज हैं?")
  {
    intent: 'CHECK_QUEUE_POSITION',
    regex: /(aage kitne|kitne log|queue position|position kya hai|majha number kiti|how many ahead|pudhe kiti|pudhe kiti lok|mere aage|aage kitne mareez|ahead of me|आगे कितने|पुढे किती|माझा नंबर किती|माझ्या पुढे|कितने मरीज)/i,
    minConfidence: 0.88
  },
  // 5. CHECK_TOKEN_STATUS ("Mera token active hai?", "माझा टोकन चालू आहे का?", "मेरा टोकन")
  {
    intent: 'CHECK_TOKEN_STATUS',
    regex: /(token active|mera token|status kya hai|majha token|my token|token status|token chalu|token chalu ahe ka|token number|टोकन सक्रिय|टोकन चालू|माझा टोकन|माझा टोकन नंबर|टोकन नंबर)/i,
    minConfidence: 0.85
  },
  // 6. CHECK_DOCTOR_STATUS ("Doctor available hain kya?", "डॉक्टर उपलब्ध आहेत का?", "डॉक्टर उपलब्ध हैं क्या?")
  {
    intent: 'CHECK_DOCTOR_STATUS',
    regex: /(doctor available|doctor baithe|doctor hain kya|is doctor available|doctor ahet ka|doctor saheb ahet ka|doctor kab aayenge|dr available|doctor check kar rahe|डॉक्टर उपलब्ध|डॉक्टर आहेत का|डॉक्टर बसलेत का|डॉक्टर हैं क्या)/i,
    minConfidence: 0.86
  },
  // 7. REGISTER_PATIENT ("Mujhe doctor se milna hai", "मला डॉक्टरना दाखवायचे आहे", "मुझे डॉक्टर से मिलना है", "नवीन पेशंट")
  {
    intent: 'REGISTER_PATIENT',
    regex: /(भेटायचे आहे|भेटायचं आहे|doctor la bhetaycha|doctor se milna|dr se milna|checkup|parchi|dawa|appointment|bimar|register|milna hai|navin token|navin patient|new patient|want to see doctor|see the doctor|consult doctor|doctor la dakhavayche|doctor kade jayche|parchi banwani|naam likhana|registration|डॉक्टर से मिलना|दाखवायचे आहे|पर्ची|नोंदणी|नवीन पेशंट|तपासणी|अपॉइंटमेंट)/i,
    minConfidence: 0.85
  }
];

export function parseIntent(rawText: string, language: SupportedLanguage): IntentResult {
  const originalText = rawText || '';
  const normalizedText = normalizeSpeechText(originalText);

  if (!normalizedText) {
    return {
      intent: 'UNKNOWN',
      confidence: 0.0,
      entities: {},
      originalText,
      normalizedText: ''
    };
  }

  // Extract patient name: "mera naam [X] hai", "my name is [X]", "nav [X] ahe", "नाव [X] आहे"
  let extractedName: string | undefined;
  const nameMatch = normalizedText.match(/(?:mera naam|my name is|nav|naam|patient|नाव|नाव आहे|नाम)\s+([a-zA-Z\u0900-\u097F]+)/i);
  if (nameMatch && nameMatch[1]) {
    const candidate = nameMatch[1].trim();
    if (!/^(hai|ahe|kya|tha|is|the|me|dr|doctor|se|ko|आहे|का|की|होय)$/i.test(candidate)) {
      extractedName = candidate.charAt(0).toUpperCase() + candidate.slice(1);
    }
  }

  // Extract token number: e.g. "A 101", "A-102", "103", "A104"
  let extractedToken: string | undefined;
  const tokenMatch = normalizedText.match(/([a-zA-Z][- ]?\d{2,4}|\b\d{3}\b)/i);
  if (tokenMatch && tokenMatch[1]) {
    extractedToken = tokenMatch[1].replace(/\s+/g, '-').toUpperCase();
    if (!extractedToken.startsWith('A-') && /^\d+$/.test(extractedToken)) {
      extractedToken = `A-${extractedToken}`;
    }
  }

  // Extract department if mentioned
  let extractedDept = 'General OPD';
  if (/ortho|haddi|bone|हाडे/i.test(normalizedText)) {
    extractedDept = 'Orthopedics';
  } else if (/eye|aankh|dola|डोळे|आंख/i.test(normalizedText)) {
    extractedDept = 'Ophthalmology';
  } else if (/child|bachha|pediatric|लहान मुल/i.test(normalizedText)) {
    extractedDept = 'Pediatrics';
  }

  // Evaluate matching patterns
  for (const pattern of INTENT_PATTERNS) {
    if (pattern.regex.test(normalizedText)) {
      return {
        intent: pattern.intent,
        confidence: pattern.minConfidence,
        entities: {
          patientName: extractedName,
          tokenNumber: extractedToken,
          department: extractedDept
        },
        originalText,
        normalizedText
      };
    }
  }

  // Graceful fallback for unknown intents
  return {
    intent: 'UNKNOWN',
    confidence: 0.2,
    entities: {
      patientName: extractedName,
      tokenNumber: extractedToken
    },
    originalText,
    normalizedText
  };
}
