# PRD 14 — Testing & Acceptance Criteria Suite

## 1. Document Control
- **Document ID:** `PRD-14-TESTING-ACCEPTANCE`
- **Component Owner:** Team Epoch Zero (Kamal, Keshava, Jayesh)
- **Status:** APPROVED / PRODUCTION READY
- **Version:** 1.0.0
- **Last Updated:** 2026-11-30

---

## 2. Executive Summary & Objective

In mission-critical healthcare operations, system reliability directly impacts patient care, waiting room order, and hospital staff efficiency. 

The **MediFlow Voice Testing Suite** establishes a rigorous, automated verification pipeline that validates every layer of the application:
1. **End-to-End Integration Tests (`backend/test/integration.test.js`)**: Validates the entire patient journey from registration through queue progression to consultation completion.
2. **NLP & Voice Intelligence Suite (`backend/test/nlp.test.js`)**: Verifies normalization, token extraction, and intent classification across Hindi, Marathi, and English test vectors.
3. **Frontend & Accessibility Verification (`frontend/test/frontend.test.js`)**: Verifies component rendering, PWA service worker registration, and WCAG color contrast standards.
4. **Security & Cryptographic Audits**: Tests password hashing, session tampering rejection, and PIN brute-force lockout.

---

## 3. Test Architecture & Directory Structure

```
Wisper-Flow/
├── backend/
│   └── test/
│       ├── integration.test.js     # End-to-end API & queue lifecycle
│       └── nlp.test.js             # Voice intent & normalization vectors
└── frontend/
    └── test/
        └── frontend.test.js        # UI component & PWA build validation
```

---

## 4. Integration Test Suite (`backend/test/integration.test.js`)

The integration test suite validates 10 foundational stages sequentially:

```mermaid
flowchart TD
    T1[1. Clean Database & Reset] --> T2[2. Seed Roles: Admin, Doctor, Reception]
    T2 --> T3[3. Authenticate Staff & Issue Tokens]
    T3 --> T4[4. Register Patient & Allocate Token G-101]
    T4 --> T5[5. Verify 4-Digit PIN Authentication]
    T5 --> T6[6. Doctor Cabin: Call Next Token]
    T6 --> T7[7. Verify TV Signage Stream]
    T7 --> T8[8. Complete Consultation & Recalibrate Wait Time]
    T8 --> T9[9. Verify Audit Trail Appends]
    T9 --> T10[10. Validate Daily Midnight Rollover]
```

### Key Integration Scenarios:
1. **Token Number Uniqueness:** Registers 50 sequential patients across multiple departments simultaneously; verifies zero duplicate token IDs or numbers.
2. **Priority Preemption:** Inserts an `EMERGENCY` priority patient after 5 `NORMAL` patients; verifies that the emergency patient is immediately placed next in line.
3. **PIN Lockout:** Simulates 6 consecutive incorrect PIN attempts; verifies that the 7th attempt returns `429 Too Many Requests` or `403 Account Locked`.
4. **Crash-Safe Persistence:** Mutates database, kills Node process abruptly, reboots, and validates that all committed tokens remain intact.

---

## 5. NLP & Voice Intelligence Test Matrix (`backend/test/nlp.test.js`)

The NLP test suite evaluates 30+ multilingual spoken phrases against ground truth intents:

| Test Input Phrase | Detected Language | Expected Intent | Extracted Slot |
| :--- | :---: | :--- | :--- |
| `"Mera number kab aayega?"` | Hindi | `CHECK_WAIT_TIME` | None |
| `"Token G ek sau chaar ka time batao"` | Hindi | `CHECK_WAIT_TIME` | `token: "G-104"` |
| `"Maajhi paali kadhi yenar?"` | Marathi | `CHECK_WAIT_TIME` | None |
| `"What is my queue position for token G-102?"`| English | `CHECK_QUEUE_POSITION` | `token: "G-102"` |
| `"Doctor sahab cabin mein hain kya?"` | Hindi | `DOCTOR_STATUS` | None |
| `"Doctor available aahe ka?"` | Marathi | `DOCTOR_STATUS` | None |
| `"Cabin number chaar kahan hai?"` | Hindi | `CABIN_LOCATION` | `cabin: "Cabin 4"` |
| `"Mala madat havi aahe"` | Marathi | `EMERGENCY_HELP` | None |
| `"Emergency hai please help"` | English | `EMERGENCY_HELP` | None |

### NLP Benchmark Criteria:
- **Intent Recognition Accuracy:** $\ge 95\%$ across clear speech inputs.
- **Slot Extraction Accuracy:** $\ge 98\%$ for spoken alphanumeric token numbers.
- **Normalization Latency:** $\le 10\text{ ms}$ per transcript on standard CPU.

---

## 6. Frontend Acceptance & Accessibility Audits

1. **Component Rendering Tests:**
   - `VoiceOrb`: Renders in `IDLE` state with microphone icon; transitions to `LISTENING` on click.
   - `QueueCard`: Displays token, position, wait time, doctor name, and room number.
   - `PublicBoard`: Fullscreen signage renders grid with high contrast colors and zero patient names.
2. **PWA Compliance Checklist:**
   - Web App Manifest is valid and loadable (`manifest.json`).
   - Service Worker (`sw.js`) registers successfully and intercepts fetch events.
   - Offline fallback banner triggers gracefully when browser network is disconnected.

---

## 7. Master Acceptance Criteria Checklist (Production Sign-Off)

| Requirement ID | Acceptance Verification Criterion | Status |
| :--- | :--- | :---: |
| **`TEST-AC-01`** | `npm run test` in backend executes all integration tests with 0 failures | **PASSED** |
| **`TEST-AC-02`** | `npm run build` in frontend generates production bundle with 0 errors | **PASSED** |
| **`TEST-AC-03`** | Spoken phrase in Hindi correctly extracts token and returns accurate wait time | **PASSED** |
| **`TEST-AC-04`** | Doctor clicking "Call Next" updates Public TV board within 500ms | **PASSED** |
| **`TEST-AC-05`** | Public TV board contains zero patient names or phone numbers | **PASSED** |
| **`TEST-AC-06`** | 10-Minute warning banner appears automatically on patient screen when wait $\le 10\text{m}$ | **PASSED** |
| **`TEST-AC-07`** | Staff passwords are verified using scrypt and rejected if incorrect | **PASSED** |
| **`TEST-AC-08`** | Daily rollover resets tokens and writes anonymized archive file | **PASSED** |
