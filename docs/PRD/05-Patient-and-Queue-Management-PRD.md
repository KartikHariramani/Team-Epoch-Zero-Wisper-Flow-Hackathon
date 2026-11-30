# PRD 05 — Patient & Queue Management Specification

> **Document ID:** `PRD-05`  
> **Status:** Approved / Implemented Base  
> **Lead Engineer:** Keshava (Backend & Queue Lead)  
> **Target Release:** v2.1.0  

---

## 1. Token Numbering & Scope Architecture

Implemented in [`backend/src/services/queue/queueService.ts`](file:///c:/Users/Kamal/Desktop/Wisper-Flow/backend/src/services/queue/queueService.ts):
- **Format:** `[DepartmentPrefix]-[ThreeDigitSequential]` (e.g., `G-101` for General OPD, `O-101` for Orthopedics, `P-101` for Pediatrics).
- **Scope & Monotonicity:** Sequences increment sequentially per department per calendar day:
  $$\text{Counter Key} = \text{YYYY-MM-DD} \mid \text{DepartmentID}$$
- **Daily Rollover:** Every midnight at local time (`HOSPITAL_TZ`), numbering resets to 1. Yesterday's unfinished tokens are automatically marked `CANCELLED` (`AUTO_EXPIRED_END_OF_DAY`) and archived without personal data.

---

## 2. Queue Ordering & Priority Mechanics

Tokens are evaluated in strict priority tiers followed by chronological sequence:
1. **Tier 1 — `EMERGENCY`:** Severe distress, chest pain, active bleeding (jump to head of queue).
2. **Tier 2 — `PRIORITY`:** Senior citizens, pregnant mothers, infants.
3. **Tier 3 — `NORMAL`:** Standard outpatient arrivals.

### Re-queuing No-Shows
When an absent patient is re-queued after being skipped, they do not jump back to the front; they join the back of their priority class to maintain fairness for waiting patients.

---

## 3. Dynamic Learned Wait-Time Formula

Implemented in [`backend/src/services/queue/waitTime.service.ts`](file:///c:/Users/Kamal/Desktop/Wisper-Flow/backend/src/services/queue/waitTime.service.ts):

### Base Calculation
$$\text{Estimated Wait (minutes)} = (\text{Patients Ahead} \times \text{Doctor's Learned Average}) + \text{Remaining Consultation Time}$$

### Self-Correcting Learned Average
- **Initial Baseline:** Doctor's configured baseline (default: 5 or 6 minutes).
- **Adaptive Blend:** Once a doctor completes 3 consultations on the current day, the system computes the rolling mean of the last 10 completed consultations and blends it with the baseline:
  $$\text{Blended Avg} = \frac{\sum_{i=1}^{N} \text{Duration}_i + (\text{Baseline} \times 2)}{N + 2}$$
- **Active Consultation Offset:** If the doctor is currently consulting (`IN_CONSULTATION`), elapsed time is subtracted from the doctor's average so waiting estimates count down smoothly.

---

## 4. Token State Machine

```mermaid
stateDiagram-v2
    [*] --> WAITING: Registered (Self / Reception)
    WAITING --> CALLED: Doctor Calls Patient
    CALLED --> IN_CONSULTATION: Doctor Starts Consultation
    CALLED --> SKIPPED: Patient Not Present
    SKIPPED --> WAITING: Staff Re-queues Patient
    IN_CONSULTATION --> COMPLETED: Consultation Finished
    WAITING --> CANCELLED: Patient or Staff Cancels
    COMPLETED --> [*]
    CANCELLED --> [*]
```

---

## 5. Token & Patient Data Model

```typescript
export interface Token {
  id: string;
  tokenNumber: string;
  queueDate: string; // YYYY-MM-DD
  patientId: string;
  patientName: string;
  departmentId: string;
  departmentName: string;
  doctorId: string;
  doctorName: string;
  roomLabel?: string;
  language: SupportedLanguage;
  status: 'WAITING' | 'CALLED' | 'IN_CONSULTATION' | 'COMPLETED' | 'CANCELLED' | 'SKIPPED';
  priority: 'NORMAL' | 'PRIORITY' | 'EMERGENCY';
  priorityReason?: string;
  sequenceNumber: number;
  pinHash: string;
  pinSalt: string;
  callCount: number;
  registeredAt: string;
  calledAt?: string;
  startedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  skippedAt?: string;
}
```
