# MediFlow Voice — Secret Management Standard & Practices

## 1. Objective & Scope

This standard governs the creation, storage, transmission, and rotation of all secrets, credentials, API keys, and cryptographic seeds utilized by the **MediFlow Voice** platform.

Every contributor (Kamal, Keshava, Jayesh, and community developers) must adhere to these policies to prevent credential leaks and unauthorized access.

---

## 2. Core Secret Management Rules

1. **Zero Hardcoded Secrets:**
   - No production, development, or demo passwords may ever be hardcoded into source code, build scripts, templates, or tests.
   - Any static fallback string (e.g. `process.env.STAFF_PASSWORD || '...'`) is strictly forbidden.
2. **Environment-Driven Configuration:**
   - All runtime secrets must be injected through process environment variables (`process.env`) or secure container secret vaults.
3. **Strict Git Exclusion:**
   - `.env` and all environment files (`.env.local`, `.env.production`, etc.) must be excluded in `.gitignore` and never committed to version control.
4. **Mandatory Secret Scanning:**
   - Developers must execute `npm run security:check` in `backend` before committing code.

---

## 3. Environment Variable Specification

The application consumes the following environment variables:

| Variable | Required in Prod | Description | Safe Default / Generation |
| :--- | :---: | :--- | :--- |
| `PORT` | No | Server listener port | `5000` |
| `HOSPITAL_NAME` | No | Display name of the hospital facility | `"MediFlow Hospital"` |
| `HOSPITAL_TZ` | Yes | Local hospital time zone (governs rollover) | `"Asia/Kolkata"` |
| `SESSION_SECRET` | Recommended | HMAC secret for staff session signatures | Generated dynamically if omitted |
| `ADMIN_USERNAME` | No | Superuser account name | `"admin"` |
| `ADMIN_PASSWORD` | No | Admin password override on first run | Randomly generated and logged once if omitted |
| `STAFF_PASSWORD` | No | Initial staff password override (Dev only) | Empty by default; random generation per user |
| `DEMO_PASSWORD` | No | Demo seed password (Dev only) | Empty by default; random generation per user |
| `SARVAM_API_KEY` | Optional | API key for Sarvam AI Indic TTS | Empty (falls back to Web Speech) |
| `NOTIFY_WEBHOOK_URL`| Optional | Outbound webhook endpoint for SMS/WhatsApp | Empty (disabled) |
| `NOTIFY_WEBHOOK_SECRET`| Optional | HMAC signature secret for webhook payloads | Empty |

---

## 4. The `.env.example` Standard

The repository provides a tracked `.env.example` file that serves as a template:
- **Rule 1:** Only define variable names, helpful inline documentation, and empty values (or non-sensitive operational defaults like `PORT=5000` or `HOSPITAL_TZ=Asia/Kolkata`).
- **Rule 2:** Never include actual passwords, realistic-looking API tokens, or dummy passwords that match credential scanners.
- **Rule 3:** Do not commit commented-out real passwords as examples.

---

## 5. `.gitignore` Policy

The root `.gitignore` file enforces comprehensive rejection of secret-bearing files:

```gitignore
# Local Environment & Secrets
.env
.env.*
!.env.example
*.pem
*.key
*.cert
```

Contributors must never use `git add -f` to bypass `.gitignore` on environment files.

---

## 6. Credential Rotation Procedures

When a secret, session key, or account password is compromised, execute rotation immediately:

### 6.1 Rotating Staff / Admin Passwords
1. **Via UI (Recommended):**
   - Sign in as Admin $\to$ *Staff Accounts* $\to$ Select user $\to$ *Reset Password*.
   - A one-time temporary password is generated; all active sessions for that user are immediately invalidated (`tokenVersion += 1`).
2. **Via Offline CLI (Emergency):**
   - Stop the backend server:
     ```bash
     cd backend
     npm run admin:reset -- admin
     ```
   - A fresh 14-character random password is generated and printed once to stdout.

### 6.2 Rotating Session Signing Key (`SESSION_SECRET`)
1. Generate a new 64-character hexadecimal key:
   ```bash
   openssl rand -hex 32
   ```
2. Update `SESSION_SECRET` in `.env` (or cloud secret manager).
3. Restart the backend process. All existing staff JWT sessions are immediately invalidated, forcing re-authentication.

### 6.3 Rotating External API Keys (e.g. Sarvam AI)
1. Log in to the provider dashboard and generate a new API key.
2. Update `SARVAM_API_KEY` in `.env`.
3. Verify connectivity with `node backend/scripts/sarvam-smoke.mjs`.
4. Delete/revoke the old key in the provider dashboard.

---

## 7. Local Development Security Practices

- Run `npm run security:check` locally before creating a pull request.
- Never share `.env` files via Slack, WhatsApp, email, or chat.
- Keep test passwords dynamic using `crypto.randomBytes(...)` rather than static hardcoded strings.
