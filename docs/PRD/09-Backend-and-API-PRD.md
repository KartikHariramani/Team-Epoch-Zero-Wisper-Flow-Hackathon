# PRD 09 — Backend & REST API Specification

## 1. Document Control
- **Document ID:** `PRD-09-BACKEND-API`
- **Component Owner:** Keshava (Backend, Database, Routing & Auth)
- **Contributors:** Kamal (Voice APIs), Jayesh (Client Integration), Team Epoch Zero
- **Status:** APPROVED / PRODUCTION READY
- **Version:** 1.0.0
- **Last Updated:** 2026-11-30

---

## 2. Executive Summary & Objective

The **MediFlow Voice Backend** is an event-driven, high-throughput Node.js / Express application built in TypeScript. It serves as the deterministic core of the entire hospital queue management system.

The backend is engineered according to principles of zero bloat, crash safety, low memory overhead, and bulletproof concurrency. It exposes a strictly typed RESTful API divided across six functional domains:
1. **Authentication & Session Management (`/api/auth`)**: Scrypt password verification and stateless HMAC-SHA256 session tokens.
2. **Patient Queue Access (`/api/queue`)**: Registration, token creation, secure PIN-based status lookups, and wait-time queries.
3. **Staff & Doctor Operations (`/api/staff`)**: Queue progression, calling next tokens, updating status, and doctor cabin status toggles.
4. **Administrative Governance (`/api/admin`)**: System KPI summaries, security audit logs, department configuration, and day-end rollover.
5. **Public Signage Stream (`/api/public`)**: Sanitized, zero-PII live board streams for waiting room monitors.
6. **Voice & NLP Services (`/api/voice`)**: Normalization, intent resolution, parameter extraction, and Sarvam AI proxy integration.

---

## 3. Architecture & Middleware Pipeline

```mermaid
flowchart LR
    Client[Client / PWA / Signage] --> MW_CORS[CORS Middleware]
    MW_CORS --> MW_BODY[JSON Body Parser]
    MW_BODY --> MW_LOG[Request Logger & Audit]
    MW_LOG --> MW_RATE[Rate Limiter]
    MW_RATE --> Router{Route Dispatcher}

    Router -->|/api/auth| AuthCtrl[Auth Controller]
    Router -->|/api/queue| QueueCtrl[Queue Controller]
    Router -->|/api/staff| MW_AUTH[Auth Guard] --> StaffCtrl[Staff Controller]
    Router -->|/api/admin| MW_ADMIN[Admin Guard] --> AdminCtrl[Admin Controller]
    Router -->|/api/public| PublicCtrl[Public Controller]
    Router -->|/api/voice| VoiceCtrl[Voice Controller]

    AuthCtrl & QueueCtrl & StaffCtrl & AdminCtrl & PublicCtrl & VoiceCtrl --> DB[(Atomic JSON Store & Audit Log)]
```

### Middleware Pipeline Specifications:
- **`cors`**: Whitelists configured origins (`http://localhost:3000`, `http://127.0.0.1:3000`, hospital intranet domains).
- **`express.json({ limit: '1mb' })`**: Protects against payload flooding.
- **`rateLimiter`**:
  - Global IP limiter: 200 requests/minute.
  - PIN verification limiter: 6 attempts per token per 15 minutes to eliminate brute-force vulnerability.
- **`authGuard`**: Decodes and verifies `Authorization: Bearer <token>` using HMAC-SHA256. Rejects expired or tampered signatures with HTTP 401.
- **`roleGuard(allowedRoles)`**: Enforces strict privilege validation (`ADMIN`, `RECEPTION`, `DOCTOR`). Rejects unauthorized role attempts with HTTP 403.

---

## 4. Comprehensive REST API Endpoint Catalog

### 4.1 Authentication Domain (`/api/auth`)

#### 4.1.1 `POST /api/auth/login`
- **Description:** Authenticates staff member (Admin, Doctor, Receptionist).
- **Request Body:**
```json
{
  "username": "dr.patil",
  "password": "PatilSecurePassword#2026"
}
```
- **Success Response (200 OK):**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6InVzci0wMSIsInVzZXJuYW1lIjoiZHIucGF0aWwiLCJyb2xlIjoiRE9DVE9SIiwiZGVwYXJ0bWVudElkIjoiZGVwdC1jYXJkaW8iLCJyb29tTnVtYmVyIjoiQ2FiaW4gMSIsImlhdCI6MTc2NDQ4NzIwMCwiZXhwIjoxNzY0NTE2MDAwfQ.signature",
  "user": {
    "id": "usr-01",
    "name": "Dr. Patil",
    "username": "dr.patil",
    "role": "DOCTOR",
    "departmentId": "dept-cardio",
    "roomNumber": "Cabin 1"
  }
}
```

#### 4.1.2 `GET /api/auth/me`
- **Description:** Validates current session token and returns caller profile.
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (200 OK):** User object matching token claims.

---

### 4.2 Patient Queue Domain (`/api/queue`)

#### 4.2.1 `POST /api/queue/register`
- **Description:** Registers a patient for an OPD consultation and allocates an atomic token.
- **Request Body:**
```json
{
  "patientName": "Sunil Gaikwad",
  "phone": "+919876543210",
  "age": 48,
  "gender": "M",
  "departmentId": "dept-general",
  "priority": "NORMAL",
  "preferredLanguage": "mr"
}
```
- **Success Response (201 Created):**
```json
{
  "success": true,
  "token": {
    "id": "tok-9841",
    "tokenNumber": "G-108",
    "pin": "4819",
    "patientName": "S**** G******",
    "departmentId": "dept-general",
    "departmentName": "General Medicine",
    "priority": "NORMAL",
    "status": "WAITING",
    "queuePosition": 4,
    "estimatedWaitMinutes": 32,
    "assignedDoctor": "Dr. Sharma",
    "roomNumber": "Cabin 4",
    "registeredAt": "2026-11-30T10:14:00.000Z"
  }
}
```

#### 4.2.2 `GET /api/queue/status`
- **Description:** Fetches live queue position and wait time for a patient using Token and 4-digit PIN.
- **Query Parameters:** `token=G-108&pin=4819`
- **Success Response (200 OK):**
```json
{
  "success": true,
  "tokenNumber": "G-108",
  "status": "WAITING",
  "queuePosition": 2,
  "estimatedWaitMinutes": 16,
  "roomNumber": "Cabin 4",
  "doctorName": "Dr. Sharma",
  "doctorStatus": "AVAILABLE",
  "warn10MinActive": false
}
```

---

### 4.3 Staff Operations Domain (`/api/staff`)

#### 4.3.1 `GET /api/staff/queue/:departmentId`
- **Description:** Returns all tokens for a given department, ordered by priority and registration timestamp.
- **Headers:** `Authorization: Bearer <token>` (Role: `DOCTOR`, `RECEPTION`, `ADMIN`)
- **Success Response (200 OK):**
```json
{
  "departmentId": "dept-general",
  "waitingCount": 12,
  "tokens": [
    {
      "id": "tok-9835",
      "tokenNumber": "G-105",
      "patientName": "A**** P****",
      "priority": "SENIOR",
      "status": "WAITING",
      "waitMinutes": 6,
      "registeredAt": "2026-11-30T09:45:00.000Z"
    }
  ]
}
```

#### 4.3.2 `POST /api/staff/queue/call-next`
- **Description:** Advances the highest-priority waiting patient to `CALLED` state for the calling doctor.
- **Headers:** `Authorization: Bearer <token>`
- **Request Body:** `{ "departmentId": "dept-general", "roomNumber": "Cabin 4" }`
- **Success Response (200 OK):** Returns updated token record with `calledAt` timestamp.

#### 4.3.3 `POST /api/staff/queue/update-status`
- **Description:** Transitions a token through consultation lifecycle (`IN_CONSULTATION`, `COMPLETED`, `NO_SHOW`, `CANCELLED`).
- **Headers:** `Authorization: Bearer <token>`
- **Request Body:** `{ "tokenId": "tok-9835", "status": "COMPLETED" }`
- **Success Response (200 OK):** Returns token record, completed duration, and updated rolling average.

#### 4.3.4 `POST /api/staff/doctor/status`
- **Description:** Updates doctor's availability (`AVAILABLE`, `ON_BREAK`, `OFFLINE`).
- **Headers:** `Authorization: Bearer <token>`
- **Request Body:** `{ "isAvailable": false, "breakReason": "Emergency Round" }`

---

### 4.4 Public Domain (`/api/public`)

#### 4.4.1 `GET /api/public/board`
- **Description:** Public, unauthenticated endpoint supplying data for waiting room TV screens. Contains zero PII.
- **Success Response (200 OK):**
```json
{
  "hospitalName": "City Civil Hospital",
  "lastUpdated": "2026-11-30T10:15:30.000Z",
  "serving": [
    {
      "tokenNumber": "G-104",
      "department": "General Medicine",
      "room": "Cabin 4",
      "doctor": "Dr. Sharma",
      "status": "CALLED",
      "calledAt": "2026-11-30T10:14:50.000Z"
    }
  ],
  "upcoming": [
    { "tokenNumber": "G-105", "department": "General Medicine", "room": "Cabin 4" },
    { "tokenNumber": "C-201", "department": "Cardiology", "room": "Cabin 1" }
  ]
}
```

---

### 4.5 Voice & NLP Domain (`/api/voice`)

#### 4.5.1 `POST /api/voice/process`
- **Description:** Accepts raw spoken transcript, performs normalization, intent extraction, slot filling, and executes queue queries to return a natural language spoken response.
- **Request Body:**
```json
{
  "transcript": "Mera number kab aayega token G 104",
  "language": "hi",
  "token": "G-104"
}
```
- **Success Response (200 OK):**
```json
{
  "intent": "CHECK_WAIT_TIME",
  "confidence": 0.96,
  "language": "hi",
  "tokenNumber": "G-104",
  "spokenResponse": "आपकी बारी लगभग 10 मिनट में आने वाली है। कृपया तैयार रहिए।",
  "queuePosition": 2,
  "estimatedWaitMinutes": 10,
  "roomNumber": "Cabin 4"
}
```

---

## 5. Error Handling & Standard Status Codes

All errors conform to RFC 7807 structured format:
```json
{
  "error": {
    "code": "INVALID_TOKEN_PIN",
    "message": "The provided 4-digit PIN does not match token records.",
    "status": 403,
    "timestamp": "2026-11-30T10:16:00.000Z"
  }
}
```

| HTTP Code | Error Condition | Action |
| :--- | :--- | :--- |
| `400 Bad Request` | Missing required parameters or malformed JSON | Client must correct request payload |
| `401 Unauthorized` | Missing, expired, or tampered HMAC bearer token | Redirect to login |
| `403 Forbidden` | Valid token but insufficient role permissions or invalid PIN | Display permission denied |
| `404 Not Found` | Token number or department ID does not exist | Verify input data |
| `429 Too Many Requests`| Exceeded rate limiter threshold (e.g. brute force PIN) | Back off and retry |
| `500 Server Error` | Database I/O error or uncaught exception | Logged to `audit.log` |

---

## 6. Acceptance Criteria

- **`API-AC-01`**: All API endpoints return response within $< 50\text{ ms}$ under local database operation.
- **`API-AC-02`**: Unauthenticated calls to `/api/staff/*` or `/api/admin/*` are strictly blocked with `401 Unauthorized`.
- **`API-AC-03`**: Public endpoint `/api/public/board` never returns patient names or phone numbers under any circumstance.
- **`API-AC-04`**: Brute-force PIN rate limiter blocks clients after 6 failed attempts for a 15-minute window.
