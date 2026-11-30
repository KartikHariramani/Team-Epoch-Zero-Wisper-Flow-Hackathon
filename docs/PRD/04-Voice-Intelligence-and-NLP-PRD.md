# PRD 04 — Voice Intelligence & Natural Language Processing (NLP)

> **Document ID:** `PRD-04`  
> **Status:** Approved / Implemented Base  
> **Lead Engineer:** Kamal (Voice & NLP Lead)  
> **Target Release:** v2.1.0  

---

## 1. Voice Architecture Overview

MediFlow Voice employs a resilient dual-tier speech processing architecture:
1. **Tier 1 (Browser-Native Edge Engine):** Uses the W3C Web Speech API (`SpeechRecognition` & `SpeechSynthesis`) for zero-latency, zero-cost voice interactions running completely in Chrome/Edge.
2. **Tier 2 (Enterprise Cloud Fallback):** Integrated with Sarvam AI Cloud SDK (`sarvamai`) for high-fidelity regional Indian language Text-to-Speech and Speech-to-Text when configured via `SARVAM_API_KEY`.

---

## 2. Text Normalization Pipeline

Implemented in [`backend/src/services/nlp/normalizer.ts`](file:///c:/Users/Kamal/Desktop/Wisper-Flow/backend/src/services/nlp/normalizer.ts):
- Strips punctuation (`.,\/#!$%\^&\*;:{}=\-_`~()?'"॥।`) and collapses redundant whitespace.
- Normalizes colloquial Romanized Hindi/Marathi slang to canonical forms:
  - *"kb aayga"* $\to$ *"kab aayega"*
  - *"kiti veyl"* $\to$ *"kiti vel"*
  - *"mazha / majha"* $\to$ *"majha"*
  - *"dr / doc"* $\to$ *"doctor"*
- Strictly preserves Devanagari Unicode characters (`\u0900-\u097F`).

---

## 3. Supported Intent Classification

Implemented in [`backend/src/services/nlp/intentParser.ts`](file:///c:/Users/Kamal/Desktop/Wisper-Flow/backend/src/services/nlp/intentParser.ts) across 8 structured intents:

| Intent ID | Intent Name | Sample Utterances (Devanagari, Romanized, Marathi, English) | Matched Entity Extraction |
| :--- | :--- | :--- | :--- |
| `VOICE-001` | `REGISTER_PATIENT` | "Mujhe doctor se milna hai", "Parchi banwani hai", "नवीन पेशंट नोंदणी", "I want to see the doctor" | `patientName`, `department` |
| `VOICE-002` | `CHECK_WAIT_TIME` | "Mera number kab aayega?", "Kitna time lagega?", "माझा नंबर कधी येईल?", "When is my turn?" | `tokenNumber` |
| `VOICE-003` | `CHECK_QUEUE_POSITION` | "Mere aage kitne log hain?", "माझ्या पुढे किती लोक आहेत?", "How many patients ahead?" | `tokenNumber` |
| `VOICE-004` | `CHECK_TOKEN_STATUS` | "Mera token active hai?", "Token number G 102 status", "माझा टोकन चालू आहे का?" | `tokenNumber` |
| `VOICE-005` | `CHECK_DOCTOR_STATUS` | "Doctor available hain kya?", "Doctor baithe hain?", "डॉक्टर उपलब्ध आहेत का?" | `doctorName` |
| `VOICE-006` | `REPEAT_INFORMATION` | "Phir se bataiye please", "Punha sanga", "Repeat please", "दोबारा बताओ" | None |
| `VOICE-007` | `HELP` | "Main kya pooch sakta hoon?", "Madad chahiye", "मला मदत हवी आहे", "What can I ask?" | None |
| `VOICE-008` | `UNKNOWN` | Any query not meeting confidence threshold (e.g. "Mausam kaisa hai aaj?") | Fallback prompts |

---

## 4. Intent Parser Output Schema

```typescript
export interface IntentResult {
  intent: IntentType;
  confidence: number;
  entities: {
    tokenNumber?: string;
    patientName?: string;
    department?: string;
  };
  originalText: string;
  normalizedText: string;
}
```

---

## 5. Multilingual Response Generation

Implemented in [`backend/src/services/nlp/templates.ts`](file:///c:/Users/Kamal/Desktop/Wisper-Flow/backend/src/services/nlp/templates.ts) and [`voiceReplies.ts`](file:///c:/Users/Kamal/Desktop/Wisper-Flow/backend/src/services/nlp/voiceReplies.ts):
- **Never Fabricates Queue Data:** All minutes, patient counts, and room labels are dynamically injected from the live queue engine.
- **Languages Supported:**
  - 🇮🇳 **Hindi (`hi`):** "आपकी बारी लगभग 12 मिनट में आने वाली है। आपके आगे 2 मरीज हैं।"
  - 🇮🇳 **Marathi (`mr`):** "तुमचा नंबर साधारण १२ मिनिटांत येणार आहे. तुमच्या पुढे २ रुग्ण आहेत."
  - 🌐 **English (`en`):** "Your turn is expected in approximately 12 minutes. There are 2 patients ahead of you."
- **Privacy Enforcement:** When a patient asks about their token status, the server returns status only if their session has validated token ownership via PIN.

---

## 6. Frontend Audio Controls & Fallbacks

Implemented in [`frontend/src/hooks/useSpeechRecognition.ts`](file:///c:/Users/Kamal/Desktop/Wisper-Flow/frontend/src/hooks/useSpeechRecognition.ts) and [`useSpeechSynthesis.ts`](file:///c:/Users/Kamal/Desktop/Wisper-Flow/frontend/src/hooks/useSpeechSynthesis.ts):
- **Visual Microphone Orb:** Pulsates crimson red during active listening, amber when processing, and emerald when speaking.
- **Permission Denied Handler:** Emits clear alert notification with toggleable keyboard typing mode.
- **Read-Along Text Cards:** Every spoken output is simultaneously displayed as a high-contrast text card with a manual "Replay Announcement" button.
