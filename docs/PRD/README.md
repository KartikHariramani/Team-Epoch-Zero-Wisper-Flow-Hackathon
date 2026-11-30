# MediFlow Voice — Product Requirements Documentation (PRD) Suite

> **Tagline:** Your Hospital. Your Language. Your Voice.  
> **Team:** Team Epoch Zero  
> **Contributors:** Kamal (Voice/NLP Lead), Keshava (Backend/Queue Lead), Jayesh (Frontend/PWA/UI Lead)  
> **Repository:** [https://github.com/KartikHariramani/Team-Epoch-Zero-Wisper-Flow-Hackathon](https://github.com/KartikHariramani/Team-Epoch-Zero-Wisper-Flow-Hackathon)  
> **Version:** 2.1.0  
> **Last Updated:** 2026-11-30  
> **Status:** Official Master Specification  

---

## 1. Executive Summary & Purpose

**MediFlow Voice** is an enterprise-grade, multilingual, voice-first outpatient department (OPD) queue assistance platform designed specifically for hospitals and healthcare clinics. It bridges literacy, language, and accessibility barriers for patients—particularly elderly citizens and non-English regional language speakers—allowing them to interact with hospital queue management naturally through speech in **Hindi**, **Marathi**, or **English**.

This comprehensive PRD suite serves as the canonical technical and product specification for the platform. It documents verified, repository-grounded implementations alongside strategic evolution roadmaps across clinical workflows, staff role-based security, voice intelligence, and patient-facing privacy architectures.

---

## 2. PRD Suite Master Index

| Document | Identifier / Title | Primary Scope & Coverage |
| :--- | :--- | :--- |
| [`01-Product-Overview-PRD.md`](./01-Product-Overview-PRD.md) | **Product Overview** | Vision, problem statement, core value proposition, clinical scope, KPIs, and success criteria. |
| [`02-User-Personas-and-Journeys-PRD.md`](./02-User-Personas-and-Journeys-PRD.md) | **User Personas & Journeys** | Detailed personas for Patients, Doctors, Receptionists, and Admins; end-to-end clinical user journeys with Mermaid flows. |
| [`03-Functional-Requirements-PRD.md`](./03-Functional-Requirements-PRD.md) | **Functional Requirements** | Prioritized functional requirements matrix (`FUNC-001` through `FUNC-025`) covering patient, staff, TV display, and queue actions. |
| [`04-Voice-Intelligence-and-NLP-PRD.md`](./04-Voice-Intelligence-and-NLP-PRD.md) | **Voice Intelligence & NLP** | Dual-tier speech architecture (Web Speech API + Sarvam AI Cloud TTS/STT), Devanagari text normalization, 8 intents, and response templates. |
| [`05-Patient-and-Queue-Management-PRD.md`](./05-Patient-and-Queue-Management-PRD.md) | **Patient & Queue Management** | Token generation algorithms, FIFO ordering, learned self-correcting wait-time calculation, priority queues, and daily rollovers. |
| [`06-Admin-and-Doctor-Dashboard-PRD.md`](./06-Admin-and-Doctor-Dashboard-PRD.md) | **Staff & Doctor Dashboards** | Staff portal (`/#/staff`), doctor cabin workflows, reception desk operations, doctor availability toggles, and admin audit logging. |
| [`07-Notification-and-Reminder-PRD.md`](./07-Notification-and-Reminder-PRD.md) | **Notifications & Reminders** | Proactive 10-minute thresholds, audible TV chimes, patient screen alerts, multi-language speech calls, and outbound webhook dispatch. |
| [`08-Frontend-and-PWA-PRD.md`](./08-Frontend-and-PWA-PRD.md) | **Frontend & PWA Architecture** | React 18, Vite, Tailwind CSS, high-contrast UI, Pulsating Voice Orb, offline-capable PWA manifest, service workers, and kiosk display (`/#/display`). |
| [`09-Backend-and-API-PRD.md`](./09-Backend-and-API-PRD.md) | **Backend Architecture & APIs** | Express.js REST API routes (`/api/auth`, `/api/queue`, `/api/staff`, `/api/admin`, `/api/public`, `/api/voice`), request/response contracts, and error schemas. |
| [`10-Database-and-Data-Management-PRD.md`](./10-Database-and-Data-Management-PRD.md) | **Database & Data Management** | Crash-safe persistent relational JSON store, atomic file flushes, backup rotation, append-only audit logging, and data minimization. |
| [`11-Security-and-Privacy-PRD.md`](./11-Security-and-Privacy-PRD.md) | **Security & Privacy** | Role-Based Access Control (RBAC), HMAC-SHA256 sessions, scrypt password hashing, PIN verification, rate limiting, and zero public PII exposure. |
| [`12-Non-Functional-Requirements-PRD.md`](./12-Non-Functional-Requirements-PRD.md) | **Non-Functional Requirements** | Reliability, sub-second latency, security benchmarks, high-contrast accessibility (WCAG 2.1 AA), observability, and localization targets. |
| [`13-System-Architecture-PRD.md`](./13-System-Architecture-PRD.md) | **System Architecture** | High-level component topologies, sequence diagrams for voice, registration, calling, and state transitions across the stack. |
| [`14-Testing-and-Acceptance-Criteria-PRD.md`](./14-Testing-and-Acceptance-Criteria-PRD.md) | **Testing & Acceptance Criteria** | 25-case backend integration suite, 29-case NLP utterance suite, 27-case frontend build suite, test harness verification, and DoD. |
| [`15-Deployment-and-Operations-PRD.md`](./15-Deployment-and-Operations-PRD.md) | **Deployment & Operations** | Standalone Node.js production runbook, offline admin password recovery (`npm run admin:reset`), reverse-proxy TLS termination, and health checks. |
| [`16-Roadmap-and-Future-Enhancements-PRD.md`](./16-Roadmap-and-Future-Enhancements-PRD.md) | **Roadmap & Future Enhancements** | Evolution phases: multi-hospital support, WhatsApp Business API integration, on-premise Whisper WebAssembly, and HL7/FHIR EHR connectors. |

---

## 3. Requirement ID Conventions

To ensure end-to-end traceability across development, testing, and operations, all specifications use structured identifiers:

| Identifier Prefix | Domain / Feature Module | Corresponding Document |
| :--- | :--- | :--- |
| `PROD-xxx` | Product Overview & Scope | `01-Product-Overview-PRD.md` |
| `USER-xxx` | User Personas & Journeys | `02-User-Personas-and-Journeys-PRD.md` |
| `FUNC-xxx` | Functional Requirements | `03-Functional-Requirements-PRD.md` |
| `VOICE-xxx` | Voice Intelligence, NLP & Audio | `04-Voice-Intelligence-and-NLP-PRD.md` |
| `QUEUE-xxx` | Queue Mechanics & Wait Calculations | `05-Patient-and-Queue-Management-PRD.md` |
| `ADMIN-xxx` | Staff & Doctor Administration | `06-Admin-and-Doctor-Dashboard-PRD.md` |
| `NOTIF-xxx` | Notification & Reminder Triggers | `07-Notification-and-Reminder-PRD.md` |
| `FE-xxx` | Frontend, Components & PWA | `08-Frontend-and-PWA-PRD.md` |
| `API-xxx` | Backend REST Endpoints | `09-Backend-and-API-PRD.md` |
| `DB-xxx` | Database, Models & Persistence | `10-Database-and-Data-Management-PRD.md` |
| `SEC-xxx` | Security, RBAC & Privacy | `11-Security-and-Privacy-PRD.md` |
| `NFR-xxx` | Non-Functional Requirements | `12-Non-Functional-Requirements-PRD.md` |
| `ARCH-xxx` | System Topology & Data Flow | `13-System-Architecture-PRD.md` |
| `TEST-xxx` | Verification & Acceptance Testing | `14-Testing-and-Acceptance-Criteria-PRD.md` |
| `DEP-xxx` | Deployment, Runbook & Configuration | `15-Deployment-and-Operations-PRD.md` |
| `ROAD-xxx` | Strategic Product Roadmap | `16-Roadmap-and-Future-Enhancements-PRD.md` |

---

## 4. Implementation Status Classification

Every functional and architectural item in this documentation is labeled with an explicit implementation state:
- **`Implemented`**: Verified in the codebase, active in production/test runs, and passing automated assertions.
- **`Partially Implemented`**: Core engine/API exists, but secondary features (such as cloud fallback or third-party webhooks) require external keys or configuration.
- **`Planned`**: Designed and architected in the PRD, targeted for future release cycles.
- **`Not Implemented`**: Out of scope for current product milestones.

---

## 5. Traceability Matrix

```mermaid
graph TD
    Client["Client Devices (Patient Mobile / Staff Desk / Lobby TV)"]
    PRD_FE["08-Frontend & PWA"]
    PRD_VOICE["04-Voice & NLP"]
    PRD_QUEUE["05-Queue & Wait Engine"]
    PRD_STAFF["06-Admin & Doctor"]
    PRD_NOTIF["07-Notifications"]
    PRD_API["09-Backend & API"]
    PRD_DB["10-Database & Storage"]
    PRD_SEC["11-Security & RBAC"]

    Client --> PRD_FE
    PRD_FE --> PRD_VOICE
    PRD_FE --> PRD_API
    PRD_VOICE --> PRD_API
    PRD_API --> PRD_SEC
    PRD_API --> PRD_QUEUE
    PRD_API --> PRD_STAFF
    PRD_QUEUE --> PRD_NOTIF
    PRD_QUEUE --> PRD_DB
    PRD_STAFF --> PRD_DB
```
