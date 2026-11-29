# MediFlow Voice — Work Distribution & Git Collaboration Workflow (`WORK_DISTRIBUTION.md`)

> **Product Tagline:** Your Hospital. Your Language. Your Voice.  
> **Team Name:** Team Epoch Zero  
> **Team Members:** Kamal (Lead / Voice & NLP), Keshava (Backend & Database), Jayesh (Frontend & PWA)  
> **Repository:** `https://github.com/KartikHariramani/Team-Epoch-Zero-Wisper-Flow-Hackathon`  
> **Document Purpose:** Complete operational blueprint defining technical ownership, Git branch strategy, parallel development workflows, conflict prevention rules, API contracts, and integration criteria for Team Epoch Zero.

---

## 1. Project Overview & Architecture Blueprint
MediFlow Voice is an inclusive, multilingual, voice-first patient queue management prototype designed for hospital outpatient departments (OPDs). It addresses a pervasive problem in healthcare facilities across multilingual nations: elderly patients, illiterate or low digital-literacy individuals, and stressed families struggle with crowded reception counters, incomprehensible display screens, and confusing queue apps.

### Core Architectural Principle
**100% self-contained, zero mandatory external API keys, runnable out-of-the-box via Docker Compose (`docker compose up`) and local Node/Vite runtimes, backed by persistent file-based relational storage.**

The system consists of three distinct modules running seamlessly together:
1. **Frontend Client (Jayesh):** React 18, Vite, TypeScript, Tailwind CSS, Lucide icons, accessible high-contrast UI, responsive mobile-first views for patients and doctors.
2. **Backend & Queue Core (Keshava):** Node.js, Express, TypeScript, persistent database engine, FIFO token management, deterministic wait-time calculation ($\text{Wait} = \text{Ahead} \times \text{AvgDuration}$), and reminder event dispatcher.
3. **Voice Intelligence & NLP Layer (Kamal):** Web Speech API capture (`webkitSpeechRecognition`), modular rule-based intent parsing (supporting Hindi, Marathi, and English), localized template synthesis, and audible Web SpeechSynthesis vocalization with visual read-along cards.

---

## 2. Team Introduction & Core Responsibilities

```mermaid
flowchart TD
    subgraph TeamEpochZero ["Team Epoch Zero"]
        Kamal["Kamal<br/>AI, NLP, Voice & Integration Lead"]
        Keshava["Keshava<br/>Backend, Database & Queue Lead"]
        Jayesh["Jayesh<br/>Frontend, UI/UX & PWA Lead"]
    end

    subgraph Modules ["Technical Ownership"]
        VoiceModule["Voice Intelligence & NLP Layer<br/>(STT, Tokenizer, Regex NLP, TTS, Localized Templates)"]
        BackendModule["Backend Core & Queue Engine<br/>(Express API, SQLite/JSON DB, FIFO Queue, Wait Calc)"]
        FrontendModule["Client Application & PWA<br/>(Patient UI, Doctor Cabin, Voice Orb, Toasts, Responsive Layout)"]
    end

    Kamal --> VoiceModule
    Keshava --> BackendModule
    Jayesh --> FrontendModule
```

---

## 3. Individual Roles & Detailed Responsibility Breakdown

### Member 1: KAMAL
**Role:** AI, NLP, Voice Assistant & Integration Lead  
**Feature Branch:** `feature/voice-nlp-kamal`

Kamal owns the complete conversational intelligence lifecycle from microphone capture to semantic understanding and spoken response generation.

#### Detailed Responsibilities:
1. **Speech Processing & Web Speech Integration:**
   - Configure browser `SpeechRecognition` / `webkitSpeechRecognition` with dynamic locale bindings: `hi-IN` (Hindi), `mr-IN` (Marathi), and `en-IN` (English).
   - Manage speech recognition states: *Idle*, *Listening*, *Processing*, *Interim Transcript*, *Final Transcript*, and *Error*.
   - Handle speech capture failures: `not-allowed` (mic permission denied), `no-speech` (silence timeout), `network` error, and browser incompatibility.
2. **NLP Engine & Intent Detection:**
   - Maintain the text normalization pipeline (`normalizeSpeechText`): strip punctuation, normalize whitespace, standardize Devanagari diacritics, and map Romanized phonetic Hindi slang (e.g., *"kb aayga"* $\to$ *"kab aayega"*).
   - Implement regex pattern matchers for the 7 mandatory intents:
     - `REGISTER_PATIENT`: *"Mujhe doctor se milna hai"*, *"Parchi banwani hai"*, *"New patient"*
     - `CHECK_WAIT_TIME`: *"Mera number kab aayega?"*, *"Kitna time lagega?"*, *"Kiti vel lagel?"*
     - `CHECK_QUEUE_POSITION`: *"Mere aage kitne log hain?"*, *"Majha number kiti aahe?"*
     - `CHECK_TOKEN_STATUS`: *"Mera token active hai?"*, *"Token number A-102"*
     - `CHECK_DOCTOR_STATUS`: *"Doctor available hain kya?"*, *"Doctor baithe hain?"*
     - `REPEAT_INFORMATION`: *"Phir se bataiye"*, *"Punha sanga"*, *"Repeat please"*
     - `HELP`: *"Main kya pooch sakta hoon?"*, *"Help me"*, *"Madad chahiye"*
   - Extract entities: Patient name (*"Mera naam Ramesh hai"*), Token ID (*"A-102"*), and target OPD department.
   - Handle unknown queries gracefully with helpful multilingual suggestions.
3. **Response Generation & Text-to-Speech (TTS):**
   - Author and maintain localized response templates for Hindi, Marathi, and English in `backend/src/services/nlp/templates.ts`.
   - Implement browser `speechSynthesis` integration with voice selection (`hi-IN`, `mr-IN`, `en-IN`), rate adjustments, and anti-cut-off buffer management.
   - Guarantee visual read-along text cards accompany all spoken responses for noisy OPD lobbies.
4. **End-to-End Voice Integration:**
   - Connect client voice interactions to `POST /api/voice/interact`.
   - Lead cross-module integration tests and verify that responses reflect live queue data.

#### Kamal's Deliverables:
- [ ] Production-hardened `intentParser.ts` supporting Devanagari, Marathi, Roman Hindi, and English variations.
- [ ] Speech-to-text hook (`useSpeechRecognition.ts`) with robust microphone permission error handling.
- [ ] Text-to-speech controller (`useSpeechSynthesis.ts`) with language matching and replay functions.
- [ ] Voice assistant orchestrator connecting microphone input $\to$ backend NLP $\to$ queue data $\to$ vocalized reply.
- [ ] Unit test assertions for 25+ real-world patient query transcripts.

---

### Member 2: KESHAVA
**Role:** Backend, Database & Queue Management Lead  
**Feature Branch:** `feature/backend-queue-keshava`

Keshava owns the server architecture, persistent database layer, patient registration flow, queue state machine, deterministic waiting-time calculation, and reminder event generation.

#### Detailed Responsibilities:
1. **Server Architecture & REST API:**
   - Maintain Express server routing, CORS, request parsing, JSON schema validation, and health diagnostics (`GET /api/health`).
   - Implement clean controller-service separation under `backend/src/controllers` and `backend/src/services`.
2. **Database Persistence & Schema Management:**
   - Maintain persistent database file at `DB_PATH` (`/app/data/mediflow.db` or `mediflow.json`) mounted via Docker volumes.
   - Manage schema entities:
     - `tokens`: `id`, `tokenNumber`, `patientName`, `department`, `language`, `status` (`WAITING`, `CALLED`, `IN_CONSULTATION`, `COMPLETED`, `SKIPPED`), `doctorId`, `createdAt`, `calledAt`, `completedAt`.
     - `doctors`: `id`, `name`, `department`, `isAvailable`, `avgConsultationMinutes`, `currentToken`.
     - `reminder_events`: `id`, `tokenNumber`, `eventType`, `triggeredAt`, `acknowledged`.
   - Ensure clean database initialization with synthetic demo data if database is empty.
3. **Patient & Token Management:**
   - Token generation following standard hospital format `A-101`, `A-102`, etc.
   - Endpoint `POST /api/queue/register` to register patients via voice or UI.
   - Endpoint `GET /api/queue/status/:tokenNumber?` to retrieve real-time position and queue stats.
4. **Queue State Engine & Waiting-Time Estimation:**
   - Implement strict FIFO ordering for waiting tokens based on arrival timestamp.
   - Implement deterministic wait-time calculation:
     $$\text{Estimated Wait (minutes)} = \text{Patients Ahead} \times \text{Average Consultation Duration}$$
   - Dynamic consultation duration adjustment per doctor (default: 5 minutes).
   - State transition endpoints for doctors: `POST /api/doctor/call-next`, `POST /api/doctor/complete`, `POST /api/doctor/toggle-availability`.
5. **Smart Notification & Reminder Backend:**
   - Trigger reminder event when a patient's estimated wait drops to $\le 10$ minutes (`TEN_MINUTE_WARNING`).
   - Trigger immediate arrival event when a token is `CALLED` by a doctor.
   - Prevent duplicate reminder spam through event deduplication.

#### Keshava's Deliverables:
- [ ] Express API routes for queue management, patient registration, and doctor cabin controls.
- [ ] Robust file-backed database layer persisting data across server and container restarts.
- [ ] FIFO queue service and deterministic wait-time estimator.
- [ ] Doctor state transition actions (`call-next`, `complete`, `toggle-availability`).
- [ ] Notification event evaluation engine detecting 10-minute thresholds and call alerts.

---

### Member 3: JAYESH
**Role:** Frontend, UI/UX & PWA Lead  
**Feature Branch:** `feature/frontend-pwa-jayesh`

Jayesh owns the entire user-facing interface, visual accessibility, responsive design, audio state animations, doctor cabin controls, and progressive web application (PWA) capabilities.

#### Detailed Responsibilities:
1. **Patient Dashboard & Visual Layout:**
   - Design high-contrast, accessible layout optimized for elderly patients and mobile touchscreens.
   - Top navigation: Hospital branding, Patient View vs. Doctor Cabin tab switcher, and Language selector (`हिन्दी`, `मराठी`, `English`).
   - Status display cards: Active Token Number, Patients Ahead, Estimated Waiting Time (with *"अनुमानित समय"* disclaimer).
2. **Voice Interface & State Visualization:**
   - Implement the central pulsating Voice Orb button with clear visual states:
     - **Idle:** Sky blue with microphone icon and *"Tap & Speak"* prompt.
     - **Listening:** Crimson red with pulsating ping animation and *"Listening..."* label.
     - **Processing:** Amber spinner with *"Understanding..."* label.
     - **Speaking:** Emerald green with audio wave visualizer.
   - Live speech transcript display (*"You said: '...' "*).
   - Spoken feedback card with one-click **"Replay Announcement"** button.
   - Accessible text-input fallback for loud hospital environments or denied microphone permissions.
3. **Doctor / Receptionist Cabin View:**
   - OPD Consultation desk view displaying the assigned doctor and duty toggle.
   - Single-click **"Call Next Patient"** action button.
   - Real-time queue list displaying all tokens, patient names, language preferences, and state badges (`WAITING`, `CALLED`, `COMPLETED`).
4. **In-App Proactive Notifications & Banners:**
   - Prominent, pulsating emerald banner when token status is `CALLED` (*"आपकी बारी आ गई है! तुरंत कक्ष 1 में जाएं"*).
   - Amber alert banner when estimated wait drops to $\le 10$ minutes.
5. **PWA & Mobile Responsiveness:**
   - Mobile-first responsive layout (tested on 360px mobile viewports up to 4K displays).
   - Web App Manifest (`manifest.json`) and service worker configuration for home screen installation.

#### Jayesh's Deliverables:
- [ ] Fully responsive React + Tailwind CSS client interface.
- [ ] Animated Voice Orb component with accessible visual feedback states.
- [ ] Doctor Dashboard interface with real-time queue overview and call-next controls.
- [ ] Notification banners for countdowns and call announcements with manual audio replay.
- [ ] PWA manifest and mobile touch optimization.

---

## 4. File & Folder Ownership Matrix

To eliminate merge conflicts during simultaneous hackathon development, every file and folder has a designated primary owner.

```text
Team-Epoch-Zero-Wisper-Flow-Hackathon/
│
├── .dockerignore                           [SHARED: Requires Team Agreement]
├── .env.example                            [SHARED: Keshava Leads, Team Agrees]
├── .gitignore                              [SHARED: Requires Team Agreement]
├── Dockerfile                              [SHARED: Keshava Leads, Team Reviews]
├── docker-compose.yml                      [SHARED: Keshava Leads, Team Reviews]
├── PLAN.md                                 [SHARED: Maintained by Kamal / Team]
├── README.md                               [SHARED: Maintained by Kamal / Team]
├── WORK_DISTRIBUTION.md                    [SHARED: Operational Reference]
│
├── docs/                                   [SHARED]
│   └── ARCHITECTURE.md                     [Kamal Leads]
│
├── backend/                                [KESHAVA OWNS BACKEND CORE, KAMAL OWNS NLP]
│   ├── package.json                        [Keshava]
│   ├── tsconfig.json                       [Keshava]
│   └── src/
│       ├── server.ts                       [Keshava owns, coordinates with Kamal]
│       ├── types/
│       │   └── index.ts                    [SHARED CONTRACT: Kamal + Keshava + Jayesh]
│       ├── database/                       [KESHAVA OWNS]
│       │   └── db.ts                       [Keshava]
│       ├── services/
│       │   ├── queue/                      [KESHAVA OWNS]
│       │   │   ├── queueService.ts         [Keshava]
│       │   │   └── waitTimeEstimator.ts    [Keshava]
│       │   ├── notification/               [KESHAVA OWNS]
│       │   │   └── reminderService.ts      [Keshava]
│       │   └── nlp/                        [KAMAL OWNS]
│       │       ├── intentParser.ts         [Kamal]
│       │       ├── normalizer.ts           [Kamal]
│       │       └── templates.ts            [Kamal]
│       ├── routes/                         [KESHAVA OWNS]
│       └── controllers/                    [KESHAVA OWNS]
│
└── frontend/                               [JAYESH OWNS FRONTEND CORE, KAMAL OWNS AUDIO]
    ├── package.json                        [Jayesh]
    ├── vite.config.ts                      [Jayesh]
    ├── tailwind.config.js                  [Jayesh]
    ├── postcss.config.js                   [Jayesh]
    ├── tsconfig.json                       [Jayesh]
    ├── index.html                          [Jayesh]
    └── src/
        ├── index.css                       [Jayesh]
        ├── main.tsx                        [Jayesh]
        ├── App.tsx                         [Jayesh owns layout; Kamal integrates hooks]
        ├── types/
        │   └── index.ts                    [SHARED CONTRACT: Mirrored from Backend]
        ├── hooks/                          [KAMAL OWNS AUDIO HOOKS]
        │   ├── useSpeechRecognition.ts     [Kamal]
        │   ├── useSpeechSynthesis.ts       [Kamal]
        │   └── useQueuePolling.ts          [Jayesh]
        ├── components/                     [JAYESH OWNS]
        │   ├── VoiceOrb.tsx                [Jayesh]
        │   ├── TokenCard.tsx               [Jayesh]
        │   ├── DoctorDashboard.tsx         [Jayesh]
        │   ├── NotificationBanner.tsx      [Jayesh]
        │   └── LanguageSelector.tsx        [Jayesh]
        └── services/
            └── api.ts                      [Jayesh & Kamal coordinate with Keshava]
```

### File Permission Rules

| Category | Definition | Rule |
| :--- | :--- | :--- |
| **Independent Files** | Modules owned exclusively by one member (e.g. `intentParser.ts` for Kamal, `db.ts` for Keshava, `VoiceOrb.tsx` for Jayesh). | The designated owner may modify, commit, and push without prior review. |
| **Coordinated Files** | Integration touchpoints (e.g. `backend/src/server.ts`, `frontend/src/App.tsx`, `api.ts`). | Primary owner makes edits; secondary owner coordinates before committing. |
| **Locked Shared Contracts** | Root configurations (`docker-compose.yml`, `Dockerfile`, `.env.example`, `types/index.ts`). | **Zero uncoordinated edits.** Changes must be proposed, agreed upon in team chat, and verified locally before merging. |

---

## 5. Git & GitHub Collaboration Strategy

To guarantee stability, zero code overwrites, and a runnable master branch at all times, Team Epoch Zero strictly adheres to trunk-based branch workflows.

```mermaid
gitGraph
    commit id: "Initial Foundation"
    branch feature/voice-nlp-kamal
    branch feature/backend-queue-keshava
    branch feature/frontend-pwa-jayesh
    
    checkout feature/backend-queue-keshava
    commit id: "feat: database & queue engine"
    
    checkout feature/voice-nlp-kamal
    commit id: "feat: intent parser & templates"
    
    checkout feature/frontend-pwa-jayesh
    commit id: "feat: voice UI & doctor dashboard"
    
    checkout master
    merge feature/backend-queue-keshava id: "PR #1: Backend Queue"
    
    checkout feature/voice-nlp-kamal
    merge master id: "sync master"
    commit id: "feat: connect voice to queue"
    
    checkout master
    merge feature/voice-nlp-kamal id: "PR #2: Voice NLP"
    
    checkout feature/frontend-pwa-jayesh
    merge master id: "sync master"
    commit id: "feat: connect UI to live APIs"
    
    checkout master
    merge feature/frontend-pwa-jayesh id: "PR #3: Frontend Integration"
    commit id: "Release: MediFlow Voice MVP"
```

### Branch Rules
1. **`master` (or `main`):**
   - Must remain **production-ready and runnable** via `docker compose up` at every single commit.
   - Direct pushes to `master` are strictly forbidden.
   - Code enters `master` exclusively via reviewed Pull Requests (PRs).
2. **Dedicated Feature Branches:**
   - Kamal: `feature/voice-nlp-kamal`
   - Keshava: `feature/backend-queue-keshava`
   - Jayesh: `feature/frontend-pwa-jayesh`

---

## 6. Exact Git Commands for Team Members

### Step-by-Step Daily Workflow

#### Member 1: Kamal (Voice & NLP)
```bash
# 1. Fetch latest changes from remote
git checkout master
git pull origin master

# 2. Switch to feature branch (create if first time)
git checkout -B feature/voice-nlp-kamal

# 3. Work on NLP & Speech modules (e.g., intentParser.ts, templates.ts)
# ... write code ...

# 4. Check status & stage changed files
git status
git add backend/src/services/nlp/ frontend/src/hooks/useSpeechRecognition.ts

# 5. Commit with semantic message
git commit -m "feat(nlp): expand Hindi and Marathi intent regex patterns"

# 6. Rebase or merge master to stay up to date before pushing
git fetch origin master
git merge origin/master

# 7. Push to GitHub
git push -u origin feature/voice-nlp-kamal
```

#### Member 2: Keshava (Backend & Database)
```bash
# 1. Fetch latest changes from remote
git checkout master
git pull origin master

# 2. Switch to feature branch (create if first time)
git checkout -B feature/backend-queue-keshava

# 3. Work on Queue & DB modules (e.g., queueService.ts, db.ts)
# ... write code ...

# 4. Check status & stage changed files
git status
git add backend/src/database/ backend/src/services/queue/ backend/src/server.ts

# 5. Commit with semantic message
git commit -m "feat(queue): implement deterministic wait-time estimator and call-next logic"

# 6. Rebase or merge master to stay up to date
git fetch origin master
git merge origin/master

# 7. Push to GitHub
git push -u origin feature/backend-queue-keshava
```

#### Member 3: Jayesh (Frontend & PWA)
```bash
# 1. Fetch latest changes from remote
git checkout master
git pull origin master

# 2. Switch to feature branch (create if first time)
git checkout -B feature/frontend-pwa-jayesh

# 3. Work on UI components & responsive views (e.g., App.tsx, VoiceOrb.tsx)
# ... write code ...

# 4. Check status & stage changed files
git status
git add frontend/src/components/ frontend/src/App.tsx frontend/src/index.css

# 5. Commit with semantic message
git commit -m "feat(ui): add pulsating voice orb animations and doctor cabin controls"

# 6. Rebase or merge master to stay up to date
git fetch origin master
git merge origin/master

# 7. Push to GitHub
git push -u origin feature/frontend-pwa-jayesh
```

---

## 7. Pull Request (PR) Workflow & Review Criteria

Every integration into `master` must follow this 5-step review procedure:

1. **Self-Review:** The author verifies that no unrelated files (such as `.env`, debug logs, or `node_modules`) are staged.
2. **Local Smoke Test:** The author runs `npm run build` or `docker compose up` to ensure zero compilation or startup errors.
3. **Open PR:** Title must follow semantic commit convention:
   - `feat(nlp): integrate Web Speech recognition with Marathi and Hindi support`
   - `feat(queue): add FIFO token generation and 10-minute warning logic`
   - `feat(ui): add responsive mobile patient view and audio replay banner`
4. **Peer Review:** At least one other team member must review the PR diff before merge.
5. **Merge Method:** Use **"Squash and Merge"** or standard **Merge Commit** to maintain a clean linear commit history on `master`.

---

## 8. Merge Conflict Prevention & Resolution Rules

### The Golden Prevention Rules
1. **Stay in Your Lane:** Never edit files outside your assigned ownership matrix without explicit coordination.
2. **Pull Master Frequently:** Run `git fetch origin master && git merge origin/master` at least twice a day to ingest upstream changes early.
3. **Small, Atomic Commits:** Commit one logical change at a time rather than giant end-of-day commits.
4. **Do Not Reformat Others' Code:** Avoid mass auto-formatting on shared files like `App.tsx` or `server.ts`.
5. **Never Force Push (`git push -f`):** Never rewrite history on shared remote branches.

### If a Conflict Occurs:
```bash
# Example: Conflict while merging origin/master into feature branch
git merge origin/master
# Output: CONFLICT (content): Merge conflict in backend/src/server.ts

# 1. Open the conflicted file
# 2. Inspect the conflict markers:
#    <<<<<<< HEAD (Your changes)
#    =======
#    >>>>>>> origin/master (Incoming changes)

# 3. Coordinate directly with the author of the conflicting commit
# 4. Manually resolve and save the file
# 5. Stage the resolved file and commit:
git add backend/src/server.ts
git commit -m "fix(merge): resolve conflict between voice routes and queue routes in server.ts"
git push origin <your-feature-branch>
```

---

## 9. API Integration Agreement & Shared Contracts

To allow Kamal, Keshava, and Jayesh to work completely in parallel without waiting for backend deployments, all interfaces are strictly locked as TypeScript contracts.

### Canonical Type Definitions (`shared/types` & `backend/src/types/index.ts`)

```typescript
export type SupportedLanguage = 'hi' | 'mr' | 'en';

export type TokenStatus = 'WAITING' | 'CALLED' | 'IN_CONSULTATION' | 'COMPLETED' | 'SKIPPED';

export interface Token {
  id: string;
  tokenNumber: string;
  patientName: string;
  department: string;
  language: SupportedLanguage;
  status: TokenStatus;
  doctorId?: string;
  createdAt: string;
  calledAt?: string;
  completedAt?: string;
}

export type IntentType =
  | 'REGISTER_PATIENT'
  | 'CHECK_WAIT_TIME'
  | 'CHECK_QUEUE_POSITION'
  | 'CHECK_TOKEN_STATUS'
  | 'CHECK_DOCTOR_STATUS'
  | 'REPEAT_INFORMATION'
  | 'HELP'
  | 'UNKNOWN';

export interface VoiceInteractionRequest {
  text: string;
  language: SupportedLanguage;
  tokenNumber?: string;
}

export interface VoiceInteractionResponse {
  intent: IntentType;
  responseText: string;
  audioPrompt: boolean;
  data?: {
    token?: Token;
    queueStatus?: QueueStatusResponse;
    doctor?: any;
  };
}

export interface QueueStatusResponse {
  token: Token | null;
  tokenNumber: string | null;
  status: string;
  position: number;
  ahead: number;
  estimatedMinutes: number;
  isDoctorAvailable: boolean;
  doctorName: string;
  activeQueueCount: number;
  calledToken: Token | null;
}
```

### End-to-End Voice Interaction Contract

```mermaid
sequenceDiagram
    autonumber
    actor Patient
    participant Frontend as Frontend (Jayesh)
    participant VoiceModule as Voice / NLP (Kamal)
    participant QueueEngine as Queue & DB (Keshava)

    Patient->>Frontend: Taps Voice Orb & Speaks
    Frontend->>VoiceModule: Captures speech via Web Speech API
    VoiceModule->>VoiceModule: Produces transcript ("Mera number kab aayega?")
    Frontend->>VoiceModule: POST /api/voice/interact { text, language: "hi", tokenNumber: "A-102" }
    VoiceModule->>VoiceModule: parseIntent() -> CHECK_WAIT_TIME
    VoiceModule->>QueueEngine: getQueueStatus("A-102")
    QueueEngine-->>VoiceModule: { ahead: 1, estimatedMinutes: 5, doctor: "Dr. Sharma" }
    VoiceModule->>VoiceModule: getLocalizedResponse('CHECK_WAIT_TIME', 'hi', data)
    VoiceModule-->>Frontend: { intent, responseText: "आपकी बारी लगभग 5 मिनट में आने वाली है।", audioPrompt: true }
    Frontend->>Frontend: Vocalizes via speechSynthesis + renders live visual cards
```

---

## 10. Phase-Wise Roadmap & Task Dependency Matrix

```mermaid
flowchart TD
    subgraph Phase1 ["Phase 1: Foundation (Day 1 Morning)"]
        F1["Repo & Docker Setup<br/>(Completed)"]
        F2["Base Express & SQLite<br/>(Keshava)"]
        F3["Base React & Voice Orb<br/>(Jayesh)"]
        F4["Regex NLP & Templates Skeleton<br/>(Kamal)"]
    end

    subgraph Phase2 ["Phase 2: Independent Core Features (Day 1 Afternoon)"]
        C1["Token Generation & FIFO Queue<br/>(Keshava)"]
        C2["Deterministic Wait-Time Calc<br/>(Keshava)"]
        C3["Multilingual NLP Matcher<br/>(Kamal)"]
        C4["Web Speech STT & TTS Hooks<br/>(Kamal)"]
        C5["Patient View & Doctor Cabin UI<br/>(Jayesh)"]
        C6["Language Selector & Banners<br/>(Jayesh)"]
    end

    subgraph Phase3 ["Phase 3: Integration (Day 1 Evening)"]
        I1["Link Voice Orb to /api/voice/interact<br/>(Kamal + Jayesh)"]
        I2["Link Doctor Cabin to /api/doctor/*<br/>(Keshava + Jayesh)"]
        I3["End-to-End Multilingual Verification<br/>(All Members)"]
    end

    subgraph Phase4 ["Phase 4: Smart Reminders (Day 2 Morning)"]
        R1["10-Minute Warning Logic<br/>(Keshava)"]
        R2["In-App Alert Banners & Audio Ding<br/>(Jayesh)"]
        R3["Proactive Hindi/Marathi Voice Reminders<br/>(Kamal)"]
    end

    subgraph Phase5 ["Phase 5: Polish & Final Submission (Day 2 Afternoon)"]
        S1["Docker Build Verification<br/>(Keshava)"]
        S2["Edge Case Testing & Error Fallbacks<br/>(Kamal)"]
        S3["Demo Walkthrough Preparation<br/>(All Members)"]
    end

    F1 --> F2 & F3 & F4
    F2 --> C1 & C2
    F4 --> C3 & C4
    F3 --> C5 & C6
    C1 & C2 & C3 & C4 & C5 & C6 --> I1 & I2 --> I3
    I3 --> R1 & R2 & R3
    R1 & R2 & R3 --> S1 & S2 & S3
```

---

## 11. Daily Collaboration & Standup Process

To maintain continuous momentum during the hackathon, Team Epoch Zero follows a lightweight 3-part synchronization schedule:

### 1. Morning Sync (10 Minutes)
Each member answers:
1. What did I complete yesterday?
2. What specific module/branch am I working on today?
3. Are there any blocking dependencies on other members?

### 2. Midday Integration Checkpoint (15 Minutes)
- Review active PRs targeting `master`.
- Perform test merge into `master` and verify `docker compose up` stays functional.
- Validate that API contracts remain aligned.

### 3. Evening Wrap-Up & Demo Check (15 Minutes)
- Ensure all working feature code is pushed to GitHub.
- Run through one live end-to-end voice test (*Speak $\to$ Issue Token $\to$ Call Next $\to$ Announcement*).
- Confirm zero lingering blockers for the next day.

---

## 12. Testing Ownership & Quality Assurance

| Testing Domain | Primary Owner | Specific Test Scenarios |
| :--- | :--- | :--- |
| **Speech Recognition (STT)** | **Kamal** | Microphone allowed; permission denied; silence timeout; noisy speech; switching between Hindi, Marathi, and English. |
| **NLP Accuracy** | **Kamal** | 25 standard colloquial phrases in Devanagari, Marathi script, and Romanized Hindi; unknown intent fallback behavior. |
| **Text-to-Speech (TTS)** | **Kamal** | Audio playback with native voices; fallback when voices are uninstalled; manual audio replay button function. |
| **Queue & Database** | **Keshava** | FIFO order preservation; duplicate registration handling; persistence across container restart; doctor availability toggling. |
| **Wait-Time Arithmetic** | **Keshava** | Formula validation: Verify $\text{Wait} = \text{Ahead} \times \text{AvgDuration}$; ensure wait-time never drops below 2 mins while in queue. |
| **UI & Accessibility** | **Jayesh** | Responsive testing across mobile (360px), tablet, and desktop; high contrast visibility; button touch target accessibility. |
| **Doctor Cabin Controls** | **Jayesh** | "Call Next Patient" state update; active queue list refresh; doctor duty status badge toggling. |
| **Container & Startup** | **All Three** | `docker compose up` clean build; runs without `.env`; health check responds with HTTP 200 on port 5000. |

---

## 13. Documentation & Change Management

All team members share responsibility for keeping documentation synchronized with the actual codebase:

1. **`README.md`:** Must accurately reflect the verified port (`5000`), supported languages, features status labels (`Implemented`, `In Progress`, `Planned`), and instructions for judges.
2. **`PLAN.md`:** The comprehensive 39-section technical reference must be updated if architectural designs evolve.
3. **`.env.example`:** Every environment variable used in code must be documented with safe default placeholder values. Real secrets must never be committed.
4. **`WORK_DISTRIBUTION.md`:** This operational contract governs all branch names, ownership areas, and integration timelines.

---

## 14. Definition of Done (DoD)

A task or feature branch is considered **Done** and eligible for merging into `master` only when:
- [x] Code is strictly written in TypeScript with zero compiler errors (`npm run build` succeeds).
- [x] No `console.log` debug spam or hardcoded secrets exist in the source code.
- [x] Feature works without requiring external API keys or cloud subscriptions.
- [x] The application starts cleanly in Docker via `docker compose up`.
- [x] Handled edge cases: handles unexpected input without crashing or showing blank screens.
- [x] Peer-reviewed and approved by at least one other team member.

---

## 15. Final Team Integration Checklist

Before declaring the MediFlow Voice prototype ready for final hackathon evaluation, all three team members must collectively verify:

- [ ] **Voice Registration Test:** Press the mic in Hindi and say *"Mujhe doctor se milna hai"*. Verify that Token `A-103` is created and the assistant speaks the confirmation.
- [ ] **Wait-Time Voice Test:** Press the mic and say *"Mera number kab aayega?"*. Verify that the assistant calculates and speaks the correct minutes based on actual queue count.
- [ ] **Marathi Language Test:** Switch language to Marathi (`मराठी`), press the mic and say *"माझा नंबर कधी येईल?"*. Verify accurate Marathi NLP parsing and spoken Marathi response.
- [ ] **Doctor Cabin State Transition:** Switch to Doctor view, click *"Call Next Patient"*. Verify the token status updates to `CALLED`.
- [ ] **Proactive Notification Test:** Verify that the patient view displays the prominent alert banner and vocalizes arrival when their token is called.
- [ ] **Docker Zero-Config Verification:** Clone a fresh copy into a clean folder, run `docker compose up`, open `http://localhost:5000`, and confirm complete end-to-end functionality without touching any `.env` file.
