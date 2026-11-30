# MediFlow Voice — Developer Security Checklist

## 1. Overview

This checklist must be reviewed and satisfied by all developers before committing or opening a Pull Request in the **MediFlow Voice** repository.

---

## 2. Pre-Commit Verification Checklist

Before staging or committing any code, verify every item below:

- [ ] **No Hardcoded Passwords:**
  - [ ] No passwords, passphrases, or PINs appear in source files (`.ts`, `.js`, `.tsx`).
  - [ ] No fallback default password strings (e.g., `process.env.PASS || "..."`).
  - [ ] Demo and test accounts use environment variables or dynamic random generators.
- [ ] **No API Keys or Tokens:**
  - [ ] No Sarvam AI keys, AWS keys, JWT tokens, or external API secrets.
  - [ ] API keys are read via `process.env` and kept in local, gitignored `.env` files.
- [ ] **No Environment Files Staged:**
  - [ ] Verify `git status` shows zero `.env` or `.env.*` files (only `.env.example` is permitted).
- [ ] **Sanitized Documentation & Comments:**
  - [ ] No real or pseudo-realistic passwords in markdown files, tutorials, or inline comments.
  - [ ] Examples in docs use placeholder syntax like `<your-secure-password>` or empty strings `""`.
- [ ] **No Patient PII in Logs or Endpoints:**
  - [ ] Public endpoints (`/api/public/*`) never return patient names or phone numbers.
  - [ ] Console logs and `logger.*` calls never log raw passwords, authentication tokens, or full patient phone numbers.
- [ ] **Run Local Secret Scanner:**
  - [ ] Execute `node scripts/security-check.mjs` (or `npm run security:check` in backend) and verify **0 violations**.

---

## 3. Pull Request Review Checklist (For Reviewers)

When reviewing PRs submitted by team members:

- [ ] Check `git diff` carefully for any added configuration files or test fixtures.
- [ ] Verify that any new environment variables introduced are documented in `.env.example` with empty default values.
- [ ] Ensure that sensitive data passed in API endpoints is authenticated via `authGuard` and validated via schema guards.
- [ ] Ensure that PR passes GitHub Actions `security-scan.yml` CI workflow.

---

## 4. Emergency Action Protocol

If you suspect you have accidentally committed a credential:

1. **DO NOT push the commit.**
2. Reset the unpushed commit immediately:
   ```bash
   git reset HEAD~1
   ```
3. Remove the secret from your file.
4. If already pushed to a remote branch:
   - Notify the team immediately.
   - Rotate the secret at the provider dashboard.
   - Run the remediation steps in `docs/security/INCIDENT-REMEDIATION.md`.
