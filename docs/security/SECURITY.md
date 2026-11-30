# MediFlow Voice — Vulnerability Disclosure & Security Policy

## 1. Overview & Commitment

The **MediFlow Voice** engineering team (Team Epoch Zero) is committed to protecting patient privacy, staff credentials, and healthcare operational integrity. We take all potential security vulnerabilities and secret exposures seriously.

This document outlines our vulnerability reporting policy, responsible disclosure guidelines, and security practices.

---

## 2. Reporting a Vulnerability

If you discover a security vulnerability, exposed credential, or authentication flaw in MediFlow Voice:

1. **Do NOT open a public GitHub Issue.** Public disclosure puts healthcare infrastructure and patient privacy at risk.
2. **Submit via GitHub Private Security Advisories:**
   - Navigate to the repository's **Security** tab: [Security Advisories](https://github.com/KartikHariramani/Team-Epoch-Zero-Wisper-Flow-Hackathon/security/advisories)
   - Click **"Report a vulnerability"** to open a confidential report directly with repository maintainers.
3. **Include the following information:**
   - Affected component (Backend, Frontend, PWA, Database, Voice Engine, CLI).
   - Detailed step-by-step reproduction instructions or Proof-of-Concept (PoC).
   - Impact assessment (e.g., privilege escalation, unauthorized queue manipulation, credential disclosure).
   - Any recommended remediation steps.

---

## 3. Responsible Disclosure Guidelines

We ask security researchers and contributors to adhere to the following principles:

- **Do not access or modify data** belonging to real hospital patients or staff accounts.
- **Do not degrade system availability** through volumetric Denial of Service (DoS) attacks.
- **Give us reasonable time to remediate** the issue before publicly discussing or publishing any details (minimum 60-day coordinated disclosure period).
- **Never publish actual credentials or personal health data (PII)** found in git history or logs.

---

## 4. Supported Versions

Security updates and patches are actively maintained for the latest release on the primary branches (`main` and `master`):

| Branch / Version | Supported | Security Policy |
| :--- | :---: | :--- |
| `main` | Yes | Active production branch; receives immediate security patches. |
| `master` | Yes | Primary development trunk; synchronized with security fixes. |
| Prior release tags | No | Users should update to the latest revision. |

---

## 5. Security Architecture Highlights

MediFlow Voice incorporates the following built-in security controls:
- **Zero-PII Public Endpoints:** Public lobby displays (`/#/display`) and open endpoints reveal token numbers and cabin rooms only—never patient names or mobile numbers.
- **Cryptographic Staff Authentication:** Passwords hashed with high-cost `scrypt` using per-user cryptographic salts.
- **Patient Token + PIN Authorization:** Queue lookups require a 4-digit PIN validated via constant-time HMAC comparison with brute-force lockout after 6 attempts.
- **Automated Midnight Rollover & Archival:** Daily rollover purges all personal data and writes anonymized summaries for reporting.
- **Pre-commit & CI Secret Scanning:** Scans code on push and PR to block secrets before they enter the repository.
