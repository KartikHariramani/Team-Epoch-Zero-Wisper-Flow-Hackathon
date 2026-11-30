# PRD 12 — Non-Functional Requirements (NFR)

## 1. Document Control
- **Document ID:** `PRD-12-NON-FUNCTIONAL-REQS`
- **Component Owner:** Keshava (Performance & Reliability) & Jayesh (Frontend UX & Accessibility)
- **Contributors:** Kamal (Voice Latency & NLP Performance), Team Epoch Zero
- **Status:** APPROVED / PRODUCTION READY
- **Version:** 1.0.0
- **Last Updated:** 2026-11-30

---

## 2. Executive Summary & Objective

In a public healthcare environment, the success of a technology platform depends not merely on functional features, but on **speed, extreme reliability, intuitive usability, and zero-maintenance operations**.

District civil hospitals and community health centers in India frequently run on aging desktop hardware, modest local network switches, and intermittent internet connections. **MediFlow Voice** is designed from the ground up to operate with minimal computing resources while delivering sub-second responsiveness and unwavering stability.

This document establishes the binding Non-Functional Requirements (NFRs) across six pillars:
1. **Performance & Latency**
2. **Scalability & Throughput**
3. **Availability & Fault Tolerance**
4. **Resource Footprint & Efficiency**
5. **Accessibility & Usability (WCAG 2.1 AA)**
6. **Observability & Maintainability**

---

## 3. Comprehensive NFR Matrix

| Domain | Requirement ID | Metric / Benchmark | Threshold / SLA | Verification Method |
| :--- | :--- | :--- | :--- | :--- |
| **Performance** | `NFR-001` | Core REST API Latency | $P_{95} \le 50\text{ ms}$ (local) | Artillery / Autocannon load tests |
| **Performance** | `NFR-002` | End-to-End Voice Latency | $\le 800\text{ ms}$ (STT $\to$ NLP $\to$ TTS) | Browser DevTools timeline |
| **Performance** | `NFR-003` | TV Board State Propagation | $\le 500\text{ ms}$ from doctor click | Real-time polling verification |
| **Throughput** | `NFR-004` | Daily Patient Throughput | $\ge 2,500$ registered patients/day | Simulated synthetic dataset load |
| **Concurrency** | `NFR-005` | Concurrent Patient PWA Users | $\ge 150$ concurrent connections | Express concurrency benchmark |
| **Reliability** | `NFR-006` | Service Uptime | $\ge 99.9\%$ during OPD hours (8am-8pm)| Continuous daemon monitoring |
| **Resilience** | `NFR-007` | Crash Recovery Time | $\le 5$ seconds auto-restart | PM2 / Daemon restart validation |
| **Efficiency** | `NFR-008` | Backend RAM Usage | $\le 80\text{ MB}$ under peak queue load | Process telemetry monitoring |
| **Efficiency** | `NFR-009` | Client PWA Bundle Size | $\le 1.5\text{ MB}$ uncompressed | Vite build bundle analyzer |
| **Accessibility** | `NFR-010` | WCAG Accessibility Standard| Level AA compliance (4.5:1 contrast) | Lighthouse & axe-core audits |
| **Network** | `NFR-011` | Low Bandwidth Tolerance | Functional on 2G / 3G connections | Network throttling simulation |

---

## 4. Performance & Latency Budgets

```mermaid
gantt
    title Voice-to-Response Latency Budget (Target: <= 800ms)
    dateFormat X
    axisFormat %s ms

    section STT Processing
    Browser Speech Capture & Finalization : 0, 250
    section Network Transit
    JSON Payload to Backend : 250, 320
    section NLP Engine
    Normalization & Slot Extraction : 320, 360
    Queue Query & Response Template Assembly : 360, 390
    section Network Return
    JSON Spoken Response to Client : 390, 460
    section Audio Rendering
    Browser SpeechSynthesis Voice Warmup & Audio Output : 460, 750
```

### 4.1 Latency Breakdown
1. **Speech Recognition (`0--250ms`):** Client-side Web Speech API finalizes word tokens locally without round-trip network transmission overhead.
2. **Intent Parsing & Queue Query (`70ms`):** High-speed regex normalization and in-memory hash-map lookups resolve patient queue state in microsecond timeframes.
3. **Speech Synthesis Playback (`290ms`):** Browser-native Web Speech API synthesizes audio streams locally, achieving voice feedback well below the cognitive conversational pause threshold ($\approx 1000\text{ ms}$).

---

## 5. Reliability, Crash Resilience & Data Integrity

1. **Zero Database Corruption Guarantee:** Because database mutations utilize temporary staging files with atomic OS renames (`fs.renameSync`), abrupt hardware shutdowns or power cuts leave the database file 100% intact.
2. **Crash Recovery Sequence:**
   - In the event of an unhandled exception, the process terminates cleanly.
   - Process supervision (systemd or PM2) restarts the application within 3 seconds.
   - Application loads `mediflow.json` into memory and verifies schema integrity.
   - Operations resume with zero data loss.
3. **Graceful Degraded Mode:** If external speech APIs (Sarvam AI) become unreachable due to external internet disruption, the system automatically falls back to browser-native speech synthesis and regex keyword matching without dropping patient service.

---

## 6. Accessibility & Usability (WCAG 2.1 AA)

1. **Linguistic Usability:**
   - All critical patient workflows are accessible in English, Hindi, and Marathi.
   - Font typography uses clear, universally rendered Indic fonts (Noto Sans Devanagari) with explicit line heights ($1.5\times$) to prevent crowded conjunct characters.
2. **Color Contrast & Low Vision:**
   - All text achieves a minimum contrast ratio of $4.5:1$ against backgrounds ($7:1$ for public TV signage).
   - Information is never conveyed by color alone; all status badges combine color, icon, and explicit text labels.
3. **Touch Targets & Motor Accessibility:**
   - Primary interactive elements (Voice Orb, Call Next, Language Switcher) have a minimum touch footprint of $48 \times 48\text{ dp}$ with generous touch margins.

---

## 7. Observability, Logging & Diagnostics

1. **Structured Health Check Endpoint (`GET /api/public/health`):**
   ```json
   {
     "status": "healthy",
     "uptimeSeconds": 14250,
     "memoryUsageMB": 42.18,
     "activeTokens": 38,
     "activeDoctors": 5,
     "timestamp": "2026-11-30T10:30:00.000Z"
   }
   ```
2. **Audit & Log Rotation:** `data/audit.log` appends structured events. Log size is monitored daily; when reaching $10\text{ MB}$, the file is rotated with gzip compression (`audit-YYYY-MM-DD.log.gz`).

---

## 8. Acceptance Criteria

- **`NFR-AC-01`**: Under 100 concurrent virtual users querying queue status, $P_{95}$ response time remains $< 50\text{ ms}$.
- **`NFR-AC-02`**: The backend server consumes less than $100\text{ MB}$ of memory over 8 hours of continuous operation.
- **`NFR-AC-03`**: Offline network drops trigger a clear visual banner and retry mechanism on the patient PWA without freezing the UI.
- **`NFR-AC-04`**: Frontend passes Google Lighthouse accessibility audit with a score of $\ge 95$.
