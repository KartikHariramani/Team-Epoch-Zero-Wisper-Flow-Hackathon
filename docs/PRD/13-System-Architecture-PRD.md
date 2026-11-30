# PRD 13 — System Architecture & Component Topology

## 1. Document Control
- **Document ID:** `PRD-13-SYSTEM-ARCHITECTURE`
- **Component Owner:** Team Epoch Zero (Kamal, Keshava, Jayesh)
- **Status:** APPROVED / PRODUCTION READY
- **Version:** 1.0.0
- **Last Updated:** 2026-11-30

---

## 2. Executive Summary & Objective

The **MediFlow Voice Architecture** is designed to achieve maximum modularity, deterministic performance, and zero-maintenance operational stability. 

By unifying client-side voice intelligence, a lightweight reactive web frontend, an event-driven Node.js backend, and a crash-safe atomic database, the system operates seamlessly in both single-machine standalone environments (such as an offline hospital desktop) and networked hospital intranets.

This document formalizes:
1. High-level system architecture and component boundaries.
2. Inter-module communication protocols.
3. Complete data flow diagrams for voice, queue processing, and signage.
4. Deployment topology and process isolation.

---

## 3. High-Level Architectural Topology

```mermaid
flowchart TB
    subgraph Client Tier
        PWA[Patient Mobile PWA / Browser]
        StaffUI[Staff Dashboard: Reception & Doctor]
        TVDisplay[Public Lobby Digital Signage]
    end

    subgraph Edge & Transport
        CORS[CORS & Rate Limiter Middleware]
        StaticServer[Vite / Static Web Server]
    end

    subgraph Application Core (Node.js / Express)
        Router[REST API Router]
        AuthEngine[Auth & Session Engine]
        QueueEngine[Queue & Token Engine]
        WaitCalc[Learned Wait-Time Calculator]
        VoiceEngine[Voice Intelligence & NLP Normalizer]
        NotifEngine[Notification Dispatcher]
    end

    subgraph Data & Storage Tier
        AtomicDB[(Atomic JSON Store: mediflow.json)]
        AuditLog[(Append-Only audit.log)]
        Archive[(Daily JSONL Archive)]
    end

    subgraph External Speech & SMS Services
        Sarvam[Sarvam AI Indic Speech API]
        Webhook[SMS / WhatsApp Webhook Gateway]
    end

    PWA & StaffUI & TVDisplay -->|HTTP/REST / Audio API| CORS
    CORS --> Router
    Router --> AuthEngine & QueueEngine & VoiceEngine
    QueueEngine --> WaitCalc & NotifEngine
    WaitCalc --> AtomicDB
    QueueEngine --> AtomicDB & AuditLog
    AuthEngine --> AtomicDB & AuditLog
    NotifEngine --> TVDisplay & Webhook
    VoiceEngine --> Sarvam
    QueueEngine --> Archive
```

---

## 4. Component Boundaries & Responsibilities

### 4.1 Client Presentation Layer (`frontend/`)
- **Patient Interface (`PatientHome.tsx`):** Renders the primary voice interaction orb, language selector, and personal token countdown card.
- **Staff Portal (`StaffDashboard.tsx`):** Provides doctor cabin calling controls, reception registration forms, priority adjusters, and live queue tables.
- **Lobby Signage (`PublicBoard.tsx`):** High-contrast, zero-PII display optimized for 1080p / 4K lobby monitors with Web Audio chime synthesis.
- **Audio Client Services:** Wraps browser `webkitSpeechRecognition` and `speechSynthesis` with graceful fallbacks.

### 4.2 Application Middleware & Routing Layer (`backend/src/routes/`)
- **`authGuard` & `roleGuard`:** Cryptographic inspection of bearer tokens, extracting user identity, assigned role, and cabin parameters.
- **`rateLimiter`:** Enforces request quotas per IP and per-token PIN brute-force lockout.
- **Request Validator:** Validates schema contracts using strict type checks before dispatching to business logic.

### 4.3 Business Logic & Computation Engines (`backend/src/services/`)
- **Token State Machine:** Governs valid state transitions (`WAITING` $\to$ `CALLED` $\to$ `IN_CONSULTATION` $\to$ `COMPLETED`).
- **Wait-Time Engine:** Blends static baseline consultation durations with dynamic rolling averages of the last 10 completed consultations today, factoring in active consultation elapsed time.
- **NLP & Voice Engine:** Cleans multilingual transcripts, matches canonical intents, extracts token numbers, and formats natural language spoken replies.
- **Notification Manager:** Emits proactive warnings when estimated wait drops below 10 minutes.

### 4.4 Data Persistence Layer (`backend/src/database/db.ts`)
- **Atomic File Store:** Writes mutations to `.tmp` file, calls `fsync`, and atomically replaces `mediflow.json` via `fs.renameSync`.
- **Append-Only Auditor:** Writes timestamped, tamper-evident security records to `audit.log`.
- **Midnight Cron Daemon:** Executes automated day-end rollover, purges PII, and generates `.jsonl` archives.

---

## 5. End-to-End Voice & Queue Data Flow

```mermaid
sequenceDiagram
    autonumber
    actor Patient
    participant PWA as Patient PWA (VoiceOrb)
    participant STT as Web Speech STT
    participant Backend as MediFlow Backend (/api)
    participant NLP as Normalizer & Intent Engine
    participant DB as Atomic JSON Store
    participant TTS as Speech Synthesis

    Patient->>PWA: Taps Voice Orb & speaks: "Mera number kab aayega?"
    PWA->>STT: Stream microphone audio
    STT-->>PWA: Transcript: "Mera number kab aayega"
    PWA->>Backend: POST /api/voice/process { transcript, token: "G-104", lang: "hi" }
    Backend->>NLP: Normalize Indic text & extract intent
    NLP-->>Backend: Intent: CHECK_WAIT_TIME (confidence: 0.98)
    Backend->>DB: Query token "G-104" & calculate rolling wait time
    DB-->>Backend: Token status: WAITING, Position: 2, Wait: 12 mins, Room: Cabin 4
    Backend->>NLP: Populate Hindi template with live values
    NLP-->>Backend: "आपकी बारी लगभग 12 मिनट में आने वाली है। कृपया तैयार रहिए।"
    Backend-->>PWA: 200 OK { spokenResponse, waitMinutes: 12, position: 2 }
    PWA->>TTS: Play spoken response through speaker
    TTS-->>Patient: Audible voice reply in Hindi
    PWA->>Patient: Render visual countdown card onscreen
```

---

## 6. Process Topology & Fault Isolation

```
Host Operating System (Windows / Linux / macOS)
├── Process 1: Node.js Backend Server (Port: 5000)
│   ├── Express Application Instance
│   ├── In-Memory Database Cache
│   ├── Worker Thread / Cron Timers
│   └── File System Watcher & Logger
└── Process 2: Frontend Static Host / Vite Dev Server (Port: 3000)
    ├── Static Asset Pipeline (HTML/JS/CSS)
    ├── PWA Service Worker Server
    └── Reverse Proxy to Backend API
```

### Operational Guarantees:
- **Zero Inter-Process Blocking:** The frontend dev server and backend API run in completely separate OS processes. A failure or rebuild of the frontend does not interrupt backend queue processing.
- **Stateless Application Servers:** The Node.js application process stores all authoritative state in the atomic database file, allowing trivial process restarts with zero data loss.

---

## 7. Acceptance Criteria

- **`ARCH-AC-01`**: Strict separation of concerns between presentation, business rules, and storage modules.
- **`ARCH-AC-02`**: All inter-service communications utilize JSON payloads with explicit HTTP status codes.
- **`ARCH-AC-03`**: Architecture supports completely air-gapped offline operation on a single local PC without internet dependency.
