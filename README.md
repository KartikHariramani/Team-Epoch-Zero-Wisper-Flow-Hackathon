# MediFlow Voice

> **Hospital deployment:** see [`docs/PRODUCTION.md`](docs/PRODUCTION.md) for roles, daily workflow, security model and the go-live checklist. The old unauthenticated demo endpoints (`/api/queue/list`, `/api/doctor/*`, anonymous status) no longer exist.
> Quick demo with sample data: `SEED_DEMO=true` seeds accounts `admin`, `reception`, `dr.sharma`, and `dr.verma`; set `DEMO_PASSWORD` in `.env` to choose their password (otherwise one is generated). In this demo deployment, staff can also use the passwordless **Continue to demo staff dashboard** button. Screens: patient `/`, staff `/#/staff`, lobby TV `/#/display`.
> **Your Hospital. Your Language. Your Voice.**

A voice-first, multilingual healthcare outpatient queue assistance prototype designed to break digital literacy, language, and accessibility barriers for hospital patients.

[![Node.js](https://img.shields.io/badge/Node.js-LTS-green.svg)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](file:///LICENSE)

---

## 1. Project Overview
MediFlow Voice is an inclusive patient queue assistance system created for hospital lobbies. Instead of forcing elderly or regional-language-speaking patients to read distant LED boards, navigate complex forms, or repeatedly disrupt front-desk staff, MediFlow Voice allows them to simply press a microphone and speak naturally in **Hindi**, **Marathi**, or **English**.

The system translates spoken inquiries into queue actions, retrieves live token statuses, calculates deterministic waiting times, and responds with natural voice synthesis and high-contrast visual status cards.

---

## 2. Problem Statement
Hospital outpatient departments (OPDs) in India and multilingual nations are notorious for overcrowded reception counters, confusing display screens, and chaotic waiting lines:
- **Elderly & Low-Literacy Patients:** Struggle with small screen fonts and text-heavy digital interfaces.
- **Language Barriers:** Hospital apps and signage often lack native vernacular regional language support.
- **Staff Burnout:** Receptionists waste dozens of hours each day answering the same two questions: *"When is my turn?"* and *"How many people are ahead of me?"*
- **Anxious Waiting:** Patients abandon waiting lobbies or miss their turns due to a lack of timely spoken notifications.

---

## 3. Our Solution
MediFlow Voice introduces a frictionless voice assistant that bridges the gap between patient speech and the hospital's queue system:
- **Natural Voice Input:** Tap once and speak: *"Mujhe doctor se milna hai"* or *"Mera number kab aayega?"*.
- **Zero API-Key Intent Detection:** Fast, deterministic pattern-matching NLP running completely locally without rate-limits or cloud credentials.
- **Deterministic Wait Estimation:** Transparent wait calculations ($\text{Wait} = \text{Ahead} \times \text{AvgDuration}$) that update dynamically.
- **Multilingual Spoken Feedback:** Vocalizes responses in Hindi, Marathi, and English with visual text captions.
- **Proactive In-App Announcements:** Alerts patients visually and audibly when their appointment is within 10 minutes or called.

---

## 4. Why Voice-First?
Voice is humanity's most natural interface. For an elderly grandparent who cannot read English or a working-class parent visiting a government hospital, speaking their mother tongue removes cognitive strain, saves hospital staff time, and restores dignity to the patient experience.

---

## 5. Key Features & Implementation Status

| Feature | Description | Status |
| :--- | :--- | :--- |
| **Multilingual Voice Interaction** | Browser-native speech recognition in Hindi, Marathi, and English. | `Implemented` |
| **Modular NLP Engine** | Tokenizer, regex pattern matcher, and Devanagari/Romanized normalizer. | `Implemented` |
| **Token Generation & Queue** | FIFO patient token management with queue position tracking. | `Implemented` |
| **Wait-Time Calculation** | Deterministic estimate based on active queue count and doctor pace. | `Implemented` |
| **Text-to-Speech (TTS)** | Audible localized feedback using `speechSynthesis` with read-along captions. | `Implemented` |
| **Doctor / Reception Dashboard** | Interface to call next patient, mark completed, and toggle availability. | `Implemented` |
| **10-Minute Voice Reminders** | Proactive alerts when a patient's turn is imminent. | `Implemented` |
| **Local setup** | Run the frontend and backend directly with Node.js. | `Implemented` |
| **Offline WebAssembly STT** | Embedded Whisper small model for 100% offline edge recognition. | `Planned` |
| **SMS / WhatsApp Gateway** | Real-time SMS notifications for patients away from the clinic. | `Planned` |

---

## 6. Patient Journey

```mermaid
sequenceDiagram
    autonumber
    actor Patient
    participant MediFlow as MediFlow Voice App
    participant Doctor as Doctor's Cabin

    Patient->>MediFlow: Speaks: "Mujhe doctor se milna hai" (Hindi)
    MediFlow->>MediFlow: Issues Token A-101 (General OPD)
    MediFlow-->>Patient: Speaks: "आपका टोकन A-101 जारी हो गया है।"
    Note over Patient,MediFlow: Waiting in OPD Lobby
    Patient->>MediFlow: Speaks: "Mera number kab aayega?"
    MediFlow-->>Patient: Speaks: "आपकी बारी लगभग 10 मिनट में आने वाली है।"
    Doctor->>MediFlow: Doctor clicks "Call Next Patient"
    MediFlow-->>Patient: Ding! Spoken Alert: "टोकन A-101, कृपया डॉक्टर कक्ष 3 में जाएं।"
```

---

## 7. Voice Assistant Examples

| Language | Spoken Input | System Understanding | Spoken Output |
| :--- | :--- | :--- | :--- |
| **Hindi (Romanized)** | "Mujhe doctor se milna hai" | `REGISTER_PATIENT` | "आपका टोकन जारी हो गया है। कृपया प्रतीक्षा करें।" |
| **Hindi (Devanagari)** | "मेरा नंबर कब आएगा?" | `CHECK_WAIT_TIME` | "आपकी बारी लगभग 10 मिनट में आने वाली है।" |
| **Hindi** | "मेरे आगे कितने लोग हैं?" | `CHECK_QUEUE_POSITION` | "आपके आगे 2 मरीज प्रतीक्षा कर रहे हैं।" |
| **Marathi** | "माझा नंबर कधी येईल?" | `CHECK_WAIT_TIME` | "तुमचा नंबर साधारण १० मिनिटांत येणार आहे." |
| **English** | "Is the doctor available?" | `CHECK_DOCTOR_STATUS` | "Yes, the doctor is currently available." |
| **English** | "What can I ask?" | `HELP` | "You can ask about wait times, your position, or doctor availability." |

---

## 8. Supported Languages
- 🇮🇳 **Hindi (`hi-IN`)** — Full Speech Recognition, NLP, and Voice Synthesis.
- 🇮🇳 **Marathi (`mr-IN`)** — Speech Recognition, NLP, and Voice Synthesis.
- 🌐 **English (`en-IN` / `en-US`)** — Full Speech Recognition, NLP, and Voice Synthesis.

---

## 9. System Architecture

```mermaid
flowchart TB
    Client["Client Browser / Mobile PWA (Port 3000)"]
    WebSpeech["Web Speech API (STT & TTS)"]
    Express["Express Server (Node.js + TypeScript)"]
    NLP["Modular NLP Engine (Normalizer + Intent Parser)"]
    QueueMgr["Queue & Wait Time Calculator"]
    Data[("Local JSON data file")]

    Client <--> WebSpeech
    Client -->|"POST /api/voice/interact"| Express
    Express --> NLP
    NLP --> QueueMgr
    QueueMgr <--> Data
    Express -->|"JSON Response"| Client
```

---

## 10. Technology Stack
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons
- **Backend:** Node.js, Express, TypeScript
- **Database:** Local JSON file in `backend/data/`
- **Speech Capture & Vocalization:** Web Speech API (`SpeechRecognition` & `SpeechSynthesis`)
- **Runtime:** Node.js and npm; no container runtime or database service required

---

## 11. Project Structure
```text
Team-Epoch-Zero-Wisper-Flow-Hackathon/
├── .env.example                # Safe configuration defaults
├── README.md                   # Setup and project overview
├── backend/
│   ├── src/                    # Express API, routes, security and services
│   ├── test/                   # Integration and NLP checks
│   ├── scripts/                # Operational scripts
│   └── package.json
├── docs/                       # Architecture and production guidance
└── frontend/
    ├── public/                 # PWA manifest, service worker and icons
    ├── src/                    # React application, components and services
    ├── test/                   # Frontend build and policy checks
    └── package.json
```

---

## 12. Team Members (Team Epoch Zero)
1. **Kamal** — AI/NLP, Voice & Integration Lead
2. **Keshava** — Backend & Database Lead
3. **Jayesh** — Frontend & PWA Lead

---

## 13. Installation & Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v18+ and `npm`

---

### Run locally

Create `.env` from `.env.example` if you do not already have one, then edit the settings you need. Start the backend in one terminal:

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
cd backend
npm install
npm run dev
```

In a second terminal, from the project directory, start the frontend:

```powershell
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite (usually **`http://localhost:3000`**). If no admin exists yet, the first-run password appears in the backend terminal. To reset an existing admin, stop the backend and run `npm run admin:reset -- admin` from `backend`; it builds the reset command, updates the local database, and prints a temporary password.

---

## 14. Environment Variables
The app starts with safe defaults and does not require a `.env` file. Sarvam cloud speech generation is optional; to enable it, replace the clearly marked placeholder in `backend/src/constants.ts` with your own key before building. Never commit a working API key to a public repository. Browser speech remains available without a key.

See [`.env.example`](.env.example) for optional runtime settings. The backend loads this file automatically when started locally; Docker uses built-in defaults and the demo seed.

---

## 15. API Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check & system diagnostics |
| `POST` | `/api/voice/interact` | Send spoken transcript & receive parsed intent and reply |
| `POST` | `/api/queue/register` | Register new patient & get token |
| `GET` | `/api/public/board` | Lobby display data with token numbers only |
| `GET` | `/api/queue/status/:token` | Check position and wait-time with token credentials |
| `/api/staff/*` | Staff-only queue and consultation actions |

---

## 16. Demo Instructions
1. Open the Vite URL, usually `http://localhost:3000`, in Google Chrome or Microsoft Edge (recommended for Web Speech API).
2. Choose **Hindi** (`हिन्दी`).
3. Click the large Microphone button and say:  
   *"Mujhe doctor se milna hai"*  
   $\to$ A new token (e.g. `A-101`) is issued and spoken out loud!
4. Click the Microphone again and say:  
   *"Mera number kab aayega?"*  
   $\to$ The assistant answers: *"आपकी बारी लगभग 10 मिनट में आने वाली है।"*
5. Open the staff screen at `/#/staff`, use **Continue to demo staff dashboard**, then choose a doctor view and click **"Call Next Patient"**.
6. Switch back to the **Patient View** $\to$ Notice the real-time notification alert and audible announcement calling token `A-101`!

---

## 17. Security, Privacy & Ethics
- **Zero Third-Party Cloud Transmission:** Voice recognition uses local browser primitives; audio files are never stored or uploaded.
- **Minimal Data Collection:** Registration requires only a name or alias; no national ID or sensitive diagnostic logs are stored.
- **Transparent Estimates:** Wait times are clearly communicated as estimates, not guarantees.

---

## 18. License
This project is open-source under the [MIT License](file:///LICENSE).
