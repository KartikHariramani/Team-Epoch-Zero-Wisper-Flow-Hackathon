/**
 * Self-contained JS NLP Test Suite (Zero dependency)
 * Executes the exact matching rules and normalizer logic on 29 real-world utterances.
 */

// Normalizer logic
const PHONETIC_REPLACEMENTS = [
  [/\bkb\b/gi, 'kab'],
  [/\baayga\b/gi, 'aayega'],
  [/\bayega\b/gi, 'aayega'],
  [/\baega\b/gi, 'aayega'],
  [/\baayegi\b/gi, 'aayegi'],
  [/\bkitna\s+tym\b/gi, 'kitna time'],
  [/\bkiti\s+veyl\b/gi, 'kiti vel'],
  [/\bmajha\b/gi, 'majha'],
  [/\bmazha\b/gi, 'majha'],
  [/\bdr\b/gi, 'doctor'],
  [/\bdoc\b/gi, 'doctor'],
  [/\bhain\s+kya\b/gi, 'hain kya'],
  [/\bhai\s+kya\b/gi, 'hain kya'],
  [/\bahet\s+ka\b/gi, 'ahet ka'],
  [/\bahe\s+ka\b/gi, 'ahet ka'],
  [/\bphir\s+se\b/gi, 'phir se'],
  [/\bdobara\b/gi, 'phir se'],
  [/\bpunha\b/gi, 'punha sanga'],
  [/\bplz\b/gi, 'please'],
  [/\bpls\b/gi, 'please'],
  [/\bparchi\b/gi, 'parchi'],
  [/\btym\b/gi, 'time'],
  [/\bkitni\s+der\b/gi, 'kitna time'],
  [/\bkitna\s+samay\b/gi, 'kitna time']
];

function normalizeSpeechText(text) {
  if (!text || typeof text !== 'string') return '';
  let normalized = text
    .toLowerCase()
    .trim()
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?'"॥।]/g, ' ')
    .replace(/\s+/g, ' ');
  for (const [pattern, replacement] of PHONETIC_REPLACEMENTS) {
    normalized = normalized.replace(pattern, replacement);
  }
  return normalized.trim();
}

// Intent Patterns with full Hindi & Marathi Devanagari Unicode
const INTENT_PATTERNS = [
  {
    intent: 'REPEAT_INFORMATION',
    regex: /(phir se|dobara|repeat|punha sanga|punha|say again|bataiye phir|dobara batao|ek baar aur|ekda sanga|again please|repeat please|फिर से|पुन्हा सांगा|पुन्हा|दोबारा)/i,
    minConfidence: 0.92
  },
  {
    intent: 'HELP',
    regex: /(madad|help|kya pooch|what can i ask|kasa vapraycha|kaise use kare|madad chahiye|mala madat havi|how does this work|kya kar sakta|मदत|मदद|काय विचारू|क्या पूछ)/i,
    minConfidence: 0.90
  },
  {
    intent: 'CHECK_WAIT_TIME',
    regex: /(kab aayega|kitna time|kitna samay|wait time|kiti vel|kitna intezar|when will my turn|how long|kiti vel lagel|meri bari kab|number kab|bari kab aayegi|kiti wel|कब आएगा|कधी येईल|किती वेळ|कितना समय|प्रतीक्षा|बारी कब)/i,
    minConfidence: 0.88
  },
  {
    intent: 'CHECK_QUEUE_POSITION',
    regex: /(aage kitne|kitne log|queue position|position kya hai|majha number kiti|how many ahead|pudhe kiti|pudhe kiti lok|mere aage|aage kitne mareez|ahead of me|आगे कितने|पुढे किती|माझा नंबर किती|माझ्या पुढे|कितने मरीज)/i,
    minConfidence: 0.88
  },
  {
    intent: 'CHECK_TOKEN_STATUS',
    regex: /(token active|mera token|status kya hai|majha token|my token|token status|token chalu|token chalu ahe ka|token number|टोकन सक्रिय|टोकन चालू|माझा टोकन|माझा टोकन नंबर|टोकन नंबर)/i,
    minConfidence: 0.85
  },
  {
    intent: 'CHECK_DOCTOR_STATUS',
    regex: /(doctor available|doctor baithe|doctor hain kya|is doctor available|doctor ahet ka|doctor saheb ahet ka|doctor kab aayenge|dr available|doctor check kar rahe|डॉक्टर उपलब्ध|डॉक्टर आहेत का|डॉक्टर बसलेत का|डॉक्टर हैं क्या)/i,
    minConfidence: 0.86
  },
  {
    intent: 'REGISTER_PATIENT',
    regex: /(doctor se milna|dr se milna|checkup|parchi|dawa|appointment|bimar|register|milna hai|navin token|navin patient|new patient|want to see doctor|see the doctor|consult doctor|doctor la dakhavayche|doctor kade jayche|parchi banwani|naam likhana|registration|डॉक्टर से मिलना|दाखवायचे आहे|पर्ची|नोंदणी|नवीन पेशंट|तपासणी|अपॉइंटमेंट)/i,
    minConfidence: 0.85
  }
];

function parseIntent(rawText, language) {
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

  let extractedName;
  const nameMatch = normalizedText.match(/(?:mera naam|my name is|nav|naam|patient|नाव|नाव आहे|नाम)\s+([a-zA-Z\u0900-\u097F]+)/i);
  if (nameMatch && nameMatch[1]) {
    const candidate = nameMatch[1].trim();
    if (!/^(hai|ahe|kya|tha|is|the|me|dr|doctor|se|ko|आहे|का|की|होय)$/i.test(candidate)) {
      extractedName = candidate.charAt(0).toUpperCase() + candidate.slice(1);
    }
  }

  let extractedToken;
  const tokenMatch = normalizedText.match(/([a-zA-Z][- ]?\d{2,4}|\b\d{3}\b)/i);
  if (tokenMatch && tokenMatch[1]) {
    extractedToken = tokenMatch[1].replace(/\s+/g, '-').toUpperCase();
    if (!extractedToken.startsWith('A-') && /^\d+$/.test(extractedToken)) {
      extractedToken = `A-${extractedToken}`;
    }
  }

  for (const pattern of INTENT_PATTERNS) {
    if (pattern.regex.test(normalizedText)) {
      return {
        intent: pattern.intent,
        confidence: pattern.minConfidence,
        entities: {
          patientName: extractedName,
          tokenNumber: extractedToken,
          department: 'General OPD'
        },
        originalText,
        normalizedText
      };
    }
  }

  return {
    intent: 'UNKNOWN',
    confidence: 0.2,
    entities: { patientName: extractedName, tokenNumber: extractedToken },
    originalText,
    normalizedText
  };
}

// 29 Real-World Test Utterances
const TEST_CASES = [
  { id: 1, utterance: 'Mujhe doctor se milna hai', language: 'hi', expectedIntent: 'REGISTER_PATIENT' },
  { id: 2, utterance: 'Parchi banwani hai', language: 'hi', expectedIntent: 'REGISTER_PATIENT' },
  { id: 3, utterance: 'मुझे डॉक्टर से मिलना है', language: 'hi', expectedIntent: 'REGISTER_PATIENT' },
  { id: 4, utterance: 'नवीन पेशंट नोंदणी करायची आहे', language: 'mr', expectedIntent: 'REGISTER_PATIENT' },
  { id: 5, utterance: 'Doctor la dakhavayche ahe', language: 'mr', expectedIntent: 'REGISTER_PATIENT' },
  { id: 6, utterance: 'I want to see the doctor', language: 'en', expectedIntent: 'REGISTER_PATIENT' },
  { id: 7, utterance: 'Mera naam Ramesh hai doctor se milna hai', language: 'hi', expectedIntent: 'REGISTER_PATIENT', expectedEntities: { patientName: 'Ramesh' } },
  { id: 8, utterance: 'Mera number kab aayega?', language: 'hi', expectedIntent: 'CHECK_WAIT_TIME' },
  { id: 9, utterance: 'mera number kb aayga', language: 'hi', expectedIntent: 'CHECK_WAIT_TIME' },
  { id: 10, utterance: 'Kitna time lagega?', language: 'hi', expectedIntent: 'CHECK_WAIT_TIME' },
  { id: 11, utterance: 'मेरा नंबर कब आएगा?', language: 'hi', expectedIntent: 'CHECK_WAIT_TIME' },
  { id: 12, utterance: 'Kiti vel lagel?', language: 'mr', expectedIntent: 'CHECK_WAIT_TIME' },
  { id: 13, utterance: 'माझा नंबर कधी येईल?', language: 'mr', expectedIntent: 'CHECK_WAIT_TIME' },
  { id: 14, utterance: 'When will my turn arrive?', language: 'en', expectedIntent: 'CHECK_WAIT_TIME' },
  { id: 15, utterance: 'Mere aage kitne log hain?', language: 'hi', expectedIntent: 'CHECK_QUEUE_POSITION' },
  { id: 16, utterance: 'मेरे आगे कितने मरीज हैं?', language: 'hi', expectedIntent: 'CHECK_QUEUE_POSITION' },
  { id: 17, utterance: 'Majha number kiti aahe?', language: 'mr', expectedIntent: 'CHECK_QUEUE_POSITION' },
  { id: 18, utterance: 'माझ्या पुढे किती लोक आहेत?', language: 'mr', expectedIntent: 'CHECK_QUEUE_POSITION' },
  { id: 19, utterance: 'How many patients are ahead of me?', language: 'en', expectedIntent: 'CHECK_QUEUE_POSITION' },
  { id: 20, utterance: 'Mera token active hai?', language: 'hi', expectedIntent: 'CHECK_TOKEN_STATUS' },
  { id: 21, utterance: 'Token number A 102 status kya hai', language: 'hi', expectedIntent: 'CHECK_TOKEN_STATUS', expectedEntities: { tokenNumber: 'A-102' } },
  { id: 22, utterance: 'माझा टोकन चालू आहे का?', language: 'mr', expectedIntent: 'CHECK_TOKEN_STATUS' },
  { id: 23, utterance: 'Doctor available hain kya?', language: 'hi', expectedIntent: 'CHECK_DOCTOR_STATUS' },
  { id: 24, utterance: 'Doctor baithe hain kya?', language: 'hi', expectedIntent: 'CHECK_DOCTOR_STATUS' },
  { id: 25, utterance: 'डॉक्टर उपलब्ध आहेत का?', language: 'mr', expectedIntent: 'CHECK_DOCTOR_STATUS' },
  { id: 26, utterance: 'Phir se bataiye please', language: 'hi', expectedIntent: 'REPEAT_INFORMATION' },
  { id: 27, utterance: 'Punha sanga ekda', language: 'mr', expectedIntent: 'REPEAT_INFORMATION' },
  { id: 28, utterance: 'Main kya pooch sakta hoon?', language: 'hi', expectedIntent: 'HELP' },
  { id: 29, utterance: 'Mausam kaisa hai aaj?', language: 'hi', expectedIntent: 'UNKNOWN' }
];

console.log('====================================================');
console.log('MediFlow Voice — Multilingual NLP Test Suite');
console.log(`Total Test Utterances: ${TEST_CASES.length}`);
console.log('====================================================\n');

let passed = 0;
let failed = 0;

for (const tc of TEST_CASES) {
  const result = parseIntent(tc.utterance, tc.language);
  const intentMatches = result.intent === tc.expectedIntent;

  let entitiesMatch = true;
  if (tc.expectedEntities?.tokenNumber) {
    entitiesMatch = entitiesMatch && result.entities.tokenNumber === tc.expectedEntities.tokenNumber;
  }
  if (tc.expectedEntities?.patientName) {
    entitiesMatch = entitiesMatch && result.entities.patientName === tc.expectedEntities.patientName;
  }

  if (intentMatches && entitiesMatch) {
    passed++;
    console.log(`[PASS] #${tc.id} [${tc.language.toUpperCase()}]: "${tc.utterance}" -> ${result.intent}`);
  } else {
    failed++;
    console.error(
      `[FAIL] #${tc.id} [${tc.language.toUpperCase()}]: "${tc.utterance}"\n  Expected: ${tc.expectedIntent}, Got: ${result.intent}`
    );
  }
}

console.log('\n====================================================');
console.log(`Test Execution Summary:`);
console.log(`Passed: ${passed} / ${TEST_CASES.length} (${((passed / TEST_CASES.length) * 100).toFixed(1)}%)`);
console.log(`Failed: ${failed}`);
console.log('====================================================');

if (failed > 0) process.exit(1);
