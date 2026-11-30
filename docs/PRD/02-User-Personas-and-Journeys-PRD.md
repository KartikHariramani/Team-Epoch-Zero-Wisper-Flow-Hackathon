# PRD 02 — User Personas & Clinical User Journeys

> **Document ID:** `PRD-02`  
> **Status:** Approved / Implemented Base  
> **Target Release:** v2.1.0  

---

## 1. User Personas

### Persona 1: Elderly Patient / Rural Attendant (Shri Babanrao, 68)
- **Background:** Farmer visiting the district hospital with mild osteoarthritis; cannot read English; speaks Marathi and conversational Hindi.
- **Goals:** Find out when to enter Doctor Cabin 3 without standing in a long line at reception.
- **Pain Points:** Crowded counters, tiny fonts on digital displays, anxiety over missing his turn.
- **Primary Interface:** Patient Voice Mobile Web App (`/`) on an entry-level smartphone.

### Persona 2: OPD Consultation Doctor (Dr. Ananya Sharma, 34)
- **Background:** Senior Physician handling 60+ outpatients every morning in General Medicine.
- **Goals:** Call patients into Cabin 1 cleanly, mark consultations complete in one click, and pause consultations for hospital emergencies.
- **Pain Points:** Patients barging into the cabin prematurely; no-shows wasting consultation time.
- **Primary Interface:** Doctor Cabin Dashboard (`/#/staff`).

### Persona 3: Hospital Front-Desk Receptionist (Sunil Patil, 27)
- **Background:** Reception desk coordinator managing check-ins, queue slips, and patient queries.
- **Goals:** Register patients in under 15 seconds, print paper slips with Token + PIN, handle emergency priorities, and reissue forgotten PINs.
- **Pain Points:** Repetitive interruptions from patients asking about wait times; manual paperwork bottlenecks.
- **Primary Interface:** Reception Desk Portal (`/#/staff`).

### Persona 4: Hospital Administrator / IT Superintendent (Dr. Rajiv Mehta, 49)
- **Background:** Oversees hospital OPD workflow, doctor schedules, staff accounts, and compliance.
- **Goals:** Add doctors, manage consultation rooms, monitor queue congestion, and maintain immutable audit trails.
- **Primary Interface:** Admin Control Console (`/#/staff`).

---

## 2. End-to-End Clinical User Journeys

### Journey 1: Patient Voice Registration & Queue Tracking

```mermaid
sequenceDiagram
    autonumber
    actor Patient as Patient (Mobile Phone)
    participant Reception as Reception Desk
    participant App as MediFlow App (/)
    participant Server as MediFlow Backend (:5000)
    participant TV as Lobby TV Display (/#/display)

    Patient->>Reception: Arrives at OPD counter
    Reception->>Server: POST /api/staff/register { patientName: "Babanrao", dept: "Orthopedics" }
    Server-->>Reception: Token O-103 + 4-digit PIN (9241)
    Reception->>Patient: Hands over printed slip with Token O-103 & PIN
    Patient->>App: Opens hospital QR link on phone
    Patient->>App: Enters Token O-103 and PIN 9241
    App->>Server: GET /api/queue/me (Headers: X-Token-Number, X-Token-Pin)
    Server-->>App: Position: 3, Ahead: 2, Wait: ~18 mins
    Patient->>App: Taps Voice Orb & Speaks: "Mera number kab aayega?"
    App->>Server: POST /api/voice/interact { text: "Mera number kab aayega?", lang: "hi" }
    Server-->>App: Spoken Hindi Response + Visual Status Card
    App-->>Patient: "आपकी बारी लगभग 18 मिनट में आने वाली है। आपके आगे 2 मरीज हैं।"
```

### Journey 2: Doctor Calling & Announcing Next Patient

```mermaid
sequenceDiagram
    autonumber
    actor Doctor as Doctor (Cabin 1)
    participant Server as MediFlow Backend
    participant TV as Lobby TV (/#/display)
    actor Patient as Patient (Waiting Hall)

    Doctor->>Server: POST /api/staff/doctor/call-next
    Server->>Server: Transitions Token O-101 to 'CALLED', updates callCount=1
    Server-->>TV: Broadcasts WebSocket / Polling State
    TV->>TV: Chimes and announces: "Token O-101, please proceed to Room 1" (EN/HI/MR)
    Server-->>Patient: Webhook / Screen Banner triggers: "आपकी बारी आ गई है!"
    Patient->>Doctor: Enters Doctor Cabin 1
    Doctor->>Server: POST /api/staff/doctor/start { tokenNumber: "O-101" }
    Server->>Server: Status -> 'IN_CONSULTATION', records startedAt
    Doctor->>Server: POST /api/staff/doctor/complete { tokenNumber: "O-101" }
    Server->>Server: Status -> 'COMPLETED', blends duration into learned average
```

---

## 3. Alternative & Error Flows

| Scenario ID | Condition | System Action | Fallback Experience |
| :--- | :--- | :--- | :--- |
| `USER-001` | Patient enters invalid PIN 6 times. | Locks token queries for 10 minutes to prevent brute-force guessing. | Patient approaches reception desk for PIN reissue (`/api/staff/tokens/reissue-pin`). |
| `USER-002` | Patient does not show up when called. | Doctor clicks **Not Present**; token status moves to `SKIPPED`. | When patient returns, staff clicks **Re-queue**; token joins the back of their priority class. |
| `USER-003` | Emergency patient arrives (pregnant/critical). | Reception sets priority to `EMERGENCY` with clinical reason. | Emergency token jumps ahead of all `NORMAL` tokens in the doctor's queue. |
| `USER-004` | Microphone permission denied on phone. | Shows browser permission banner with visual instructions. | Instant text input fallback opens at bottom of screen. |
