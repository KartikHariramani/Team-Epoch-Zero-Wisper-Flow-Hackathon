# PRD 01 — Product Overview & Strategic Scope

> **Document ID:** `PRD-01`  
> **Status:** Approved / Implemented Base  
> **Target Release:** v2.1.0  
> **Product Category:** Healthcare Outpatient Queue Management & Accessibility  

---

## 1. Product Vision

To transform chaotic outpatient departments (OPDs) in multilingual hospitals into calm, transparent, and voice-assisted environments where age, illiteracy, visual impairment, or regional dialect never prevent a patient from receiving timely and dignified healthcare.

---

## 2. Problem Statement & Hospital Reality

In public and private hospitals across India and developing healthcare regions:
1. **Severe Front-Desk Congestion:** Patients and anxious attendants repeatedly crowd reception desks asking *"Mera number kab aayega?"* or *"Mere aage kitne log hain?"*, causing staff fatigue and verbal friction.
2. **Digital Literacy & Language Barriers:** Standard hospital apps and distant electronic display boards rely heavily on English text and complex menus that elderly, rural, or stressed patients cannot comprehend.
3. **Chaotic Lobby Waiting:** Patients miss token calls when walking away for drinking water or pharmacy visits because announcements are noisy, unlocalized, or only shown on distant screens.
4. **Unpredictable Consultation Delays:** Static queue numbers fail to communicate real waiting times. If a doctor handles an emergency, waiting patients grow frustrated without proactive, dynamic wait updates.

---

## 3. The MediFlow Voice Solution

MediFlow Voice provides a comprehensive tri-screen digital queue platform:
- **Patient Web App (`/`):** A voice-first, high-contrast mobile interface where patients tap a large microphone and ask queries in **Hindi**, **Marathi**, or **English**. The assistant responds with natural speech and visual cards based strictly on factual hospital records.
- **Staff Operations Portal (`/#/staff`):** Role-based interface for Receptionists, OPD Doctors, and Administrators to register walk-ins, print slips with secure PINs, manage doctor queues, call patients, and review audit trails.
- **Public Lobby Display (`/#/display`):** Privacy-safe TV display showing token numbers, current room calls, and multi-language spoken callouts with audio chimes.

---

## 4. Product Objectives & Key Results (OKRs)

| Objective | Key Result (KR) | Implementation Mechanism | Status |
| :--- | :--- | :--- | :--- |
| **Eliminate Literacy Friction** | 100% of core patient inquiries answerable via speech in $\le 2$ seconds. | Web Speech API + Sarvam AI Cloud TTS/STT fallback with Devanagari regex NLP. | `Implemented` |
| **Zero Anonymous PII Exposure** | 0% patient names or phone numbers exposed on public screens or open APIs. | Public board only shows tokens (`G-101`); patient data requires Token + 4-digit PIN. | `Implemented` |
| **Self-Correcting Wait Transparency** | Dynamic wait-time calculations within 15% variance of actual consult durations. | Learned dynamic average based on the last 10 completed consultations today. | `Implemented` |
| **Zero Infrastructure Headaches** | Operates standalone without external cloud dependencies or database daemons. | Single Node.js server with crash-safe file-backed atomic JSON persistence. | `Implemented` |

---

## 5. Scope Definition

### In Scope (Current Implementation)
- **Token Self-Service & Walk-In Registration:** Support for patient mobile self-registration (`REGISTRATION_MODE=open`) and staff counter registration with slips.
- **Daily Rollover:** Automatic token counter reset at local midnight (`HOSPITAL_TZ`) with anonymous daily archival.
- **Multilingual Support:** High-accuracy intent detection and speech synthesis in Hindi (`hi-IN`), Marathi (`mr-IN`), and English (`en-IN`).
- **Role-Based Access Control:** Dedicated permissions for `ADMIN`, `RECEPTION`, and `DOCTOR`.
- **Privacy Protection:** 4-digit hashed PIN required for patient queue tracking; brute-force rate-limiting.
- **Public Lobby TV View:** Kiosk-ready display with audible multi-lingual announcements.

### Out of Scope (Explicit Non-Goals)
- **Electronic Health Records (EHR):** MediFlow Voice is strictly a queue management platform; it does not store diagnoses, prescriptions, or clinical medical history.
- **Direct Telephony / Automated GSM Calls:** Outbound phone calls are outside scope; webhooks are provided for hospital SMS/WhatsApp gateways.
- **Payment Processing:** Cashier billing and payment collection remain on hospital billing systems.

---

## 6. High-Level Requirements Matrix

| ID | Title | Summary | Priority | Status |
| :--- | :--- | :--- | :---: | :---: |
| `PROD-001` | Voice Inquiries | Patients speak queries in Hindi, Marathi, or English and hear live queue responses. | P0 | `Implemented` |
| `PROD-002` | PIN Verification | Patient queue lookups require Token Number + 4-digit PIN to prevent unauthorized snooping. | P0 | `Implemented` |
| `PROD-003` | Dynamic Wait Estimation | Wait times calculate from doctor's learned pace and remaining consultation elapsed time. | P0 | `Implemented` |
| `PROD-004` | Lobby TV Sound Kiosk | Lobby board broadcasts tri-lingual audio announcements with chime. | P1 | `Implemented` |
| `PROD-005` | Outbound Alert Webhooks | Server dispatches HTTP webhooks when a patient is called or within 10 minutes. | P1 | `Implemented` |
