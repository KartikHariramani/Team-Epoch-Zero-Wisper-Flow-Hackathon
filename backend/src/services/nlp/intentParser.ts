import { IntentResult, IntentType, SupportedLanguage } from '../../types';
import { normalizeSpeechText } from './normalizer';

interface IntentPattern {
  intent: IntentType;
  regex: RegExp;
  minConfidence: number;
}

const INTENT_PATTERNS: IntentPattern[] = [
  {
    intent: 'REGISTER_PATIENT',
    regex: /(doctor se milna|dr se milna|checkup|parchi|dawa|appointment|bimar|register|milna hai|navin token|navin patient|new patient|want to see doctor|consult doctor)/i,
    minConfidence: 0.85
  },
  {
    intent: 'CHECK_WAIT_TIME',
    regex: /(kab aayega|kitna time|kitna samay|wait time|kiti vel|kitna intezar|when will my turn|how long)/i,
    minConfidence: 0.88
  },
  {
    intent: 'CHECK_QUEUE_POSITION',
    regex: /(aage kitne|kitne log|queue position|position kya hai|majha number|how many ahead|pudhe kiti)/i,
    minConfidence: 0.88
  },
  {
    intent: 'CHECK_TOKEN_STATUS',
    regex: /(token active|mera token|status kya hai|majha token|my token)/i,
    minConfidence: 0.85
  },
  {
    intent: 'CHECK_DOCTOR_STATUS',
    regex: /(doctor available|doctor baithe|doctor hain kya|is doctor available|doctor ahet ka)/i,
    minConfidence: 0.85
  },
  {
    intent: 'REPEAT_INFORMATION',
    regex: /(phir se|dobara|repeat|punha sanga|say again|bataiye phir)/i,
    minConfidence: 0.90
  },
  {
    intent: 'HELP',
    regex: /(madad|help|kya pooch|what can i ask|kasa vapraycha)/i,
    minConfidence: 0.90
  }
];

export function parseIntent(rawText: string, language: SupportedLanguage): IntentResult {
  const normalized = normalizeSpeechText(rawText);

  // Extract potential name: "mera naam [X] hai" or "my name is [X]"
  let extractedName: string | undefined;
  const nameMatch = normalized.match(/(?:mera naam|my name is|nav|naam)\s+([a-zA-Z\u0900-\u097F]+)/i);
  if (nameMatch && nameMatch[1]) {
    extractedName = nameMatch[1];
  }

  // Extract potential token number: "A 101", "A-101", "101"
  let extractedToken: string | undefined;
  const tokenMatch = normalized.match(/([a-zA-Z][- ]?\d{2,4}|\b\d{3}\b)/i);
  if (tokenMatch && tokenMatch[1]) {
    extractedToken = tokenMatch[1].replace(/\s+/g, '-').toUpperCase();
    if (!extractedToken.startsWith('A-') && /^\d+$/.test(extractedToken)) {
      extractedToken = `A-${extractedToken}`;
    }
  }

  for (const pattern of INTENT_PATTERNS) {
    if (pattern.regex.test(normalized)) {
      return {
        intent: pattern.intent,
        confidence: pattern.minConfidence,
        entities: {
          name: extractedName,
          tokenNumber: extractedToken,
          department: 'General OPD'
        }
      };
    }
  }

  return {
    intent: 'UNKNOWN',
    confidence: 0.3,
    entities: {
      name: extractedName,
      tokenNumber: extractedToken
    }
  };
}
