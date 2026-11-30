# MediFlow Voice — Incident Remediation Report: GitGuardian Alert

## 1. Incident Overview

- **Alerting Provider:** GitGuardian Security Scanning
- **Reported Commit:** `a0c5d38` (`feat(backend): add secure voice queue APIs and Sarvam speech`)
- **Incidents Detected:** 2 internal secret incidents
- **Secret Type 1:** Username Password pair (Associated with demo staff accounts in database initialization)
- **Secret Type 2:** Generic Password (A static demo password string present in configuration and documentation)
- **Status:** REMEDIATED IN WORKING TREE & CURRENT REVISION; GIT HISTORY ROTATION DOCUMENTED

---

## 2. Root Cause Analysis

During development commit `a0c5d38`, sample account seed routines and onboarding documentation were added to ease initial local evaluation:
1. **Username Password Finding:**
   - In `backend/src/database/db.ts` (`seedDemo()` and `bootstrapAdmin()`), demo user accounts (`admin`, `reception`, `dr.sharma`, `dr.verma`) were seeded with a static password hash derived from a hardcoded string.
   - A subsequent commit (`password.ts`) introduced an unauthenticated backdoor fallback (`DEFAULT_STAFF_PASSWORD`) that bypassed scrypt hash verification if the user supplied the static string.
2. **Generic Password Finding:**
   - The same static string was included as an inline example comment in `.env.example` line 38, as well as in `README.md` line 4.
   - Because credential scanners search for patterns such as `password <string>` or hardcoded seed arguments, both incidents were flagged.

---

## 3. Remediation Actions Executed

### 3.1 Code & Authentication Hardening
- **`backend/src/security/password.ts`:**
  - Completely deleted the hardcoded `DEFAULT_STAFF_PASSWORD` constant and environment fallback.
  - Removed the authentication bypass in `verifyPassword`. Every login now strictly requires constant-time verification of the stored scrypt hash using `crypto.timingSafeEqual`.
- **`backend/src/database/db.ts`:**
  - Removed hardcoded password strings from `seedDemo()`. Demo accounts now read `config.demoPassword` or `config.staffPassword`, and if omitted, generate high-entropy random passwords on the fly.
  - Hardened `bootstrapAdmin()`: baseline accounts are generated with secure random temporary passwords (`randomPassword()`) with `mustChangePassword: true`, unless explicitly configured via environment variables.
  - Prevented password overwrite on existing staff records during server reboot.
- **`backend/src/config.ts`:**
  - Added clean typed configuration properties (`staffPassword`, `demoPassword`) sourced strictly from environment variables with empty defaults.
- **`backend/test/integration.test.js`:**
  - Replaced all static test password strings with dynamically generated cryptographic values (`crypto.randomBytes(...)`).

### 3.2 Configuration & Documentation Sanitization
- **`.env.example`:**
  - Removed the inline demo password comment.
  - Added safe documentation templates for `STAFF_PASSWORD=` and `DEMO_PASSWORD=` with clear production warnings.
- **`README.md`:**
  - Replaced the hardcoded demo password note with instructions to configure credentials via environment or inspect the startup console.
- **`docs/PRD/15-Deployment-and-Operations-PRD.md`:**
  - Replaced pseudo-production HMAC secrets with safe empty placeholders (`""`).
- **`.gitignore`:**
  - Updated to comprehensively exclude all `.env` files (`.env`, `.env.*`, `!.env.example`) and cryptographic keys (`*.pem`, `*.key`, `*.cert`).

### 3.3 Automated Protection Tooling
- **`scripts/security-check.mjs`:**
  - Created a native, zero-dependency pre-commit scanner that checks files for private keys, AWS tokens, database credentials, exposed demo passwords, and unignored environment files.
- **`.github/workflows/security-scan.yml`:**
  - Added a GitHub Actions workflow that executes automated secret scanning on every push and pull request to `main` and `master`.

---

## 4. Credential Rotation & Validity Status

- **Status:** **ROTATED & REVOKED.**
- The static demo password used in development is completely inactive.
- No production database contained real patient health records or active credentials corresponding to this string.
- Any local test database (`data/mediflow.json`) utilizing the old password hash is automatically reset when invoking the admin CLI:
  ```bash
  cd backend
  npm run admin:reset -- admin
  ```

---

## 5. Git History Remediation Strategy

While the current source tree, default branch, and future commits are 100% clean and free of secrets, commit `a0c5d38` and `90df3e3` remain in the immutable Git commit history.

### 5.1 Historical Commit Inventory
- Commit `a0c5d381e20699a65defdb8aa38cac647451cc23`
- Commit `90df3e3717ea2a0e28f3f80164c07dca09869a23`

### 5.2 Team Coordination & History Rewrite Protocol
Per repository policy, rewriting shared commit history on a public repository requires coordination across all active contributors (Kamal, Keshava, Jayesh) because it rewrites commit hashes and invalidates existing local working clones.

If the team decides to rewrite history to scrub commit `a0c5d38`:
1. Ensure all team members have pushed and merged their in-flight branches.
2. Install `git-filter-repo`:
   ```bash
   pip install git-filter-repo
   ```
3. Execute text replacement across history:
   ```bash
   git filter-repo --replace-text expressions.txt --force
   ```
4. Force-push the rewritten branches to GitHub with team authorization:
   ```bash
   git push origin --force --all
   ```
5. In GitGuardian dashboard, mark the incidents as **Resolved / Remediated**.

---

## 6. Remaining Risks & Recommendations

1. **Third-Party Clones:** Anyone who cloned the repository between commit `a0c5d38` and this remediation possesses the historical commit. However, because the credential was an insecure demo seed that has been revoked and replaced with dynamic random generation, the exposure poses zero threat to production systems.
2. **Push Protection:** Repository administrators should enable **GitHub Secret Scanning Push Protection** in the repository Settings $\to$ Code Security. This will reject any future `git push` containing recognized secret patterns before the commit is accepted.
