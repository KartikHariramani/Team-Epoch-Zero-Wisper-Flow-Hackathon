# MediFlow Voice — Technical Architecture Specification

## 1. Executive Summary & Core Principle
MediFlow Voice is a multilingual, voice-first patient queue management prototype designed for hospital environments. It eliminates textual and digital literacy barriers for patients—particularly elderly citizens and regional language speakers—allowing them to speak naturally (in Hindi, Marathi, or English) to register, check token status, inquire about wait times, and receive audible queue updates.

The core engineering constraint is: **100% self-contained, zero required external API keys, runnable out-of-the-box via Docker Compose and local Node/Vite runtimes, backed by persistent SQLite.**

---

## 2. Recommended Technology Stack & Justification

| Layer | Selected Technology | Justification |
| :--- | :--- | :--- |
| **Frontend Framework** | **React 18 + Vite + TypeScript** | High performance, instant HMR, strong typing, tiny bundle size, excellent browser audio API support. |
| **Styling & UI** | **Tailwind CSS + Lucide Icons** | Accessible, responsive mobile-first UI with high contrast and large touch targets for elderly/low-vision users. |
| **Speech-to-Text (STT)** | **Web Speech API (`webkitSpeechRecognition`)** with fallback | Native browser speech recognition requires zero API keys, operates with zero latency, and provides direct support for `hi-IN`, `mr-IN`, and `en-IN`. An in-app textual query fallback ensures accessibility when mic permissions are denied or unsupported. |
| **NLP & Intent Detection** | **Modular Rule & Pattern-Based Intent Classifier (`IntentParser`)** | High accuracy across phonetic transcripts, code-mixed Roman Hindi ("Mera number kab aayega"), Devanagari Hindi ("मेरा नंबर कब आएगा"), Marathi ("माझा नंबर कधी येईल"), and English. Deterministic, testable, requires zero external tokens or latency, and has plug-and-play architecture for LLM integration later. |
| **Text-to-Speech (TTS)** | **Browser SpeechSynthesis API (`speechSynthesis`)** with fallback | Native speech synthesis with voice selection (`hi-IN`, `mr-IN`, `en-US`/`en-IN`), dynamic pitch/rate controls, and visual read-along caption banners for noisy environments or muted audio. |
| **Backend Runtime** | **Node.js (LTS) + Express + TypeScript** | Unified language (TS across stack), fast non-blocking I/O, lean footprint, runs reliably in Linux containers. |
| **Database** | **SQLite3 (via `better-sqlite3` or `sqlite3`)** | Serverless, file-based relational database. Zero external database daemon needed. Guaranteed to mount via Docker volume for persistence across restarts without setup. |
| **Containerization** | **Multi-stage Dockerfile + Docker Compose** | Multi-stage build producing an optimized production container serving both API and static frontend or running frontend/backend concurrently on unified port `5000` (reverse-proxied or single-port Express server). |

---

## 3. System Architecture Diagram

```mermaid
flowchart TB
    subgraph Client ["Client Browser / Mobile PWA"]
        UI["Patient Voice UI / Doctor Dashboard"]
        STT["Web Speech API (STT)<br/>hi-IN / mr-IN / en-IN"]
        TTS["SpeechSynthesis API (TTS)<br/>Audio & Visual Captions"]
        VoiceHandler["Voice Interaction Controller"]
    end

    subgraph BackendApp ["MediFlow Voice Server (:5000)"]
        Router["Express API Router"]
        
        subgraph NLPModule ["Modular NLP Layer"]
            Normalizer["Text Normalizer (Devanagari & Romanized)"]
            IntentEngine["Intent & Entity Matcher"]
            TemplateEngine["Multilingual Response Generator"]
        end

        subgraph QueueModule ["Queue & Wait Time Services"]
            PatientService["Patient & Token Manager"]
            QueueEngine["FIFO Queue & Priority State Machine"]
            WaitTimeCalc["Deterministic Wait Time Estimator<br/>(Wait = Ahead × AvgDuration)"]
            ReminderEngine["Smart Notification & Reminder Engine"]
        end

        subgraph DataAccess ["Database Layer"]
            DB[(SQLite Database<br/>mediflow.db)]
        end
    end

    UI -->|"Speech Input"| STT
    STT -->|"Transcript + Language"| VoiceHandler
    VoiceHandler -->|"POST /api/voice/interact"| Router
    Router --> NLPModule
    NLPModule --> QueueModule
    QueueModule --> DataAccess
    QueueModule -->|"Queue State / Estimates"| NLPModule
    NLPModule -->|"Synthesized Response Text"| Router
    Router -->|"JSON (Intent + Response + Queue Context)"| VoiceHandler
    VoiceHandler -->|"Audible Speech"| TTS
    VoiceHandler -->|"Render Card / Token"| UI
```

---

## 4. Voice Request Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Patient as Patient / Elderly User
    participant Browser as Browser Client (Web Speech API)
    participant API as Backend (/api/voice/interact)
    participant NLP as Modular NLP Engine
    participant Queue as Queue Engine
    participant DB as SQLite DB

    Patient->>Browser: Taps Mic & Speaks ("Mujhe doctor se milna hai")
    Browser->>Browser: Captures audio, streams transcript (text + lang)
    Browser->>API: POST /api/voice/interact { text, language: "hi", tokenNumber? }
    API->>NLP: parseIntent(text, language)
    NLP-->>API: { intent: "REGISTER_PATIENT", entities: { name: null, department: "General" } }
    alt Registration Info Needed
        API->>NLP: generateResponse("PROMPT_NAME", language)
        NLP-->>API: "कृपया अपना नाम बताएं।"
        API-->>Browser: { responseText, requiresInput: "name" }
        Browser->>Patient: Speaks prompt + displays visual cue
    else Existing Patient Query ("Mera number kab aayega?")
        API->>Queue: getQueueStatus(tokenNumber)
        Queue->>DB: Query token, position, and active doctors
        DB-->>Queue: { position: 3, ahead: 2, avgConsult: 5 min }
        Queue->>Queue: Calc wait = 2 * 5 = 10 mins
        Queue-->>API: { ahead: 2, estimatedMinutes: 10, doctorStatus: "AVAILABLE" }
        API->>NLP: generateResponse("CHECK_WAIT_TIME", language, data)
        NLP-->>API: "आपकी बारी लगभग 10 मिनट में आने वाली है। आपके आगे 2 मरीज हैं।"
        API-->>Browser: { responseText, data, audioPrompt: true }
        Browser->>Patient: Audible Hindi TTS output + visual live card
    end
```

---

## 5. Queue Management & State Transition Workflow

```mermaid
stateDiagram-v2
    [*] --> ISSUED: Patient Registers (Voice/UI)
    ISSUED --> WAITING: Token Activated in Queue
    WAITING --> CALLED: Doctor Clicks "Call Next" / Position = 1
    CALLED --> IN_CONSULTATION: Patient Enters Doctor Cabin
    IN_CONSULTATION --> COMPLETED: Consultation Finished
    WAITING --> SKIPPED: Patient Absent / No-Show
    SKIPPED --> WAITING: Re-queued by Receptionist
    COMPLETED --> [*]
    SKIPPED --> CANCELLED: Expired / Cancelled
    CANCELLED --> [*]
```

---

## 6. Smart Voice Reminder Logic

The waiting time formula:
$$\text{Estimated Wait (minutes)} = \text{Patients Ahead} \times \text{Average Consultation Duration}$$

Reminder Trigger Conditions:
1. **10-Minute Alert**: When `estimatedMinutes <= 10` and `status == 'WAITING'`, trigger an in-app banner and voice reminder: *"कृपया ओपीडी कक्ष के पास प्रतीक्षा करें। आपकी बारी जल्द आने वाली है।"*
2. **Next-in-Line Alert**: When `patientsAhead == 0` (token is `CALLED`), trigger urgent alert: *"टोकन नंबर A-102, कृपया डॉक्टर कक्ष 3 में जाएं।"*
3. **Safety Guard**: Banners always persist visually. TTS will play if the user has engaged with the web page (audio unlocked); manual "Replay Announcement" button is always available.
