# PRD 03 — Functional Requirements Specification

> **Document ID:** `PRD-03`  
> **Status:** Approved / Implemented Base  
> **Target Release:** v2.1.0  

---

## 1. Functional Requirements Matrix

| Req ID | Module | Feature Name | User Role | Description | Priority | Status |
| :--- | :--- | :--- | :--- | :--- | :---: | :---: |
| `FUNC-001` | Patient | Token Verification | Patient | Patient enters token number and 4-digit PIN to load authenticated queue status. | P0 | `Implemented` |
| `FUNC-002` | Patient | Voice Interaction | Patient | Patient presses microphone orb and asks queue/doctor questions in Hindi, Marathi, or English. | P0 | `Implemented` |
| `FUNC-003` | Patient | Text Fallback | Patient | Allows patients to type queries or tap quick-prompts if audio capture is unavailable. | P1 | `Implemented` |
| `FUNC-004` | Patient | Audio Replay | Patient | One-click button to replay spoken assistant responses. | P1 | `Implemented` |
| `FUNC-005` | Patient | Release Token | Patient | Allows a waiting patient to voluntarily cancel their own token before being called. | P2 | `Implemented` |
| `FUNC-006` | Reception | Walk-In Registration | Reception | Registers walk-in patient, generates token with department prefix (e.g. `G-101`), and issues 4-digit PIN. | P0 | `Implemented` |
| `FUNC-007` | Reception | Priority Override | Reception | Sets priority to `PRIORITY` or `EMERGENCY` with mandatory clinical reason. | P1 | `Implemented` |
| `FUNC-008` | Reception | Token Transfer | Reception | Transfers a patient token from one doctor to another within the same department. | P2 | `Implemented` |
| `FUNC-009` | Reception | PIN Reissue | Reception | Generates a new 4-digit PIN for a patient who lost their physical slip. | P1 | `Implemented` |
| `FUNC-010` | Doctor | Call Next Patient | Doctor | Calls the next waiting patient in FIFO order, advancing status to `CALLED`. | P0 | `Implemented` |
| `FUNC-011` | Doctor | Start Consultation | Doctor | Marks patient consultation active (`IN_CONSULTATION`), recording `startedAt` timestamp. | P1 | `Implemented` |
| `FUNC-012` | Doctor | Complete Consultation | Doctor | Finishes consultation (`COMPLETED`), records completion time, and blends duration into learned average. | P0 | `Implemented` |
| `FUNC-013` | Doctor | Recall / Re-announce | Doctor | Re-announces currently called patient, incrementing `callCount` and triggering audio re-broadcast. | P1 | `Implemented` |
| `FUNC-014` | Doctor | Mark No-Show | Doctor | Marks absent patient as `SKIPPED`, removing them from the active call queue. | P1 | `Implemented` |
| `FUNC-015` | Doctor | Break Management | Doctor | Doctor toggles on-duty/on-break status; prevents patient calls while on break. | P1 | `Implemented` |
| `FUNC-016` | Admin | Staff Management | Admin | Creates, edits, deactivates staff accounts; resets temporary passwords. | P0 | `Implemented` |
| `FUNC-017` | Admin | Department Management | Admin | Adds and manages clinical departments and token prefixes (e.g. `G` for General, `O` for Ortho). | P1 | `Implemented` |
| `FUNC-018` | Admin | Doctor Configuration | Admin | Assigns doctors to departments, consultation room labels, and baseline average durations. | P1 | `Implemented` |
| `FUNC-019` | Admin | Audit Trail Inspection | Admin | Views and filters append-only system audit log (`audit.log`) recording all staff actions. | P1 | `Implemented` |
| `FUNC-020` | Admin | Daily Analytics & CSV | Admin | Generates anonymous daily performance summary and downloads consultation reports. | P2 | `Implemented` |
| `FUNC-021` | Display | Public Lobby Board | Public | TV screen displays current token numbers, doctor rooms, and queue count without PII. | P0 | `Implemented` |
| `FUNC-022` | Display | Audio Chime & Speech | Public | Sounds two-tone chime and vocalizes patient calls in English, Hindi, and Marathi. | P1 | `Implemented` |
| `FUNC-023` | Engine | Learned Wait Estimation | System | Calculates dynamic wait time based on doctor's rolling 10-patient average + elapsed consultation time. | P0 | `Implemented` |
| `FUNC-024` | Engine | Midnight Rollover | System | Expires yesterday's tokens at local midnight (`HOSPITAL_TZ`), resets sequence to 1, and archives data. | P0 | `Implemented` |
| `FUNC-025` | Engine | Webhook Dispatch | System | Sends JSON alerts to `NOTIFY_WEBHOOK_URL` when a patient is called or $\le 10$ minutes away. | P1 | `Implemented` |

---

## 2. Detailed Requirement Specification Example

### `FUNC-001`: Patient Token & PIN Verification
- **User Role:** Patient / Attendant.
- **Preconditions:** Patient possesses a printed slip or mobile token with a 4-digit PIN.
- **Input:** Token Number (e.g., `G-101`) and 4-digit PIN (e.g., `4821`).
- **Expected Behavior:** System validates token existence and verifies PIN hash using constant-time equality. Returns current position, doctor name, room, and wait estimate.
- **Error Handling:** Invalid PIN triggers 401 with generic error: *"Wrong token number or PIN"*. After 6 consecutive failed attempts, token lookups are locked for 10 minutes.
- **Acceptance Criteria:** Verified passing in `backend/test/integration.test.js` (assertions 83-90).
