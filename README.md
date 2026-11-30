# MediFlow Voice

> **Hospital deployment:** see [`docs/PRODUCTION.md`](docs/PRODUCTION.md) for roles, daily workflow, security model and the go-live checklist. The old unauthenticated demo endpoints (`/api/queue/list`, `/api/doctor/*`, anonymous status) no longer exist.
> Quick demo with sample data: `SEED_DEMO=true` (accounts `admin`, `reception`, `dr.sharma`, `dr.verma`, password `Demo@12345!`). Screens: patient `/`, staff `/#/staff`, lobby TV `/#/display`.
> **Your Hospital. Your Language. Your Voice.**

A voice-first, multilingual healthcare outpatient queue assistance prototype designed to break digital literacy, language, and accessibility barriers for hospital patients.

[![Docker Compose](https://img.shields.io/badge/Docker_Compose-Ready-blue.svg)](file:///docker-compose.yml)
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
| **Docker Compose Readiness** | Zero-config, single-command container deployment on port 5000. | `Implemented` |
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
    Client["Client Browser / Mobile PWA (Port 5000)"]
    WebSpeech["Web Speech API (STT & TTS)"]
    Express["Express Server (Node.js + TypeScript)"]
    NLP["Modular NLP Engine (Normalizer + Intent Parser)"]
    QueueMgr["Queue & Wait Time Calculator"]
    SQLite[("SQLite Database (mediflow.db)")]

    Client <--> WebSpeech
    Client -->|"POST /api/voice/interact"| Express
    Express --> NLP
    NLP --> QueueMgr
    QueueMgr <--> SQLite
    Express -->|"JSON Response"| Client
```

---

## 10. Technology Stack
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons
- **Backend:** Node.js, Express, TypeScript
- **Database:** SQLite3 with persistent Docker volume
- **Speech Capture & Vocalization:** Web Speech API (`SpeechRecognition` & `SpeechSynthesis`)
- **Containerization:** Multi-stage Dockerfile, Docker Compose

---

## 11. Project Structure
```text
Team-Epoch-Zero-Wisper-Flow-Hackathon/
├── Dockerfile                  # Multi-stage production container
├── docker-compose.yml          # Zero-config Docker orchestration
├── .dockerignore               # Docker build exclusions
├── .gitignore                  # Git exclusions
├── .env.example                # Documented configuration defaults
├── PLAN.md                     # Comprehensive 39-section technical execution plan
├── README.md                   # Project documentation
├── backend/                    # Express + SQLite backend
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── server.ts           # Express application entrypoint
│       ├── database/           # SQLite connection & schema init
│       ├── routes/             # REST endpoints (voice, queue, doctor)
│       └── services/           # Business logic (NLP, Queue, WaitTime)
└── frontend/                   # React + Vite frontend
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.js
    └── src/
        ├── App.tsx             # Main layout and tab switcher
        ├── components/         # Voice Orb, Token Cards, Dashboards
        └── services/           # Frontend API client
```

---

## 12. Team Members (Team Epoch Zero)
1. **Kamal** — AI/NLP, Voice & Integration Lead
2. **Keshava** — Backend & Database Lead
3. **Jayesh** — Frontend & PWA Lead

---

## 13. Installation & Getting Started

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/) OR
- [Node.js](https://nodejs.org/) v18+ and `npm`

---

### Method 1: Run with Docker Compose (Recommended)
You do not need to configure any API keys or `.env` files.

```bash
# 1. Clone the repository
git clone https://github.com/KartikHariramani/Team-Epoch-Zero-Wisper-Flow-Hackathon.git
cd Team-Epoch-Zero-Wisper-Flow-Hackathon

# 2. Start the application
docker compose up --build
```
Open your browser at: **`http://localhost:5000`**

---

### Method 2: Local Development Setup

```bash
# In terminal 1: Start Backend
cd backend
npm install
npm run dev

# In terminal 2: Start Frontend
cd frontend
npm install
npm run dev
```

---

## 14. Environment Variables
MediFlow Voice requires **zero** external API keys. Safe defaults are loaded automatically.

See [`.env.example`](file:///.env.example):
```env
PORT=5000
NODE_ENV=production
DB_PATH=./data/mediflow.db
DEFAULT_AVG_CONSULT_MINUTES=5
```

---

## 15. API Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check & system diagnostics |
| `POST` | `/api/voice/interact` | Send spoken transcript & receive parsed intent and reply |
| `POST` | `/api/queue/register` | Register new patient & get token |
| `GET` | `/api/queue/status/:token` | Get position, wait-time, and doctor status |
| `GET` | `/api/queue/list` | List all active and called tokens |
| `POST` | `/api/doctor/call-next` | Advance queue and call next patient |
| `POST` | `/api/doctor/complete` | Complete active consultation |
| `POST` | `/api/doctor/toggle-availability` | Toggle doctor on-duty status |

---

## 16. Demo Instructions
1. Open `http://localhost:5000` in Google Chrome or Microsoft Edge (recommended for Web Speech API).
2. Choose **Hindi** (`हिन्दी`).
3. Click the large Microphone button and say:  
   *"Mujhe doctor se milna hai"*  
   $\to$ A new token (e.g. `A-101`) is issued and spoken out loud!
4. Click the Microphone again and say:  
   *"Mera number kab aayega?"*  
   $\to$ The assistant answers: *"आपकी बारी लगभग 10 मिनट में आने वाली है।"*
5. Switch to the **Doctor View** in the top navigation and click **"Call Next Patient"**.
6. Switch back to the **Patient View** $\to$ Notice the real-time notification alert and audible announcement calling token `A-101`!

---

## 17. Security, Privacy & Ethics
- **Zero Third-Party Cloud Transmission:** Voice recognition uses local browser primitives; audio files are never stored or uploaded.
- **Minimal Data Collection:** Registration requires only a name or alias; no national ID or sensitive diagnostic logs are stored.
- **Transparent Estimates:** Wait times are clearly communicated as estimates, not guarantees.

---

## 18. License
This project is open-source under the [MIT License](file:///LICENSE).
