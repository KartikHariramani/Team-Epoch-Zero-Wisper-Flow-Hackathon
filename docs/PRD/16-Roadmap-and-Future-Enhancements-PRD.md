# PRD 16 — Roadmap & Future Enhancements

## 1. Document Control
- **Document ID:** `PRD-16-ROADMAP-FUTURE`
- **Component Owner:** Team Epoch Zero (Kamal, Keshava, Jayesh)
- **Status:** APPROVED / PRODUCTION READY
- **Version:** 1.0.0
- **Last Updated:** 2026-11-30

---

## 2. Executive Vision & Strategic Trajectory

**MediFlow Voice** was initiated to dismantle the barriers of literacy, language, and opacity in public outpatient healthcare. 

While the current foundation delivers a robust, voice-first, multilingual queue assistance platform with real-time dashboards and deterministic wait times, our long-term trajectory targets full integration with India’s National Digital Health Ecosystem (Ayushman Bharat Digital Mission - ABDM), enterprise hospital information management systems (HIMS), and autonomous edge AI.

```mermaid
timeline
    title MediFlow Voice Product Evolution
    Phase 1 (Current MVP) : Trilingual Voice Assistant : Atomic Crash-Safe DB : Doctor & Reception Dashboards : Lobby TV Board & Audio Chimes
    Phase 2 (Q1 2027) : WhatsApp Cloud Bot Adapter : On-Device Whisper Wasm : Bluetooth Thermal Printing : SMS Gateway Integration
    Phase 3 (Q2-Q3 2027) : ABDM / ABHA ID Linking : HL7 / FHIR Gateway : Multi-Hospital Federated Network : Central District Command
    Phase 4 (Q4 2027+) : AI Acoustic Triage Screener : Dynamic Shift AI Balancer : Edge Neural Noise Cancellation : Multimodal Kiosks
```

---

## 3. Detailed Phase Roadmap Specifications

### 3.1 Phase 1 — Hackathon & Production Foundation (Current Release)
- **Status:** COMPLETED & PRODUCTION READY
- **Key Deliverables:**
  - Full voice intelligence pipeline supporting Hindi, Marathi, and English.
  - Sub-second local response time with browser Web Speech API and Sarvam AI Indic fallback.
  - Crash-safe atomic JSON database with automated daily rollover and anonymized archival.
  - Role-Based Access Control (Admin, Doctor, Receptionist) with scrypt password security.
  - Proactive 10-minute queue warning banners and lobby TV digital signage with dual-tone chimes.
  - Complete integration and NLP test suites.

---

### 3.2 Phase 2 — Operational Expansion & Messaging Adapters (Q1 2027)
- **Status:** SCHEDULED
- **Focus:** Expanding reach to non-app users via pervasive messaging channels.
- **Key Modules:**
  1. **WhatsApp Cloud API Adapter (`ROAD-001`):**
     - Patients send a simple `"Hi"` or token photo on WhatsApp.
     - Bot provides interactive status buttons: *"Check Wait Time"*, *"Doctor Status"*, *"Get Alert"*.
     - Dispatches outbound WhatsApp template message when wait time drops $\le 10$ minutes.
  2. **On-Device Whisper WebAssembly (Wasm) Engine (`ROAD-002`):**
     - Embedding Whisper Tiny Indic quantized models via WebAssembly directly inside the client PWA.
     - Achieves 100% offline edge speech-to-text without requiring any cloud API or external internet connectivity.
  3. **Direct ESC/POS Thermal Printing Driver (`ROAD-003`):**
     - WebUSB and WebBluetooth integration allowing reception staff to print 58mm / 80mm thermal queue slips with high-density QR codes directly from the browser without print dialogs.

---

### 3.3 Phase 3 — National Health Stack & Enterprise Integration (Q2–Q3 2027)
- **Status:** PLANNED
- **Focus:** Compliance with Indian national healthcare standards and enterprise hospital systems.
- **Key Modules:**
  1. **ABDM / ABHA (Ayushman Bharat Health Account) Linking (`ROAD-004`):**
     - Integration with ABHA QR-code fast-track registration counter.
     - Allows patients to scan their ABHA card at reception to populate basic demographic data (Name, Age, Gender, ABHA ID) instantly, creating an OPD token in $< 5$ seconds.
  2. **HL7 / FHIR Standard Adapters (`ROAD-005`):**
     - Implement Fast Healthcare Interoperability Resources (FHIR) standard queue resources (`Encounter`, `Appointment`, `Schedule`).
     - Enables bidirectional synchronization with major hospital systems (e-Hospital, NIC, Epic, Cerner).
  3. **Multi-Hospital District Cloud Dashboard (`ROAD-006`):**
     - Centralized monitoring dashboard for Chief Medical Officers (CMO) to track queue congestion, doctor attendance, and average consultation times across 20+ primary health centers (PHCs) simultaneously.

---

### 3.4 Phase 4 — Predictive AI & Advanced Triage (Q4 2027+)
- **Status:** RESEARCH / EXPLORATORY
- **Focus:** AI-assisted clinical prioritization and high-noise speech optimization.
- **Key Modules:**
  1. **Acoustic Symptom Triage Screener (`ROAD-007`):**
     - Multi-turn voice dialogue asking basic pre-consultation triage questions (*"How long have you had chest discomfort?", "Is there shortness of breath?"*).
     - Automatically elevates priority weight from `NORMAL` to `EMERGENCY` when severe clinical keywords are detected, alerting the triage nurse immediately.
  2. **Deep Neural Edge Noise Cancellation (`ROAD-008`):**
     - On-device WebAudio DSP filter trained specifically on hospital waiting room acoustic noise (crowd chatter, ambient reverberation, rolling stretcher clatter) to enhance speech recognition accuracy in 80+ dB environments.
  3. **Doctor Shift Dynamic Load Balancer (`ROAD-009`):**
     - Machine learning model forecasting OPD patient arrival surges by day-of-week, weather, and seasonal viral outbreaks, recommending doctor cabin staffing adjustments 24 hours in advance.

---

## 4. Architectural Readiness for Roadmap Features

The MediFlow Voice architecture has been intentionally designed to accommodate these roadmap extensions without requiring architectural rewrites:
- **Webhook Abstraction (`NOTIF-003`):** Already structured to accept WhatsApp/SMS gateway plugins without modifying the core queue state machine.
- **Modular Intent Registry (`VOICE-003`):** New clinical intents and multi-turn triage dialogues can be registered via configuration dictionaries.
- **Stateless REST Layer:** FHIR adapters can be mounted as an Express sub-router (`/api/fhir/*`) pointing directly to the existing `QueueService` data layer.

---

## 5. Acceptance Criteria

- **`ROAD-AC-01`**: Roadmap defines a clear, phased product trajectory spanning 12 months with measurable functional milestones.
- **`ROAD-AC-02`**: Architectural designs explicitly demonstrate backward compatibility with Phase 1 data models.
- **`ROAD-AC-03`**: Phase 2 through Phase 4 enhancements strictly preserve patient privacy and data minimization principles.
