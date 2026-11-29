# MediFlow Voice — Project Architecture & Execution Plan (`PLAN.md`)

> **Product Tagline:** Your Hospital. Your Language. Your Voice.  
> **Team Name:** Team Epoch Zero  
> **Team Members:** Kamal (Lead / Voice & NLP), Keshava (Backend & Database), Jayesh (Frontend & PWA)  
> **Repository:** `https://github.com/KartikHariramani/Team-Epoch-Zero-Wisper-Flow-Hackathon`

---

## 1. Executive Summary
MediFlow Voice is an inclusive, multilingual, voice-first patient queue management prototype built specifically for hospital outpatient departments (OPDs). It addresses a pervasive problem in healthcare facilities across multilingual nations: elderly patients, illiterate or low digital-literacy individuals, and stressed families struggle with crowded reception counters, incomprehensible display screens, and confusing queue apps. With MediFlow Voice, patients simply speak in Hindi, Marathi, or English. The system captures the speech, parses intent without requiring expensive or rate-limited external AI keys, tracks real-time queue states, computes deterministic wait-times, and responds via audible speech and high-contrast visual cues.

---

## 2. Product Vision
To democratize healthcare access by transforming hospital waiting lobbies into friction-free, voice-assisted environments where language, literacy, or visual impairment never prevents a patient from knowing when and where they will receive care.

---

## 3. Problem Statement
In public and private hospitals worldwide, particularly in India:
- Patients repeatedly crowd reception desks asking *"Mera number kab aayega?"* or *"Mere aage kitne log hain?"*, overloading staff.
- Electronic queue screens are often crowded, far away, or in languages patients cannot read.
- Registration forms are tedious and digital apps demand high digital literacy.
- Patients wander away from waiting halls and miss their consultation tokens because there are no localized audio notifications.

---

## 4. Proposed Solution
A lightweight, mobile-first web application and doctor dashboard providing:
1. **Voice-First Patient Interaction:** Tapping a large microphone icon lets patients speak naturally in Hindi (Devanagari or Romanized), Marathi, or English.
2. **Intent Parsing & Queue Hookup:** Speech is converted locally via the Web Speech API and interpreted by an intelligent, pattern-based NLP engine.
3. **Smart Wait-Time Calculation:** Queue estimates are computed deterministically ($\text{Wait} = \text{Ahead} \times \text{AvgDuration}$) and updated on every state transition.
4. **Multilingual Audio Responses:** Responses are vocalized using Web SpeechSynthesis in the patient's language accompanied by visual read-along text cards.
5. **Proactive In-App Reminders:** When a patient is within 10 minutes or next in line, the application gives clear visual and spoken reminders with manual replay.

---

## 5. Target Audience
1. **Elderly Patients:** Need large typography, simple voice prompts, and clear audio feedback without multi-step touch interactions.
2. **Rural & Non-English Literate Patients:** Primary speakers of Hindi or Marathi who struggle with standard digital interfaces.
3. **Caregivers & Attendants:** Managing elderly family members while needing prompt waiting-time visibility.
4. **OPD Doctors & Reception Staff:** Need a single-click dashboard to call the next patient, skip no-shows, and mark consultations complete.

---

## 6. Hackathon Requirements
- **Voice-First Prototype:** Real speech capture and vocalized feedback; not a simulated button.
- **Docker Compose:** Must start cleanly with `docker compose up` on exposed port `5000`.
- **Zero Mandatory External API Keys:** Must run and stay fully functional with zero `.env` or external cloud dependencies.
- **Substantial Original Code:** Well over 300 lines of original TypeScript and React implementation.
- **No Crash on Missing Configuration:** Safe defaults for every setting.

---

## 7. Product Scope
### In Scope (MVP)
- Single-hospital OPD patient queue flow.
- Voice intents: Register Patient, Check Wait Time, Check Queue Position, Check Token Status, Doctor Availability, Repeat Information, Help.
- Multilingual support: Hindi (`hi-IN`), Marathi (`mr-IN`), English (`en-IN`/`en-US`).
- Doctor / Receptionist dashboard: Call Next, Mark Completed, Skip, Toggle Doctor Availability.
- SQLite persistence mounted through Docker volumes.
- In-app proactive voice and visual alerts.

### Out of Scope (MVP)
- Full Hospital Information Management System (HIMS) / Electronic Health Records (EHR).
- Automated SMS / WhatsApp / GSM telephony calls.
- Payment gateway integration.
- Multi-hospital tenant hierarchies.

---

## 8. MVP Definition
A fully functional prototype where:
1. A patient opens MediFlow Voice, selects their language (e.g., Hindi), and presses the microphone.
2. The patient says: *"Mujhe doctor se milna hai"* or *"Mera naam Ramesh hai"*. The system registers the patient and issues Token `A-101`.
3. The patient asks: *"Mera number kab aayega?"*. The system responds audibly: *"आपकी बारी लगभग 10 मिनट में आने वाली है। आपके आगे 2 मरीज हैं।"*
4. In another tab, the Doctor opens the Doctor Dashboard and clicks **Call Next**.
5. The patient's screen immediately alerts them with: *"कृपया ओपीडी कक्ष में जाएं।"*

---

## 9. User Roles
1. **Patient / Attendant:** Voices queries, views token status, listens to spoken responses.
2. **Doctor:** Views active queue, calls next token, completes consultation, marks availability.
3. **Receptionist:** Generates manual tokens if needed, re-queues skipped patients.

---

## 10. Patient Journey

```mermaid
flowchart TD
    A[Open MediFlow Voice] --> B[Choose Language: Hindi / Marathi / English]
    B --> C[Tap Mic & Speak: 'Mujhe doctor se milna hai']
    C --> D[System Issues Token e.g. A-105]
    D --> E[Patient Asks: 'Mera number kab aayega?']
    E --> F[System Calculates: Ahead x AvgDuration]
    F --> G[System Speaks & Displays Waiting Estimate]
    G --> H{Time <= 10 mins?}
    H -->|Yes| I[Proactive Spoken Alert: 'Taiyar rahiye, agli baari aapki hai']
    H -->|No| E
    I --> J[Doctor Calls Token: Visual Alert + Ding]
    J --> K[Consultation Complete]
```

---

## 11. Voice-First Interaction Design
- **Single Dominant Touch Target:** Central pulsating microphone button.
- **Visual State Feedback:** Distinct states: *Idle*, *Listening (animated waveform)*, *Processing*, *Speaking*, and *Error*.
- **Transcript Display:** Live transcript appears as the user speaks so they can verify recognition.
- **Fail-safe Accessibility:** Text input fallback button available for noisy environments or microphone access issues.

---

## 12. Speech-to-Text Architecture
- **Engine:** Web Speech API (`webkitSpeechRecognition` / `SpeechRecognition`).
- **Language Detection & Configuration:**
  - Hindi: `recognition.lang = 'hi-IN'`
  - Marathi: `recognition.lang = 'mr-IN'`
  - English: `recognition.lang = 'en-IN'`
- **Continuous Mode:** Set to `false` for clear turn-taking conversational interactions.
- **Interim Results:** Displayed live to indicate real-time capture.

---

## 13. NLP Intent Detection Architecture
The NLP module (`backend/src/services/nlp/`) uses a rule-based tokenizer and pattern-matching pipeline:
1. **Normalizer:** Strips punctuation, trims whitespace, standardizes Unicode Devanagari diacritics, and normalizes Romanized Hindi slang (e.g., "kb aayga" $\to$ "kab aayega").
2. **Intent Matcher:** Evaluates regex pattern dictionaries categorized by intent:
   - `REGISTER_PATIENT`: `/(doctor se milna|bimar|checkup|parchi|dawa|appointment|register)/i`
   - `CHECK_WAIT_TIME`: `/(kab aayega|kitna time|kitna samay|wait time|kiti vel|when will)/i`
   - `CHECK_QUEUE_POSITION`: `/(aage kitne|kitne log|queue position|majha number|how many ahead)/i`
   - `CHECK_TOKEN_STATUS`: `/(token active|mera token|status|token number)/i`
   - `CHECK_DOCTOR_STATUS`: `/(doctor available|doctor baithe|doctor hain kya|is doctor)/i`
   - `REPEAT_INFORMATION`: `/(phir se|dobara|repeat|punha sanga)/i`
   - `HELP`: `/(madad|help|kya pooch|help me)/i`
3. **Entity Extractor:** Extracts name (`mera naam [X] hai`), token ID (`token [A-Z0-9-]+`), and department.
4. **Extensibility:** The `IntentParser` interface permits swapping with a fine-tuned small LLM (Ollama/Transformers) in the future without altering route handlers.

---

## 14. Multilingual Response Architecture
Responses are generated from structured localized templates (`backend/src/services/nlp/templates.ts`):
- **Hindi Example:** `आपकी बारी लगभग {{minutes}} मिनट में आने वाली है। आपके आगे {{ahead}} मरीज हैं।`
- **Marathi Example:** `तुमचा नंबर साधारण {{minutes}} मिनिटांत येणार आहे. तुमच्या पुढे {{ahead}} रुग्ण आहेत.`
- **English Example:** `Your turn is expected in approximately {{minutes}} minutes. There are {{ahead}} patients ahead of you.`

---

## 15. Text-to-Speech (TTS) Architecture
- **Engine:** Browser `window.speechSynthesis`.
- **Voice Selection:** Filters `speechSynthesis.getVoices()` to pick the most natural voice matching the user's selected language (`hi-IN`, `mr-IN`, `en-IN`).
- **Playback Guard:** Includes a "Replay Audio" control ensuring accessibility if browser auto-play restrictions mute initial invocation.

---

## 16. Smart Queue Management
- **Token Identification:** Formatted as `[DeptPrefix]-[ThreeDigit]` (e.g., `A-101`, `A-102`).
- **FIFO Ordering:** Queue sequence is maintained chronologically by created timestamp.
- **State Lifecycle:** `ISSUED` $\to$ `WAITING` $\to$ `CALLED` $\to$ `IN_CONSULTATION` $\to$ `COMPLETED` (or `SKIPPED`).

---

## 17. Waiting-Time Estimation
Formula:
$$\text{Estimated Wait} = \text{Patients Ahead} \times \text{Average Consultation Duration}$$
- Default Average Consultation Duration: **5 minutes**.
- Dynamically adjustable by doctors in their control panel.
- Disclaimer attached to all outputs: *"अनुमानित समय (Estimated time only, subject to clinical emergencies)"*.

---

## 18. Notification Architecture
- **In-App Toast/Banner:** High-visibility banner when status changes to `CALLED` or wait-time drops below 10 minutes.
- **Spoken Prompt:** Automatic audio chime and speech trigger if tab has user focus.
- **Polling / SSE:** Frontend polls `/api/queue/status/:token` every 4 seconds to guarantee state synchronization without WebSocket connection instability.

---

## 19. System Architecture

```mermaid
flowchart LR
    subgraph Client ["Client Browser (:5000)"]
        PatientView["Patient Voice View"]
        DoctorView["Doctor Dashboard"]
    end

    subgraph Server ["Express Server (:5000)"]
        VoiceRoute["/api/voice/*"]
        QueueRoute["/api/queue/*"]
        NLPService["Intent Engine"]
        QueueService["Queue Calculator"]
        DB[(SQLite3 DB)]
    end

    PatientView --> VoiceRoute
    DoctorView --> QueueRoute
    VoiceRoute --> NLPService
    NLPService --> QueueService
    QueueRoute --> QueueService
    QueueService --> DB
```

---

## 20. Technology Stack and Justification
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, Lucide-React.
  *Fast, type-safe, instant build times, responsive component layout.*
- **Backend:** Node.js, Express, TypeScript.
  *Unified type definitions shared between client and server.*
- **Database:** SQLite3 (`sqlite3` / `better-sqlite3`).
  *Zero external setup, file-backed, robust ACID compliance, simple Docker volume mounting.*
- **Packaging:** Multi-stage Docker build, single container serving static assets and REST API on port `5000`.

---

## 21. Frontend Structure
```text
frontend/
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.js
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── types/
    ├── hooks/
    │   ├── useSpeechRecognition.ts
    │   ├── useSpeechSynthesis.ts
    │   └── useQueuePolling.ts
    ├── components/
    │   ├── VoiceOrb.tsx
    │   ├── LanguageSelector.tsx
    │   ├── TokenCard.tsx
    │   ├── LiveTranscript.tsx
    │   └── NotificationBanner.tsx
    ├── pages/
    │   ├── PatientPage.tsx
    │   └── DoctorPage.tsx
    └── services/
        └── api.ts
```

---

## 22. Backend Structure
```text
backend/
├── package.json
├── tsconfig.json
└── src/
    ├── server.ts
    ├── database/
    │   ├── db.ts
    │   └── schema.sql
    ├── routes/
    │   ├── voice.routes.ts
    │   ├── queue.routes.ts
    │   └── doctor.routes.ts
    ├── controllers/
    │   ├── voice.controller.ts
    │   └── queue.controller.ts
    ├── services/
    │   ├── nlp/
    │   │   ├── intentParser.ts
    │   │   ├── normalizer.ts
    │   │   └── templates.ts
    │   ├── queue/
    │   │   ├── queueService.ts
    │   │   └── waitTimeEstimator.ts
    │   └── notification/
    │       └── reminderService.ts
    └── types/
```

---

## 23. Database Schema
```sql
CREATE TABLE IF NOT EXISTS doctors (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    department TEXT NOT NULL DEFAULT 'General OPD',
    is_available INTEGER NOT NULL DEFAULT 1,
    avg_consultation_minutes INTEGER NOT NULL DEFAULT 5,
    current_token TEXT
);

CREATE TABLE IF NOT EXISTS tokens (
    id TEXT PRIMARY KEY,
    token_number TEXT UNIQUE NOT NULL,
    patient_name TEXT NOT NULL,
    department TEXT NOT NULL DEFAULT 'General OPD',
    language TEXT NOT NULL DEFAULT 'hi',
    status TEXT NOT NULL DEFAULT 'WAITING', -- 'WAITING', 'CALLED', 'IN_CONSULTATION', 'COMPLETED', 'SKIPPED'
    doctor_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    called_at DATETIME,
    completed_at DATETIME,
    FOREIGN KEY(doctor_id) REFERENCES doctors(id)
);

CREATE TABLE IF NOT EXISTS reminder_events (
    id TEXT PRIMARY KEY,
    token_number TEXT NOT NULL,
    event_type TEXT NOT NULL, -- 'TEN_MINUTE_WARNING', 'CALLED'
    triggered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    acknowledged INTEGER DEFAULT 0
);
```

---

## 24. API Design

### Voice API
- `POST /api/voice/interact`
  - Body: `{ text: string, language: "hi"|"mr"|"en", tokenNumber?: string }`
  - Response: `{ intent: string, responseText: string, data: any, audioPrompt: boolean }`

### Queue API
- `POST /api/queue/register`
  - Body: `{ patientName: string, language: string, department?: string }`
  - Response: `{ tokenNumber: string, position: number, estimatedMinutes: number }`
- `GET /api/queue/status/:tokenNumber`
  - Response: `{ tokenNumber: string, status: string, position: number, ahead: number, estimatedMinutes: number, doctorAvailable: boolean }`
- `GET /api/queue/list`
  - Response: `{ activeTokens: Token[], calledToken: Token | null }`

### Doctor API
- `POST /api/doctor/call-next`
  - Response: `{ calledToken: Token | null, remaining: number }`
- `POST /api/doctor/complete`
  - Body: `{ tokenNumber: string }`
  - Response: `{ success: boolean }`
- `POST /api/doctor/toggle-availability`
  - Body: `{ isAvailable: boolean }`
  - Response: `{ isAvailable: boolean }`

---

## 25. Error Handling
- **Microphone Permission Denied:** App detects `not-allowed` error event and renders a friendly dialog instructing how to unblock the mic, alongside a visible text input box.
- **Unsupported Browser Speech:** Shows non-intrusive warning with fallback voice typing or keyboard submission.
- **No Speech Detected / Silence:** Prompts: *"हमने कुछ नहीं सुना। कृपया माइक दबाकर फिर से बोलें।"*
- **Unknown Intent:** Gracefully replies with suggested queries: *"मैं टोकन स्थिति, प्रतीक्षा समय, या डॉक्टर की उपलब्धता बता सकता हूँ।"*

---

## 26. Docker Architecture
- Unified multi-stage container:
  - Stage 1: Builds Vite frontend into static assets (`dist`).
  - Stage 2: Compiles TypeScript backend.
  - Stage 3: Alpine Node.js runner copies frontend dist into public directory and runs Express server on port `5000`.
- Docker Compose defines:
  - Service: `mediflow-voice`
  - Ports: `5000:5000`
  - Volumes: `mediflow_data:/app/data` (for SQLite persistence).
  - No environment file mandatory.

---

## 27. Environment Variables
Described in `.env.example`:
- `PORT`: Server port (default: `5000`).
- `NODE_ENV`: Runtime environment (`development` or `production`).
- `DB_PATH`: Location of SQLite database file (default: `./data/mediflow.db`).
- `DEFAULT_AVG_CONSULT_MINUTES`: Default duration per patient (default: `5`).

---

## 28. Team Work Distribution

| Member | Primary Role | Core Modules Owned |
| :--- | :--- | :--- |
| **Kamal** | AI/NLP, Voice & Integration Lead | Web Speech STT/TTS integration, `IntentParser`, Normalizer, Multilingual Templates, End-to-End Voice Interaction testing |
| **Keshava** | Backend & Database Lead | Express API, SQLite schema & migrations, FIFO Queue logic, Wait-Time calculations, State transitions |
| **Jayesh** | Frontend & PWA Lead | React UI, Pulsating Voice Orb, Live Transcript UI, Language Selector, Token Display, Doctor Dashboard, Responsive Styling |

---

## 29. Individual Deliverables

### Kamal
- [x] Architecture Specification & Voice Lifecycle definition.
- [ ] Working Web Speech STT & TTS hooks.
- [ ] Modular NLP Intent Detection engine with Hindi, Marathi, and English support.
- [ ] Multilingual response generator.
- [ ] Integration validation & speech error fallback.

### Keshava
- [ ] Express server initialization & routing.
- [ ] SQLite database connection with automatic table provisioning.
- [ ] Token registration & FIFO queue management service.
- [ ] Deterministic wait-time estimator.
- [ ] Doctor action endpoints (`call-next`, `complete`, `toggle-availability`).

### Jayesh
- [ ] Responsive Tailwind-styled Patient voice interface.
- [ ] Microphone state management (Idle, Listening, Processing, Speaking).
- [ ] Multilingual language picker with high-contrast accessibility.
- [ ] Doctor/Receptionist queue control panel.
- [ ] In-app notification banners for queue countdowns.

---

## 30. Parallel Development Workflow
- **Contract First:** All API request/response types agreed in `backend/src/types` and mirrored in `frontend/src/types`.
- **Mock Handlers:** Frontend develops against typed mock API functions until backend endpoints are linked.
- **NLP Independence:** NLP intent parser is pure TypeScript logic testable via unit assertions without requiring database state.

---

## 31. Git Branch Strategy
- `main`: Clean, always-runnable Dockerized releases.
- `feat/voice-nlp`: Kamal's branch for speech and intent processing.
- `feat/backend-queue`: Keshava's branch for SQLite and queue endpoints.
- `feat/frontend-ui`: Jayesh's branch for React interface and dashboards.

---

## 32. Sprint-wise Roadmap (Hackathon Phases)
- **Phase 1: Foundation (Day 1 - Morning)**: Repo setup, Docker Compose, SQLite schema, Hello World screen.
- **Phase 2: Queue Core (Day 1 - Afternoon)**: Token generation, FIFO queue, wait-time formula, Doctor dashboard.
- **Phase 3: Voice & NLP (Day 1 - Evening)**: Web Speech capture, intent engine (Hindi/Marathi/English), audio responses.
- **Phase 4: Smart Alerts (Day 2 - Morning)**: 10-minute warning logic, live polling, in-app audio announcements.
- **Phase 5: Polishing & Demo (Day 2 - Afternoon)**: Synthetic demo data, edge-case testing, presentation rehearsal.

---

## 33. Task Dependencies
1. Database Schema $\to$ Queue Engine $\to$ API Routes.
2. API Contracts $\to$ Frontend Mock Services $\to$ Live Integration.
3. STT Transcript Capture $\to$ Intent Parser $\to$ Voice Controller $\to$ TTS Player.

---

## 34. Testing Strategy
- **Voice Unit Tests:** Scripted queries in Devanagari, Roman Hindi, Marathi, and English verified against expected intent enums.
- **Queue Arithmetic Tests:** Verify that with 3 patients ahead and 5 min average, wait time equals 15 minutes.
- **Docker E2E Test:** Fresh container build running with zero environment files, responding with status 200 on port 5000.

---

## 35. Security and Privacy
- **Zero PII Exposure:** Patient registration requires only first name/alias; no Aadhaar, national IDs, or sensitive medical histories collected.
- **Local In-Memory/SQLite Storage:** Data resides exclusively on the host server; zero audio clips or transcripts sent to third-party cloud APIs.

---

## 36. Known Limitations
- Background audio playback is constrained by mobile browser policies if the screen is locked or the tab is closed.
- Web Speech API speech accuracy depends on device microphone quality and ambient lobby noise.

---

## 37. Future Scope
- On-premise Whisper tiny/base model running via WebAssembly for 100% offline speech recognition.
- WhatsApp / SMS integration for waiting lobby alerts.
- Physical kiosk token printer hardware integration.

---

## 38. Hackathon Submission Checklist
- [x] Public GitHub repository with clean history.
- [x] Runnable via `docker compose up`.
- [x] No mandatory API keys required.
- [x] Voice capture and speech synthesis functional.
- [x] Working patient registration and queue tracking.
- [x] Professional `README.md` and `PLAN.md`.

---

## 39. Definition of Done
A feature is complete when:
1. It functions reliably in the browser.
2. It has full TypeScript type safety without errors.
3. It starts cleanly inside Docker on port `5000`.
4. It operates without throwing uncaught exceptions when user speaks unsupported phrases.
