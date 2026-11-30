# PRD 11 — Security & Privacy Architecture

## 1. Document Control
- **Document ID:** `PRD-11-SECURITY-PRIVACY`
- **Component Owner:** Keshava (Auth & Cryptography) & Jayesh (Client Sanitization)
- **Contributors:** Kamal (Voice Data Minimization), Team Epoch Zero
- **Status:** APPROVED / PRODUCTION READY
- **Version:** 1.0.0
- **Last Updated:** 2026-11-30

---

## 2. Executive Summary & Objective

In healthcare operations, patient privacy and operational security are non-negotiable. Public hospitals in India frequently display patient names and clinical notes openly on chalkboards, paper slips, or unauthenticated digital displays, leading to severe privacy violations.

**MediFlow Voice** is engineered with a **Security-by-Design** and **Privacy-by-Default** philosophy aligned with the Indian Digital Personal Data Protection Act (DPDPA 2023) and global healthcare data protection standards (HIPAA principles).

Key Architectural Security Tenets:
1. **Strict Data Minimization:** The system never collects or stores diagnostic histories, medical records, or sensitive clinical notes. Only operational queue routing parameters (Token Number, Age, Priority, Department) are processed.
2. **Cryptographic Identity Defense:** Staff authentication employs memory-hard `scrypt` hashing with cryptographically secure random salts.
3. **Stateless HMAC Sessions:** Bearer tokens are signed using HMAC-SHA256 with timestamp validation and anti-tamper verification.
4. **Patient Privacy Protection:** Patients access queue status via their Token Number and a secret 4-digit PIN verified through constant-time HMAC comparison. Public TV screens expose zero PII.
5. **Anti-Brute-Force Rate Limiting:** Consecutive failed PIN validations lock out requests, neutralizing enumeration attacks.

---

## 3. Threat Model & Countermeasures Matrix (STRIDE)

| Threat Category | Potential Attack Vector | MediFlow Voice Countermeasure | Requirement ID |
| :--- | :--- | :--- | :--- |
| **Spoofing** | Attacker impersonates doctor or reception staff | Scrypt password verification, HMAC session signature validation | `SEC-001` |
| **Tampering** | Modifying queue order or token wait times in transit | All API mutations require authenticated HMAC signature or PIN verification; atomic database serialization | `SEC-002` |
| **Repudiation** | Staff denies having called or cancelled a patient | Append-only `audit.log` records timestamp, user ID, client IP, and action | `SEC-003` |
| **Information Disclosure** | Snooping on waiting patients via lobby screen or API | Zero PII on public endpoints; masking of names (`R*** K***`) and phones (`+91****3210`); archival PII purging | `SEC-004` |
| **Denial of Service** | Flooding voice endpoints or brute-forcing 4-digit PINs | IP rate limiting (200 req/min) and strict PIN rate limiter (6 attempts / 15 min lock) | `SEC-005` |
| **Elevation of Privilege** | Receptionist attempting to trigger admin rollover | Role-Based Access Control (`roleGuard`) strictly separates `ADMIN`, `RECEPTION`, `DOCTOR` | `SEC-006` |

---

## 4. Cryptographic Specifications

```mermaid
flowchart TD
    subgraph Staff Credentials
        P[Staff Password] --> S[Generate 16-byte Crypto Salt]
        S --> SC[scrypt KDF: N=16384, r=8, p=1]
        SC --> H[64-byte Hash Output]
        H --> DB[(Store in users.json)]
    end

    subgraph Patient PIN Verification
        PIN[Patient 4-Digit PIN] --> KS[Keyed HMAC-SHA256]
        KS --> CT[crypto.timingSafeEqual comparison]
        CT --> V{Match?}
        V -- Yes --> OK[Permit Queue Query]
        V -- No --> BL[Increment Failed Count / Rate Limit]
    end
```

### 4.1 Staff Password Hashing (`scrypt`)
- **Algorithm:** Node.js native `crypto.scryptSync`
- **Cost Parameters:** $N=16384$, $r=8$, $p=1$, output length $= 64$ bytes.
- **Salt:** 16-byte cryptographically secure random bytes generated via `crypto.randomBytes(16)`.
- **Validation:** Timing-safe string comparison using `crypto.timingSafeEqual`.

### 4.2 Patient 4-Digit Security PIN
- When a patient is registered, the system generates a random 4-digit PIN (`1000` to `9999`).
- The plaintext PIN is printed on the physical thermal slip or displayed once on the patient's device screen.
- In `mediflow.json`, only the HMAC-SHA256 hash of the PIN is stored, keyed with the server secret `PIN_HMAC_SECRET`.
- Plaintext PINs are never persisted to disk or written to log files.

### 4.3 Session Token Generation (`HMAC-SHA256`)
- Staff bearer tokens are constructed with header, payload claims (`userId`, `role`, `deptId`, `exp`), and an HMAC-SHA256 signature generated with the server `SESSION_SECRET`.
- Default session lifespan: **8 hours** (aligning with standard hospital OPD shift duration).

---

## 5. Patient Privacy & Data Minimization (DPDPA 2023 Compliance)

### 5.1 Personal Identifiable Information (PII) Masking Policy
- **On Lobby TV Screens (`/#/display`):**
  - Allowed: Token Number (e.g., `G-104`), Assigned Room (`Cabin 4`), Department Name, and Doctor Name.
  - Prohibited: Patient Name, Age, Gender, Mobile Number, Diagnosis, Prescription.
- **On Staff Screens (`/#/staff`):**
  - Full names and masked phone numbers (`+91******3210`) are visible only to authorized reception and consulting doctors for identification.
- **In Archival Records (`data/archive/`):**
  - Prior to writing daily archive files, all names and phone numbers are permanently deleted from the dataset.

### 5.2 Voice & Audio Privacy
- Voice transcripts processed via Web Speech API or Sarvam AI are evaluated in memory for intent resolution and immediately discarded.
- No continuous audio streaming or permanent audio recordings of doctor-patient conversations are captured or stored on the server.

---

## 6. Access Control & Network Hardening

### 6.1 Role-Based Access Control (RBAC) Matrix

```typescript
export const ROLE_PERMISSIONS = {
  ADMIN: [
    'READ_ALL_QUEUES',
    'WRITE_ALL_QUEUES',
    'MANAGE_DEPARTMENTS',
    'MANAGE_DOCTORS',
    'MANAGE_USERS',
    'TRIGGER_ROLLOVER',
    'VIEW_AUDIT_LOGS'
  ],
  RECEPTION: [
    'REGISTER_PATIENT',
    'PRINT_TOKEN',
    'READ_DEPT_QUEUE',
    'REORDER_PRIORITY',
    'CANCEL_TOKEN'
  ],
  DOCTOR: [
    'READ_CABIN_QUEUE',
    'CALL_NEXT_TOKEN',
    'UPDATE_TOKEN_STATUS',
    'RECALL_TOKEN',
    'TOGGLE_DOCTOR_STATUS'
  ]
};
```

### 6.2 Network Security & Headers
- **CORS Policy:** Strict whitelist limited to authorized frontend client hostnames.
- **Content Security Policy (CSP):** Disallows execution of inline scripts and untrusted external CDNs.
- **Transport Security:** Production deployment mandates reverse proxy SSL/TLS termination with modern ciphers (TLS 1.3).

---

## 7. Acceptance Criteria

- **`SEC-AC-01`**: Stored user passwords cannot be recovered via dictionary attacks due to high-cost scrypt hashing with per-user salt.
- **`SEC-AC-02`**: A user attempting to guess a patient's 4-digit PIN is locked out after 6 failed attempts for a 15-minute cool-down window.
- **`SEC-AC-03`**: An unauthenticated request to `/api/public/board` contains zero patient names or contact details.
- **`SEC-AC-04`**: Every administrative action, login event, and queue status modification generates an immutable audit record in `data/audit.log`.
