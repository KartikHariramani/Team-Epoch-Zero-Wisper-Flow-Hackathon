#!/usr/bin/env node
/**
 * MediFlow Voice - Pre-commit and CI Secret Scanner
 * Inspects staged or committed files for accidental secret exposures.
 * Zero external dependencies.
 */
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const FORBIDDEN_PATTERNS = [
  { name: 'Private Key', regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/ },
  { name: 'AWS Access Key', regex: /(?:A3T[A-Z0-9]|AKIA|AGPA|AIDA|AROA|AIPA|ANPA|ANVA|ASIA)[A-Z0-9]{16}/ },
  { name: 'Generic API Key / Secret', regex: /(?:api[_-]?key|secret[_-]?key|auth[_-]?token)\s*[:=]\s*['"][a-zA-Z0-9_\-]{20,}['"]/i },
  { name: 'Hardcoded Password in assignment', regex: /(?:password|passwd|pwd)\s*[:=]\s*['"][^'"]{6,}['"]/i },
  { name: 'Database Connection String with Credentials', regex: /(?:postgres|postgresql|mysql|mongodb|redis):\/\/[^:\s]+:[^@\s]+@/i },
  { name: 'Exposed Demo Account Password', regex: /Demo@12345!/i },
  { name: 'High-Entropy JWT Bearer', regex: /Bearer\s+eyJ[a-zA-Z0-9_\-]{20,}\.eyJ[a-zA-Z0-9_\-]{20,}\.[a-zA-Z0-9_\-]+/i }
];

const IGNORE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.ico', '.svg', '.woff', '.woff2', '.ttf', '.eot', '.lock']);
const IGNORE_FILES = new Set(['package-lock.json', 'scripts/security-check.mjs', 'docs/security/INCIDENT-REMEDIATION.md', 'docs/security/SECRET-MANAGEMENT.md']);

function getStagedOrTrackedFiles() {
  try {
    const staged = execSync('git diff --cached --name-only', { encoding: 'utf8' }).trim();
    if (staged) return staged.split(/\r?\n/).filter(Boolean);
  } catch {}
  try {
    const tracked = execSync('git ls-files', { encoding: 'utf8' }).trim();
    return tracked.split(/\r?\n/).filter(Boolean);
  } catch {
    return [];
  }
}

const files = getStagedOrTrackedFiles();
let violations = 0;

for (const file of files) {
  if (IGNORE_FILES.has(file)) continue;
  const ext = path.extname(file).toLowerCase();
  if (IGNORE_EXTENSIONS.has(ext)) continue;
  if (!fs.existsSync(file)) continue;

  // Disallow tracking .env files other than .env.example
  if (path.basename(file).startsWith('.env') && path.basename(file) !== '.env.example') {
    console.error(`[SECURITY ERROR] Untracked environment file detected in git index: ${file}`);
    violations++;
    continue;
  }

  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split(/\r?\n/);

  lines.forEach((line, idx) => {
    // Skip comments in test assertions or documentation examples if marked safe
    if (line.includes('// safe-test') || line.includes('# safe-example')) return;

    for (const pat of FORBIDDEN_PATTERNS) {
      if (pat.regex.test(line)) {
        // Redact match for security
        const redacted = line.replace(/(['"])(?:(?!\1|\\).|\\.)*\1/g, '"***REDACTED***"').trim();
        console.error(`[SECURITY VIOLATION] ${pat.name} detected in ${file}:${idx + 1}`);
        console.error(`    Line: ${redacted}`);
        violations++;
      }
    }
  });
}

if (violations > 0) {
  console.error(`\nSecret scan failed with ${violations} violation(s). Please remediate before committing.`);
  process.exit(1);
} else {
  console.log(`\n[SECURITY] Secret scan passed: 0 exposed credentials found across ${files.length} files.`);
  process.exit(0);
}
