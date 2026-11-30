# PRD 08 — Frontend & Progressive Web App (PWA)

## 1. Document Control
- **Document ID:** `PRD-08-FRONTEND-PWA`
- **Component Owner:** Jayesh (Frontend, UI/UX, PWA, Notifications) & Kamal (Voice UI & Web Speech)
- **Contributors:** Keshava (API Integration), Team Epoch Zero
- **Status:** APPROVED / PRODUCTION READY
- **Version:** 1.0.0
- **Last Updated:** 2026-11-30

---

## 2. Executive Summary & Objective

The **Frontend & Progressive Web App (PWA)** of MediFlow Voice delivers an ultra-accessible, multilingual, high-performance interface designed specifically for public Indian healthcare facilities.

Patients in OPD waiting rooms experience varying degrees of digital literacy, linguistic diversity, visual impairment, and volatile mobile network connectivity (2G/3G/spotty 4G). The MediFlow Voice frontend is engineered to solve these challenges through:
1. **Zero-Friction Access:** No app store download required; patients access the application directly via browser or install it instantly as a lightweight PWA ($< 1.5\text{ MB}$).
2. **Prominent Multilingual Voice Orb:** An interactive, animated pulsating microphone orb that allows one-tap spoken interactions in Hindi, Marathi, and English.
3. **Dedicated TV Display Mode (`/#/display`):** A fullscreen, high-contrast digital signage board engineered for 55"+ OPD lobby monitors with acoustic chimes and visual blink animations.
4. **Staff Management Console (`/#/staff`):** A modular, tablet- and desktop-optimized workspace for receptionists, doctors, and administrators.
5. **Offline Shell Resilience:** Powered by a custom Service Worker caching static assets, ensuring the interface renders instantly even during network drops.

---

## 3. Technology Stack & Directory Structure

- **Framework:** React 18 (TypeScript) with Vite bundling
- **Styling:** Tailwind CSS with custom healthcare palette and CSS animation keyframes
- **Routing:** HashRouter (`react-router-dom`) to ensure static file compatibility and prevent 404s on subpaths
- **State Management:** React Context + Custom Hooks (`useVoiceAssistant`, `useQueue`, `useAuth`)
- **PWA Specs:** Web App Manifest (`manifest.json`), Service Worker (`sw.js`), standalone display mode
- **Audio & Media:** Web Audio API (synthesizer chimes), Web Speech API (`webkitSpeechRecognition`, `speechSynthesis`)

### Directory Organization (`frontend/src/`)
```
frontend/
├── public/
│   ├── favicon.ico
│   ├── manifest.json
│   ├── sw.js
│   └── icons/
├── src/
│   ├── components/
│   │   ├── VoiceOrb.tsx           # Pulsing voice interaction orb
│   │   ├── LanguageSwitcher.tsx   # En / Hi / Mr selector
│   │   ├── QueueCard.tsx          # Real-time token status card
│   │   ├── NotificationBanner.tsx # 10-minute warning alert
│   │   └── AudioChime.ts          # Web Audio API chime generator
│   ├── pages/
│   │   ├── PatientHome.tsx        # Patient voice & queue check portal
│   │   ├── StaffDashboard.tsx     # Staff login, doctor cabin & reception
│   │   └── PublicBoard.tsx        # Fullscreen lobby TV signage
│   ├── services/
│   │   ├── api.ts                 # Typed fetch client with auth interceptor
│   │   ├── speechRecognition.ts   # STT browser client
│   │   └── speechSynthesis.ts     # TTS audio playback handler
│   ├── i18n/
│   │   ├── en.json
│   │   ├── hi.json
│   │   └── mr.json
│   ├── App.tsx
│   └── main.tsx
```

---

## 4. Architectural Sequence: PWA Initialization & Live Queue Polling

```mermaid
sequenceDiagram
    autonumber
    actor Patient as OPD Patient
    participant Browser as Mobile Browser / PWA
    participant SW as Service Worker (sw.js)
    participant Cache as CacheStorage
    participant API as MediFlow Backend (/api)

    Patient->>Browser: Opens MediFlow Voice URL or PWA icon
    Browser->>SW: Intercept fetch request
    SW->>Cache: Check for cached app shell (HTML/JS/CSS)
    alt Cache Hit
        Cache-->>SW: Return cached shell
        SW-->>Browser: Instant render (< 200ms)
    else Cache Miss
        SW->>API: Fetch from origin
        API-->>SW: App shell bundle
        SW->>Cache: Store in 'mediflow-v1'
        SW-->>Browser: Render app shell
    end

    Note over Browser: Patient checks token status
    Browser->>API: GET /api/queue/status?token=G-104&pin=9821
    API-->>Browser: 200 OK { token: "G-104", status: "WAITING", estimatedWaitMinutes: 14 }
    Browser->>Browser: Render QueueCard with live countdown
    
    loop Every 5 Seconds (Reactive Polling)
        Browser->>API: GET /api/queue/status?token=G-104&pin=9821
        API-->>Browser: 200 OK { status: "WAITING", estimatedWaitMinutes: 9 }
        Browser->>Browser: Detect Wait <= 10m -> Render NotificationBanner
    end
```

---

## 5. Core Component Specifications

### 5.1 The Voice Orb (`VoiceOrb.tsx`)
- **Requirement ID:** `FE-001`
- **Visual States:**
  - `IDLE`: Subtle gentle pulse, cyan/blue glow, microphone icon.
  - `LISTENING`: Expanding concentric rings, pulsating neon emerald/cyan wave reflecting microphone input level.
  - `PROCESSING`: Rotating gradient spinner indicating backend intent matching or NLP resolution.
  - `SPEAKING`: Waveform vibration animation synchronized with TTS audio playback.
  - `ERROR`: Amber/Red pulse with gentle retry prompt.
- **Accessibility:** Large touch target ($80 \times 80\text{ px}$ minimum), high-contrast borders, full keyboard navigation (`Spacebar` / `Enter` to toggle), ARIA attributes (`aria-label="Activate voice assistant"`, `role="button"`).

### 5.2 Patient Portal & Token Card (`PatientHome.tsx`, `QueueCard.tsx`)
- **Requirement ID:** `FE-002`
- **Functionality:**
  - Single-field input for Token Number and 4-digit PIN (or auto-populated via QR scan).
  - High-visibility status card displaying:
    - **Token Number:** Extra large font (36pt bold).
    - **Current Queue Position:** e.g., "3 patients ahead of you".
    - **Estimated Wait Time:** Live countdown timer with color shift (Green $>15\text{m}$, Amber $5\text{--}15\text{m}$, Red $<5\text{m}$).
    - **Assigned Room & Doctor:** Cabin number and physician name.
    - **Doctor Status:** "Doctor is in cabin" or "Doctor is on 10-minute break".

### 5.3 Public Lobby TV Board (`PublicBoard.tsx`)
- **Requirement ID:** `FE-003`
- **Functionality:**
  - High-contrast dark-mode theme optimized for long-distance readability across crowded waiting halls.
  - Multi-column grid showing:
    - `NOW SERVING` (Active tokens inside doctor cabins with room numbers).
    - `UP NEXT` (Tokens in positions 1 to 5).
    - `DEPARTMENT` and `DOCTOR` status.
  - Auto-scrolling carousel if total active tokens exceed visible viewport height.
  - Web Audio API integration: executes dual-tone bell chime on every state change from `WAITING` to `CALLED`.

---

## 6. Progressive Web App (PWA) Configuration

### 6.1 Web App Manifest (`manifest.json`)
```json
{
  "name": "MediFlow Voice - OPD Queue Assistant",
  "short_name": "MediFlow",
  "start_url": "/#/",
  "display": "standalone",
  "background_color": "#0f172a",
  "theme_color": "#0ea5e9",
  "orientation": "portrait-primary",
  "icons": [
    {
      "src": "/icons/icon-192x192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-512x512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any maskable"
    }
  ]
}
```

### 6.2 Service Worker Caching Policy (`sw.js`)
- **Static Assets (`cache-first`):** HTML, CSS, JavaScript, Web Fonts, and SVG icons cached permanently under cache bucket `mediflow-static-v1`.
- **API Requests (`network-first` with timeout):** Network calls to `/api/queue/*` and `/api/public/*` query the server; if network fails within 2.5 seconds, falls back to locally cached queue state with an "Offline - Reconnecting" warning indicator.

---

## 7. Accessibility & Performance Benchmarks

1. **Lighthouse Performance Score:** Target $\ge 90$ on Mobile (First Contentful Paint $< 1.2\text{s}$, Time to Interactive $< 2.0\text{s}$).
2. **WCAG 2.1 AA Compliance:** Minimum color contrast ratio of 4.5:1 for standard text and 3:1 for large text.
3. **Touch Targets:** All interactive buttons have a minimum footprint of $48 \times 48\text{ dp}$.

---

## 8. Acceptance Criteria

- **`FE-AC-01`**: Application loads and renders the interactive home screen in $< 1.5$ seconds on simulated 3G networks.
- **`FE-AC-02`**: Clicking the Voice Orb toggles microphone listening state and provides immediate visual feedback.
- **`FE-AC-03`**: Switching language between English, Hindi, and Marathi updates all text strings without reloading the page.
- **`FE-AC-04`**: Public TV board (`/#/display`) remains active indefinitely without memory leaks or UI freeze over 12 hours of continuous operation.
