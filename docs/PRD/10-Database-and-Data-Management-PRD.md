# PRD 10 — Database & Data Management

## 1. Document Control
- **Document ID:** `PRD-10-DATABASE-DATA`
- **Component Owner:** Keshava (Backend Architecture, Data Persistence, Lifecycle)
- **Contributors:** Kamal (Voice Data Models), Jayesh (Client Schemas), Team Epoch Zero
- **Status:** APPROVED / PRODUCTION READY
- **Version:** 1.0.0
- **Last Updated:** 2026-11-30

---

## 2. Executive Summary & Objective

The **MediFlow Voice Data Management Engine** is engineered specifically for reliability, simplicity, zero-operational-overhead, and crash resilience in hospital environments.

Traditional RDBMS (PostgreSQL, MySQL) or external NoSQL instances (MongoDB) introduce heavy process overhead, maintenance complexity, connection pooling failures, and database migration risks that often cause outage vulnerabilities in standalone hospital servers. MediFlow Voice implements an **ACID-compliant Atomic File-Backed JSON Store** coupled with an append-only cryptographic audit trail.

Key Architectural Guarantees:
1. **Crash-Safe Atomic Writes:** Writes occur to a temporary file (`mediflow.json.tmp`) followed by an OS-level atomic filesystem rename (`fs.renameSync`), guaranteeing that abrupt server shutdowns, power outages, or OS crashes never leave the database corrupted or half-written.
2. **In-Memory Query Performance:** Active queue state resides in memory for microsecond read access, synced immediately to disk upon any mutation.
3. **Daily Midnight Rollover & Anonymized Archival:** Automated daily rollover resets token counters, computes daily KPI summaries, and archives unfinished/completed consultations into date-stamped JSONL files with all Personally Identifiable Information (PII) stripped.
4. **Append-Only Tamper-Evident Audit Log:** Every critical operation (token issue, status change, login attempt) appends an immutable line to `data/audit.log`.

---

## 3. Storage Architecture & Directory Topology

```
backend/
├── data/
│   ├── mediflow.json          # Primary active database (current day)
│   ├── mediflow.json.tmp      # Staging file for atomic swap
│   ├── audit.log              # Immutable append-only audit trail
│   └── archive/               # Historical daily records
│       ├── 2026-11-28.jsonl   # Anonymized daily archive
│       ├── 2026-11-29.jsonl
│       └── 2026-11-30.jsonl
```

### Atomic Commit Workflow

```mermaid
sequenceDiagram
    autonumber
    participant App as Application Core
    participant Lock as Memory Mutex Lock
    participant DiskTmp as mediflow.json.tmp
    participant DiskLive as mediflow.json
    participant Audit as audit.log

    App->>Lock: Acquire write lock
    Note over App: Mutate in-memory state
    App->>DiskTmp: Write entire JSON state (fs.writeFileSync)
    App->>DiskTmp: Flush buffers (fs.fsyncSync)
    App->>DiskLive: Atomic Rename (fs.renameSync tmp -> live)
    Note over DiskLive: OS guarantees atomicity!
    App->>Audit: Append event record (fs.appendFileSync)
    App->>Lock: Release write lock
```

---

## 4. Complete Database Schema Definitions

### 4.1 Master Database Schema (`mediflow.json`)

```typescript
export interface MediFlowDatabase {
  version: string;                // e.g. "1.0.0"
  hospitalName: string;           // "City Civil Hospital"
  timezone: string;               // "Asia/Kolkata"
  lastUpdated: string;            // ISO 8601 string
  departments: Department[];
  doctors: Doctor[];
  users: StaffUser[];
  tokens: PatientToken[];
  systemSettings: SystemSettings;
}
```

### 4.2 Entity Schemas

#### 4.2.1 `Department`
```typescript
export interface Department {
  id: string;                     // e.g. "dept-general"
  name: string;                   // "General Medicine"
  code: string;                   // "G"
  baselineDurationMinutes: number;// default: 8
  bufferMinutes: number;          // default: 2
  rollingAvgMinutes: number;      // learned duration from last 10 visits
  isActive: boolean;
}
```

#### 4.2.2 `Doctor`
```typescript
export interface Doctor {
  id: string;                     // e.g. "doc-01"
  name: string;                   // "Dr. R. K. Sharma"
  departmentId: string;           // "dept-general"
  roomNumber: string;             // "Cabin 4"
  status: 'AVAILABLE' | 'ON_BREAK' | 'OFFLINE';
  breakReason?: string;
  activeTokenId?: string | null;  // currently in cabin
}
```

#### 4.2.3 `StaffUser`
```typescript
export interface StaffUser {
  id: string;                     // e.g. "usr-01"
  username: string;               // "dr.sharma"
  passwordHash: string;           // scrypt hash with salt
  salt: string;
  role: 'ADMIN' | 'RECEPTION' | 'DOCTOR';
  name: string;
  departmentId?: string;
  roomNumber?: string;
  createdAt: string;
}
```

#### 4.2.4 `PatientToken`
```typescript
export interface PatientToken {
  id: string;                     // e.g. "tok-1764487200-001"
  tokenNumber: string;            // "G-101"
  pinHash: string;                // HMAC-SHA256 hash of 4-digit PIN
  patientName: string;            // Masked in memory after registration
  phoneMasked: string;            // "+91******3210"
  age: number;
  gender: 'M' | 'F' | 'O';
  departmentId: string;
  priority: 'NORMAL' | 'SENIOR' | 'EMERGENCY';
  priorityWeight: number;         // 10, 50, 100
  status: 'WAITING' | 'CALLED' | 'IN_CONSULTATION' | 'COMPLETED' | 'NO_SHOW' | 'CANCELLED';
  registeredAt: string;           // ISO 8601
  calledAt?: string;
  consultationStartedAt?: string;
  completedAt?: string;
  durationMinutes?: number;
  assignedDoctorId?: string;
  roomNumber?: string;
  warned10Min: boolean;
  recallCount: number;
}
```

---

## 5. Daily Rollover & Archival Mechanism

Hospital OPD operates in diurnal cycles. At local hospital midnight (`Asia/Kolkata` 00:00:00), the automated rollover sequence executes:

```mermaid
flowchart TD
    Clock[Midnight Cron: 00:00:00] --> Trigger[Trigger Rollover]
    Trigger --> Read[Read Active Database]
    Read --> Calc[Calculate Daily Aggregates]
    Calc --> Anonymize[Strip Patient PII: Names & Phone Numbers]
    Anonymize --> WriteArchive[Write data/archive/YYYY-MM-DD.jsonl]
    WriteArchive --> ResetTokens[Reset Active Tokens Array to Empty]
    ResetTokens --> Retain[Retain Departments, Doctors & Staff Users]
    Retain --> AtomicWrite[Atomic Write to mediflow.json]
    AtomicWrite --> Log[Log DAY_ROLLOVER to audit.log]
```

### Anonymized Archival Format (`.jsonl`)
Each line in `data/archive/YYYY-MM-DD.jsonl` contains a single JSON record:
```json
{"date":"2026-11-30","tokenNumber":"G-101","departmentId":"dept-general","priority":"NORMAL","registeredAt":"2026-11-30T09:15:00Z","completedAt":"2026-11-30T09:23:12Z","durationMinutes":8.2,"status":"COMPLETED"}
```
> **Privacy Note:** No patient names, phone numbers, or doctor personal notes are ever persisted to archive files.

---

## 6. Audit Trail Specification (`audit.log`)

The audit log is an immutable, append-only file tracking every significant operational and security occurrence:
```
[2026-11-30T08:00:00.120Z] [AUTH_LOGIN_SUCCESS] User "dr.sharma" logged in from 192.168.1.45 (Role: DOCTOR)
[2026-11-30T08:15:22.450Z] [TOKEN_REGISTERED] Token G-101 registered for dept-general (Priority: NORMAL)
[2026-11-30T08:24:10.890Z] [TOKEN_CALLED] Token G-101 called by doc-01 to Cabin 4
[2026-11-30T08:32:05.110Z] [TOKEN_COMPLETED] Token G-101 completed by doc-01 (Duration: 7.9m)
[2026-11-30T09:01:40.230Z] [AUTH_LOGIN_FAIL] Failed login attempt for user "admin" from 192.168.1.99
```

---

## 7. Data Recovery & High-Availability Safeguards

1. **Recovery from Partial Crash:** If the node terminates while writing `.tmp`, the live `mediflow.json` remains untouched and 100% valid. Upon reboot, the application checks if `mediflow.json` is healthy, discards any stale `.tmp` files, and resumes seamlessly.
2. **Automated Cold Backup:** An hourly background routine copies `mediflow.json` to `data/backup/mediflow-latest.bak`.
3. **Memory Limits:** Under peak OPD loads of 1,000 patients/day, the full JSON file occupies $< 350\text{ KB}$ of disk space and $< 2\text{ MB}$ of RAM, ensuring zero garbage-collection thrashing.

---

## 8. Acceptance Criteria

- **`DB-AC-01`**: Database mutations survive abrupt process termination (`SIGKILL`) without file corruption.
- **`DB-AC-02`**: Single query lookups in memory complete in $< 1\text{ ms}$.
- **`DB-AC-03`**: Daily midnight rollover executes automatically without dropping departments, doctors, or credentials.
- **`DB-AC-04`**: Archival files contain zero patient names or phone numbers.
- **`DB-AC-05`**: Every login, token creation, and status transition appends a valid structured record to `audit.log`.
