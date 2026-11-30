# PRD 06 — Admin & Doctor Dashboard

## 1. Document Control
- **Document ID:** `PRD-06-ADMIN-DOCTOR`
- **Component Owner:** Keshava (Backend, Auth, Operations) & Jayesh (Frontend Dashboards, UI/UX)
- **Contributors:** Kamal (Voice & Notifications), Team Epoch Zero
- **Status:** APPROVED / PRODUCTION READY
- **Version:** 1.0.0
- **Last Updated:** 2026-11-30

---

## 2. Executive Summary & Objective

The **Admin & Doctor Dashboard** in MediFlow Voice (`/#/staff`) is the central operational portal through which hospital administrators, OPD receptionists, and consulting physicians supervise and govern patient throughput. 

Historically, public hospitals in India suffer from opaque desk queues, doctor cabin bottlenecks, and disconnects between the waiting lobby and consultation rooms. MediFlow Voice eliminates this by providing role-scoped, real-time reactive dashboards that allow:
1. **Reception Staff** to register patients, issue physical or SMS tokens, adjust priority categories (Elderly/Emergency), and monitor arrival rates.
2. **Consulting Doctors** to call next patients with a single click, pause/resume OPD sessions, mark patients as active, completed, or no-show, and view consultation durations.
3. **Hospital Administrators** to supervise department-wide queues, manage doctor cabin assignments, configure baseline consultation durations, review security audit logs, and trigger day-end queue rollovers.

---

## 3. Role-Based Access Matrix & Permissions

All dashboard access is strictly protected under Role-Based Access Control (RBAC) enforced by HMAC-SHA256 session tokens with 8-hour expiry.

| Capability / API Route | Admin (`ADMIN`) | Receptionist (`RECEPTION`) | Doctor (`DOCTOR`) | Unauthenticated |
| :--- | :---: | :---: | :---: | :---: |
| **Authenticate Staff** (`POST /api/auth/login`) | Yes | Yes | Yes | Public Login Endpoint |
| **Register Patient & Issue Token** (`POST /api/queue/register`) | Yes | Yes | No | Denied (403) |
| **View Department Queue** (`GET /api/staff/queue/:dept`) | Yes | Yes | Yes (Assigned Dept) | Denied (401) |
| **Call Next Patient** (`POST /api/staff/queue/call-next`) | Yes | Yes | Yes | Denied (401) |
| **Update Token Status** (`POST /api/staff/queue/update-status`) | Yes | Yes | Yes | Denied (401) |
| **Recall / Audio Announce** (`POST /api/staff/queue/recall`) | Yes | Yes | Yes | Denied (401) |
| **Toggle Doctor Availability** (`POST /api/staff/doctor/status`) | Yes | No | Yes (Self Only) | Denied (401) |
| **System Summary & Stats** (`GET /api/admin/summary`) | Yes | No | No | Denied (403) |
| **System Audit Logs** (`GET /api/admin/audit-logs`) | Yes | No | No | Denied (403) |
| **Department Management** (`POST /api/admin/departments`) | Yes | No | No | Denied (403) |
| **Manual Midnight Rollover** (`POST /api/admin/rollover`) | Yes | No | No | Denied (403) |

---

## 4. Architectural Sequence: Staff Login & Consultation Cycle

```mermaid
sequenceDiagram
    autonumber
    actor Staff as Doctor / Reception
    participant FE as Staff Dashboard (/#/staff)
    participant Auth as Auth Controller (/api/auth)
    participant StaffAPI as Staff Controller (/api/staff)
    participant DB as Atomic JSON DB (mediflow.json)
    participant TV as Public Board (/#/display)

    Staff->>FE: Enter username & password
    FE->>Auth: POST /api/auth/login { username, password }
    Auth->>DB: Query users.json / verify scrypt hash
    Auth-->>FE: 200 OK { token, user: { id, name, role, department } }
    FE->>FE: Store token in secure sessionStorage

    Note over Staff,FE: Doctor Enters OPD Cabin
    Staff->>FE: Click "Go Online / Available"
    FE->>StaffAPI: POST /api/staff/doctor/status { isAvailable: true }
    StaffAPI->>DB: Update doctor record
    StaffAPI-->>FE: 200 OK

    Note over Staff,FE: Doctor Calls Next Patient
    Staff->>FE: Click "Call Next (Agle Mariz Ko Bulayein)"
    FE->>StaffAPI: POST /api/staff/queue/call-next { doctorId, departmentId }
    StaffAPI->>DB: Advance token WAITING -> CALLED, set calledAt
    StaffAPI-->>FE: 200 OK { token: "G-102", patientName: "A*** K***" }
    TV->>StaffAPI: GET /api/public/board (long poll / refresh)
    Note over TV: TV Board Chimes & Announces Token G-102 Room 4

    Note over Staff,FE: Patient Enters & Consultation Completes
    Staff->>FE: Click "Mark Completed (Khatam Hua)"
    FE->>StaffAPI: POST /api/staff/queue/update-status { tokenId, status: "COMPLETED" }
    StaffAPI->>DB: Calculate duration, update rolling average, mark COMPLETED
    StaffAPI-->>FE: 200 OK { durationMinutes: 7.2 }
```

---

## 5. Detailed Component Specifications

### 5.1 Receptionist Workflow & Desk Module
- **Requirement ID:** `ADMIN-001`
- **Component:** `ReceptionDeskView.tsx`
- **Functionality:**
  - Fast-registration form: Patient Name, Mobile Number (optional), Age, Gender, Department selection, and Priority Tier (`NORMAL`, `SENIOR`, `EMERGENCY`).
  - Instant token generation with 4-digit security PIN printed on standard 58mm thermal slip or rendered onscreen with QR code.
  - Live table showing active registrations grouped by department with color-coded status badges (`WAITING`, `CALLED`, `IN_CONSULTATION`, `NO_SHOW`).
  - Search and filter bar for locating patients by Token Number or masked phone number.

### 5.2 Doctor Cabin Console (`DoctorCabinView.tsx`)
- **Requirement ID:** `ADMIN-002`
- **Component:** `DoctorCabinView.tsx`
- **Functionality:**
  - **Doctor State Toggle:** Switch between `AVAILABLE`, `ON_BREAK`, `OFFLINE`, and `EMERGENCY`. When set to `ON_BREAK`, waiting times for this doctor's department automatically recalibrate to reflect temporary unavailability.
  - **Single-Click "Call Next":** Automatically fetches the highest priority, earliest registered waiting token.
  - **Active Patient Banner:** Prominently displays Token Number (e.g., `G-104`), Patient Name (masked for privacy), Age, Gender, and consultation stopwatch timer.
  - **Status Transitions:**
    - `START_CONSULTATION`: Patient enters cabin; status changes to `IN_CONSULTATION`.
    - `COMPLETE`: Consultation finished; logs completed timestamp and triggers average duration recalibration.
    - `NO_SHOW`: If patient fails to arrive after 3 audio announcements, doctor marks `NO_SHOW`. Token is moved to deferred holding queue.
    - `RECALL`: Triggers immediate re-announcement on the public TV display in trilingual format.

### 5.3 Administrative Supervision & System Operations
- **Requirement ID:** `ADMIN-003`
- **Component:** `AdminDashboardView.tsx`
- **Functionality:**
  - **Real-Time KPI Strip:** Total Patients Today, Currently Waiting, Consultations In Progress, Average Wait Time (minutes), and Total Completed.
  - **Doctor Load Balancer:** Displays each cabin's queue depth and average consultation time to detect bottleneck cabins.
  - **Department Configurator:** Allows editing baseline consultation duration (default: 8 minutes) and buffer variance per department (Cardiology: 15 min, General Medicine: 8 min, Orthopedics: 10 min).
  - **Security Audit Viewer:** Real-time log table tracking logins, token status transitions, administrative overrides, and IP addresses.
  - **Rollover & Archival Trigger:** Manual emergency button to force daily rollover in case the automated midnight cron requires manual intervention.

---

## 6. API Route Contract

### 6.1 `POST /api/auth/login`
- **Headers:** `Content-Type: application/json`
- **Request Body:**
```json
{
  "username": "dr.sharma",
  "password": "CabinPassword@123"
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "doc-01",
    "name": "Dr. Sharma",
    "role": "DOCTOR",
    "departmentId": "dept-general",
    "roomNumber": "Cabin 4"
  }
}
```

### 6.2 `POST /api/staff/queue/call-next`
- **Headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Request Body:**
```json
{
  "departmentId": "dept-general",
  "doctorId": "doc-01",
  "roomNumber": "Cabin 4"
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Token called successfully",
  "token": {
    "id": "tok-7890",
    "tokenNumber": "G-102",
    "status": "CALLED",
    "calledAt": "2026-11-30T10:45:00.000Z",
    "roomNumber": "Cabin 4",
    "doctorName": "Dr. Sharma",
    "patientName": "R*** K***"
  }
}
```

### 6.3 `POST /api/staff/queue/update-status`
- **Headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Request Body:**
```json
{
  "tokenId": "tok-7890",
  "status": "COMPLETED",
  "notes": "Routine viral consultation; prescribed medications."
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "tokenId": "tok-7890",
  "newStatus": "COMPLETED",
  "completedAt": "2026-11-30T10:52:14.000Z",
  "durationMinutes": 7.23
}
```

---

## 7. Data Integrity & Concurrency Safeguards

1. **Race Condition Prevention:** Multiple receptionists or doctors operating simultaneously cannot assign the same token or double-call a patient. All mutations pass through an atomic database lock (`db.ts` file serialization with `.tmp` swap).
2. **Deterministic Sort Order:** The "Call Next" algorithm queries tokens where `status == 'WAITING'` ordered by:
   1. `priorityWeight` DESC (`EMERGENCY: 100`, `SENIOR: 50`, `NORMAL: 10`)
   2. `registeredAt` ASC (First In, First Out within tier)
3. **No-Show Recovery:** Patients marked `NO_SHOW` are not permanently deleted; their status is preserved so reception can re-activate them to `WAITING` with their original token number if they arrive late.

---

## 8. Acceptance Criteria

- **`ADMIN-AC-01`**: Receptionist can register a patient and generate a valid token within 15 seconds.
- **`ADMIN-AC-02`**: Doctor clicking "Call Next" triggers an immediate status change from `WAITING` to `CALLED`, reflecting on the TV display within 500ms.
- **`ADMIN-AC-03`**: An unauthenticated user or patient attempting to call `/api/staff/*` receives an immediate `401 Unauthorized`.
- **`ADMIN-AC-04`**: Doctor completing a consultation updates the department's rolling average duration within `mediflow.json`.
- **`ADMIN-AC-05`**: Admin can view the full security audit log with timestamps and user IDs.
