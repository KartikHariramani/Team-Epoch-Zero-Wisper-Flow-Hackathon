/**
 * Comprehensive Unit Test Suite for MediFlow Voice NLP
 * Tests 28 real-world patient queries across Hindi (Devanagari & Romanized),
 * Marathi, and English.
 */

import { parseIntent } from './src/services/nlp/intentParser';
import { normalizeSpeechText } from './src/services/nlp/normalizer';
import { getLocalizedResponse } from './src/services/nlp/templates';
import { SupportedLanguage, IntentType } from './src/types';

interface TestCase {
  id: number;
  utterance: string;
  language: SupportedLanguage;
  expectedIntent: IntentType;
  expectedEntities?: {
    tokenNumber?: string;
    patientName?: string;
  };
}

const TEST_CASES: TestCase[] = [
  // 1. REGISTER_PATIENT (Hindi, Marathi, English, Romanized)
  {
    id: 1,
    utterance: 'Mujhe doctor se milna hai',
    language: 'hi',
    expectedIntent: 'REGISTER_PATIENT'
  },
  {
    id: 2,
    utterance: 'Parchi banwani hai',
    language: 'hi',
    expectedIntent: 'REGISTER_PATIENT'
  },
  {
    id: 3,
    utterance: 'मुझे डॉक्टर से मिलना है',
    language: 'hi',
    expectedIntent: 'REGISTER_PATIENT'
  },
  {
    id: 4,
    utterance: 'नवीन पेशंट नोंदणी करायची आहे',
    language: 'mr',
    expectedIntent: 'REGISTER_PATIENT'
  },
  {
    id: 5,
    utterance: 'Doctor la dakhavayche ahe',
    language: 'mr',
    expectedIntent: 'REGISTER_PATIENT'
  },
  {
    id: 6,
    utterance: 'I want to see the doctor',
    language: 'en',
    expectedIntent: 'REGISTER_PATIENT'
  },
  {
    id: 7,
    utterance: 'Mera naam Ramesh hai doctor se milna hai',
    language: 'hi',
    expectedIntent: 'REGISTER_PATIENT',
    expectedEntities: { patientName: 'Ramesh' }
  },

  // 2. CHECK_WAIT_TIME (Hindi, Marathi, English, Slang variations)
  {
    id: 8,
    utterance: 'Mera number kab aayega?',
    language: 'hi',
    expectedIntent: 'CHECK_WAIT_TIME'
  },
  {
    id: 9,
    utterance: 'mera number kb aayga', // Romanized slang handled by normalizer
    language: 'hi',
    expectedIntent: 'CHECK_WAIT_TIME'
  },
  {
    id: 10,
    utterance: 'Kitna time lagega?',
    language: 'hi',
    expectedIntent: 'CHECK_WAIT_TIME'
  },
  {
    id: 11,
    utterance: 'मेरा नंबर कब आएगा?',
    language: 'hi',
    expectedIntent: 'CHECK_WAIT_TIME'
  },
  {
    id: 12,
    utterance: 'Kiti vel lagel?',
    language: 'mr',
    expectedIntent: 'CHECK_WAIT_TIME'
  },
  {
    id: 13,
    utterance: 'माझा नंबर कधी येईल?',
    language: 'mr',
    expectedIntent: 'CHECK_WAIT_TIME'
  },
  {
    id: 14,
    utterance: 'When will my turn arrive?',
    language: 'en',
    expectedIntent: 'CHECK_WAIT_TIME'
  },

  // 3. CHECK_QUEUE_POSITION (Hindi, Marathi, English)
  {
    id: 15,
    utterance: 'Mere aage kitne log hain?',
    language: 'hi',
    expectedIntent: 'CHECK_QUEUE_POSITION'
  },
  {
    id: 16,
    utterance: 'मेरे आगे कितने मरीज हैं?',
    language: 'hi',
    expectedIntent: 'CHECK_QUEUE_POSITION'
  },
  {
    id: 17,
    utterance: 'Majha number kiti aahe?',
    language: 'mr',
    expectedIntent: 'CHECK_QUEUE_POSITION'
  },
  {
    id: 18,
    utterance: 'माझ्या पुढे किती लोक आहेत?',
    language: 'mr',
    expectedIntent: 'CHECK_QUEUE_POSITION'
  },
  {
    id: 19,
    utterance: 'How many patients are ahead of me?',
    language: 'en',
    expectedIntent: 'CHECK_QUEUE_POSITION'
  },

  // 4. CHECK_TOKEN_STATUS (Hindi, Marathi, English with entities)
  {
    id: 20,
    utterance: 'Mera token active hai?',
    language: 'hi',
    expectedIntent: 'CHECK_TOKEN_STATUS'
  },
  {
    id: 21,
    utterance: 'Token number A 102 status kya hai',
    language: 'hi',
    expectedIntent: 'CHECK_TOKEN_STATUS',
    expectedEntities: { tokenNumber: 'A-102' }
  },
  {
    id: 22,
    utterance: 'माझा टोकन चालू आहे का?',
    language: 'mr',
    expectedIntent: 'CHECK_TOKEN_STATUS'
  },

  // 5. CHECK_DOCTOR_STATUS (Hindi, Marathi, English)
  {
    id: 23,
    utterance: 'Doctor available hain kya?',
    language: 'hi',
    expectedIntent: 'CHECK_DOCTOR_STATUS'
  },
  {
    id: 24,
    utterance: 'Doctor baithe hain kya?',
    language: 'hi',
    expectedIntent: 'CHECK_DOCTOR_STATUS'
  },
  {
    id: 25,
    utterance: 'डॉक्टर उपलब्ध आहेत का?',
    language: 'mr',
    expectedIntent: 'CHECK_DOCTOR_STATUS'
  },

  // 6. REPEAT_INFORMATION & HELP
  {
    id: 26,
    utterance: 'Phir se bataiye please',
    language: 'hi',
    expectedIntent: 'REPEAT_INFORMATION'
  },
  {
    id: 27,
    utterance: 'Punha sanga ekda',
    language: 'mr',
    expectedIntent: 'REPEAT_INFORMATION'
  },
  {
    id: 28,
    utterance: 'Main kya pooch sakta hoon?',
    language: 'hi',
    expectedIntent: 'HELP'
  },

  // 7. UNKNOWN Intent test
  {
    id: 29,
    utterance: 'Mausam kaisa hai aaj?',
    language: 'hi',
    expectedIntent: 'UNKNOWN'
  }
];

function runTests() {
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
      console.log(`[PASS] Case #${tc.id} (${tc.language}): "${tc.utterance}" -> ${result.intent}`);
    } else {
      failed++;
      console.error(
        `[FAIL] Case #${tc.id} (${tc.language}): "${tc.utterance}"\n  Expected: ${tc.expectedIntent}, Got: ${result.intent}\n  Entities: ${JSON.stringify(result.entities)}`
      );
    }

    // Verify response generation doesn't throw
    const localizedResponse = getLocalizedResponse(result.intent, tc.language, {
      patientName: result.entities.patientName,
      tokenNumber: result.entities.tokenNumber || 'A-101',
      ahead: 2,
      minutes: 10
    });
    if (!localizedResponse || localizedResponse.length === 0) {
      console.error(`[FAIL-TEMPLATE] Empty template generated for ${result.intent}`);
    }
  }

  console.log('\n====================================================');
  console.log(`Test Execution Summary:`);
  console.log(`Passed: ${passed} / ${TEST_CASES.length} (${((passed / TEST_CASES.length) * 100).toFixed(1)}%)`);
  console.log(`Failed: ${failed}`);
  console.log('====================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
