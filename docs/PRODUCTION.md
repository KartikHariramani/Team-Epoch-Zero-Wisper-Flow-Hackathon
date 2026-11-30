# MediFlow Voice — Running it in a real hospital

This is the operating guide. The product is a **queue system**: it never stores clinical records, diagnoses or prescriptions.

## 1. Who uses what

| Person | Opens | Signs in? | Can do |
|---|---|---|---|
| Patient / family | `https://<host>/` on their phone | No — uses **token + 4-digit PIN** from the slip | See own position and wait, hear/see the call, release own waiting token, optionally take a token (if `REGISTRATION_MODE=open`) |
| Receptionist | `/#/staff` | Yes (role RECEPTION) | Register walk-ins, print slip with PIN, set priority/emergency (reason required), move to another doctor, cancel, re-queue no-shows, reissue lost PIN, mark a doctor on break |
| Doctor | `/#/staff` | Yes (role DOCTOR, linked to one doctor) | Only their own queue: call next → start → complete (or *Complete & call next*), announce again, mark not-present, go on break |
| Admin | `/#/staff` | Yes (role ADMIN) | Everything reception does, plus departments, doctors, staff accounts, audit log, daily report/CSV |
| Waiting-hall TV | `/#/display` | No | Token numbers only: now serving, next up, doctor on break. Tap **Enable sound** once for chime + EN/HI/MR announcements |

## 2. Daily workflow

1. **Morning**: nothing to do. Tokens restart at `X-001` at local midnight (`HOSPITAL_TZ`). Yesterday's unfinished tokens are auto-cancelled and archived.
2. **Patient arrives**: reception registers them (or they take a token on their phone). The slip shows token, doctor/room, estimated wait and the **PIN**.
3. **Doctor presses _Call next patient_** → the TV chimes and announces in three languages, the patient's phone speaks and shows a green banner, and (if configured) an SMS is sent.
4. Patient does not come → **Announce again** (counts how many times), then **Not present**. If they show up later, reception or the doctor presses **Re-queue** (they go to the back of their priority class).
5. **Start consultation** → **Complete** (or **Complete & call next**). Real consultation durations refine the wait estimate during the day.
6. **Emergency / senior / pregnant**: reception sets *Priority* or *Emergency* with a reason. They are called ahead of normal patients. Every override is in the audit log.

## 3. Going live checklist

1. Copy `.env.example` to `.env` and set `HOSPITAL_NAME`, `HOSPITAL_TZ`, `SESSION_SECRET`, and `TRUST_PROXY=true`. Leave `SEED_DEMO=false`.
2. Install dependencies with `npm install` in `backend` and `frontend`, then run `npm run build` in each. Start the backend with `npm start` from `backend` and serve `frontend/dist` over HTTPS with your web server, proxying `/api` to port 5000. The first-run admin password is printed in the backend terminal. Stop the backend and run `npm run admin:reset -- admin` from `backend` to reset an existing account.
3. **Put HTTPS in front.** Browsers only allow the microphone and installing the app over HTTPS (or localhost). Configure your web server to serve the built frontend and forward `/api/*` to the Node backend.
4. Sign in as admin → change the password → *Departments* → *Doctors* → *Staff accounts* (give each doctor and receptionist their own login; temporary passwords are shown once and must be changed at first sign-in).
5. Open `/#/display` on the lobby TV (kiosk-mode browser) and press **Enable sound**.
6. Print a poster with the QR code of `https://queue.yourhospital.in/` for patients.
7. Back up `backend/data/` (it contains the queue database, audit log, archives, and backups). The server also keeps hourly snapshots for `BACKUP_KEEP_DAYS`.

## 4. Privacy & security model (what is and is not protected)

* **Public screens and APIs never show names, phones or PINs.** The lobby board and `/api/public/*` expose token numbers only.
* Patients prove ownership with token + PIN; wrong guesses are rate-limited (6 per token / 10 min) and errors don't reveal whether a token exists. PINs are stored only as keyed hashes. Voice queries use the same proof — saying someone else's token number reveals nothing.
* Staff sign in with scrypt-hashed passwords, 12 h sessions, 15-minute inactivity logout in the browser, lockout after 5 failed sign-ins, immediate revocation on password change/deactivation. Roles are enforced on the **server**; a doctor cannot touch another doctor's patients.
* Every staff action (sign-in, registration, call, priority change, cancel, transfer, PIN reissue, admin changes) is appended to `audit.log`.
* **Data minimisation:** at midnight all patient names/phones are deleted; only an anonymous record (token, times, doctor, status) is archived for reports. Reports never contain names.
* Not provided (decide with your IT/compliance team): TLS termination (use the proxy above), disk encryption of the data directory, SMS provider contract, data-protection notices/consent text, multi-server deployment (single process + file database: fine for one hospital OPD, not for horizontal scaling).
* **Voice recognition caveat:** the browser's built-in speech recognition (Chrome/Edge) typically sends audio to the browser vendor's cloud service. Patients are never forced to use it — every voice feature has a tap/typing alternative — but mention this in your privacy notice, or disable the mic if your policy forbids it.

## 5. SMS / WhatsApp alerts (optional)

Set `NOTIFY_WEBHOOK_URL`. For each *called* and *about 10 minutes away* event of a patient who gave a phone number, the server POSTs JSON `{event, to, language, message, tokenNumber, hospital}` (header `X-Webhook-Secret` if set) and retries up to 3 times. Write a small adapter in front of your SMS gateway; no provider keys live in this app. Alerts fire from a background timer, so they do not depend on the patient's app being open.

## 6. Environment variables

See `.env.example` (every variable is documented there).

## 7. Known limits

* Single instance, file-based storage, in-memory rate limiting (resets on restart).
* Wait times are estimates: `(patients ahead × doctor's learned average) + remaining time of the current consultation`; the average is learned from today's completed consultations after the first 3.
* No appointment booking, billing or medical records — by design.
* Give every person their own account; shared logins defeat the audit log.
