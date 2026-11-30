# PRD 07 — Notification & Reminder System

## 1. Document Control
- **Document ID:** `PRD-07-NOTIFICATION-REMINDER`
- **Component Owner:** Keshava (Backend Triggers & State) & Jayesh (Frontend Banners & Chimes)
- **Contributors:** Kamal (Voice & Audio Synthesis), Team Epoch Zero
- **Status:** APPROVED / PRODUCTION READY
- **Version:** 1.0.0
- **Last Updated:** 2026-11-30

---

## 2. Executive Summary & Objective

The **Notification and Reminder System** is the proactive communication backbone of MediFlow Voice. In public healthcare environments, patient anxiety, crowded corridors, and missed turns are predominantly caused by a lack of timely information. 

Patients often step away from noisy waiting rooms to get water, visit pharmacies, or use restrooms. If their token is called while absent, it causes doctor idle time and queue disruption. MediFlow Voice solves this through an automated, multi-tiered alerting architecture:
1. **The 10-Minute Proactive Alert:** Automatically triggered when a patient's estimated wait time drops below 10 minutes, prompting them to move near the consultation cabin.
2. **The "Turn Next" (Immediate) Alert:** Dispatched when the patient is currently in position 1 or has just been called by the doctor.
3. **Lobby TV Audio-Visual Announcements:** Dual-frequency acoustic chime followed by trilingual speech announcements (English, Hindi, Marathi) and flashing high-contrast banners on the public display.
4. **Omnichannel Notification Adapter:** Architecture designed to emit Webhook payloads for SMS / WhatsApp gateways without coupling the core queue engine to third-party telecommunication providers.

---

## 3. Notification Tier Architecture & Trigger Matrix

```mermaid
flowchart TD
    subgraph Trigger Engine
        TE1[Queue Advance Event] --> EC[Evaluation Controller]
        TE2[Doctor Call Next Event] --> EC
        TE3[Timer / Recalibration Loop] --> EC
    end

    subgraph Evaluation Rules
        EC --> R1{Estimated Wait <= 10m & Not Notified?}
        EC --> R2{Queue Position == 1?}
        EC --> R3{Status == CALLED?}
    end

    subgraph Dispatch Channels
        R1 -- Yes --> CH1[10-Minute Warning Event]
        R2 -- Yes --> CH2[Approaching Turn Event]
        R3 -- Yes --> CH3[Immediate Call Event]

        CH1 --> UI1[Patient PWA Warning Banner & Voice Reminder]
        CH1 --> WH1[SMS / WhatsApp Webhook Adapter]

        CH2 --> UI1
        CH2 --> WH1

        CH3 --> TV[Lobby TV Screen & Audio Chime]
        CH3 --> UI2[Patient Screen Modal: Proceed to Cabin]
        CH3 --> TTS[Multilingual Speech Announcement]
    end
```

| Alert Level | Trigger Condition | Target Audience | Primary Channel | Voice/Acoustic Element |
| :--- | :--- | :--- | :--- | :--- |
| **Notice 1: Queue Joined** | Token registered successfully | Registered Patient | PWA Screen / Thermal Slip / SMS | Voice Confirmation in native language |
| **Notice 2: Approaching (10m Warning)** | Estimated wait drops $\le 10$ minutes | Patient | In-app visual banner, audio prompt | "आपकी बारी लगभग 10 मिनट में आने वाली है। कृपया ओपीडी के पास आएं।" |
| **Notice 3: Next in Line** | Position becomes 1 ($N=1$) | Patient | Screen vibration + high-contrast alert | "You are next in line. Please be ready outside Cabin X." |
| **Notice 4: Doctor Called** | Doctor clicks "Call Next" | Patient & Public Lobby | Public TV display + Patient screen | 800Hz / 1000Hz chime + Trilingual TTS announcement |
| **Notice 5: Recall / Final Call** | Doctor clicks "Recall" | Patient & Public Lobby | Screen pulsing banner + Public audio | Urgent chime repeat with room flashing red |

---

## 4. Technical Specifications & Requirements

### 4.1 10-Minute Warning Logic & State Machine
- **Requirement ID:** `NOTIF-001`
- **Specification:**
  - Every token tracks notification state flags in `mediflow.json`:
    ```typescript
    interface TokenNotificationState {
      warned10Min: boolean;
      warned10MinTimestamp?: string;
      notifiedCalled: boolean;
      notifiedCalledTimestamp?: string;
      recallCount: number;
    }
    ```
  - When wait-time calculation computes $T_{\text{wait}} \le 10$ and `warned10Min === false`, the system:
    1. Sets `warned10Min = true` and records `warned10MinTimestamp`.
    2. Writes an event to `audit.log`.
    3. Emits an event payload to the connected patient session via SSE / Polling response.
    4. Triggers the Webhook dispatcher if a patient phone number is present.

### 4.2 Lobby Display Audio-Visual Dispatch
- **Requirement ID:** `NOTIF-002`
- **Specification:**
  - When the TV display (`/#/display`) detects a new token in state `CALLED` or an increment in `recallCount`:
    1. **Audio Chime:** Plays a synthesized Web Audio API two-tone bell sequence ($f_1 = 587.33\text{ Hz}$ [D5], $f_2 = 880.00\text{ Hz}$ [A5]) using standard gain envelope to pierce waiting room ambient noise without harshness.
    2. **Speech Synthesis:** Calls the configured browser TTS or Sarvam audio engine to announce:
       - **English:** `"Token G 1 0 4, please proceed to Cabin 3."`
       - **Hindi:** `"टोकन जी एक शून्य चार, कृपया केबिन तीन में जाएं।"`
       - **Marathi:** `"टोकन जी एक शून्य चार, कृपया केबिन तीन मध्ये या."`
    3. **Visual Flash:** The calling row pulses in neon cyan/gold for 12 seconds with high contrast typography for visually impaired patients.

### 4.3 Webhook & Telecommunication Abstraction
- **Requirement ID:** `NOTIF-003`
- **Specification:**
  - To prevent vendor lock-in with telecommunication aggregators (Twilio, Gupshup, Fast2SMS), the backend implements an asynchronous webhook dispatcher:
  ```typescript
  interface NotificationWebhookPayload {
    eventId: string;
    eventType: 'TOKEN_REGISTERED' | 'WAIT_10_MIN' | 'TOKEN_CALLED';
    timestamp: string;
    token: {
      number: string;
      department: string;
      roomNumber: string;
      doctorName: string;
      estimatedMinutes: number;
    };
    recipient: {
      phone?: string;
      language: 'en' | 'hi' | 'mr';
    };
    renderedMessage: string;
  }
  ```
  - When configured in `.env` (`NOTIFICATION_WEBHOOK_URL`), outgoing HTTP POST requests dispatch fire-and-forget payloads with HMAC signature headers for downstream delivery.

---

## 5. Trilingual Notification Message Catalog

| Key | English Template | Hindi Template | Marathi Template |
| :--- | :--- | :--- | :--- |
| `WAIT_10_MIN` | "Your turn (Token {token}) is expected in about 10 minutes at {room}. Please stay near the room." | "आपकी बारी (टोकन {token}) लगभग 10 मिनट में {room} में आने वाली है। कृपया केबिन के पास रहें।" | "आपली पाळी (टोकन {token}) अंदाजे 10 मिनिटांत {room} येथे येणार आहे. कृपया खोलीच्या जवळ रहा." |
| `TOKEN_CALLED` | "Token {token}, please proceed immediately to {room} for Dr. {doctor}." | "टोकन {token}, कृपया तुरंत डॉ. {doctor} के लिए {room} में जाएं।" | "टोकन {token}, कृपया त्वरित डॉ. {doctor} यांच्यासाठी {room} मध्ये जा." |
| `DOCTOR_DELAY` | "Dr. {doctor} is attending to an emergency. Your wait time has been updated." | "डॉ. {doctor} आपातकालीन मरीज देख रहे हैं। आपका प्रतीक्षा समय अपडेट किया गया है।" | "डॉ. {doctor} आपत्कालीन रुग्ण पाहत आहेत. आपली प्रतीक्षा वेळ अद्यतनित केली आहे." |

---

## 6. Resilience & Anti-Flood Policies

1. **De-duplication Guarantee:** A patient can receive the 10-minute alert at most ONCE per registration lifecycle. Fluctuation of queue calculations (e.g., dropping from 11m to 9m, then rising back to 12m due to a doctor break) does not re-trigger the 10-minute warning.
2. **Audio Overlap Prevention:** The lobby TV maintains an internal announcement FIFO queue. If Doctor 1 and Doctor 2 call patients simultaneously, the TV executes Audio Announcement 1 completely, enforces a 1.5-second silence gap, and then executes Audio Announcement 2.
3. **Graceful Degradation:** If browser audio is muted or blocked by autoplay security policies, the screen renders a prominent visual "Unmute Audio" button, while all visual banners and high-contrast flashes continue uninterrupted.

---

## 7. Acceptance Criteria

- **`NOTIF-AC-01`**: A patient whose wait time drops to $\le 10$ minutes receives a visual alert banner within 5 seconds.
- **`NOTIF-AC-02`**: Lobby TV triggers a two-tone acoustic chime and trilingual announcement whenever a doctor calls a token.
- **`NOTIF-AC-03`**: No patient receives duplicate 10-minute warnings under queue fluctuation conditions.
- **`NOTIF-AC-04`**: System produces structured audit logs for every generated notification event.
