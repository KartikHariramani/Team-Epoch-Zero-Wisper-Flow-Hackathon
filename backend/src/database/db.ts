import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { config } from '../config';
import { logger } from '../utils/logger';
import { hashPassword, randomPassword } from '../security/password';
import { AuditEntry, Department, Doctor, Patient, ReminderEvent, Staff, Token } from '../types';

export interface DatabaseState {
  schemaVersion: number;
  departments: Department[];
  doctors: Doctor[];
  patients: Patient[];
  tokens: Token[]; // today's tokens only; older days are archived without personal data
  reminderEvents: ReminderEvent[];
  staff: Staff[];
  counters: {
    patientSequence: number;
    tokenSequence: Record<string, number>; // key: "<date>|<departmentId>"
  };
  meta: { sessionSecret: string; lastRolloverDate: string };
}

export const SCHEMA_VERSION = 2;

/** Hospital-local calendar date (YYYY-MM-DD) – tokens reset at local midnight, not UTC. */
export function todayString(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: config.timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(now);
}

export function nowIso(): string {
  return new Date().toISOString();
}

export const newId = (prefix: string) => `${prefix}-${crypto.randomBytes(6).toString('hex')}`;

function emptyState(): DatabaseState {
  return {
    schemaVersion: SCHEMA_VERSION,
    departments: [{ id: 'dept-gen-opd', name: 'General OPD', description: 'General outpatient consultation', tokenPrefix: 'G', isActive: true }],
    doctors: [],
    patients: [],
    tokens: [],
    reminderEvents: [],
    staff: [],
    counters: { patientSequence: 0, tokenSequence: {} },
    meta: { sessionSecret: crypto.randomBytes(32).toString('hex'), lastRolloverDate: todayString() }
  };
}

function demoState(): DatabaseState {
  const s = emptyState();
  const ts = nowIso();
  s.departments = [
    { id: 'dept-gen-opd', name: 'General OPD', description: 'General outpatient consultation', tokenPrefix: 'G', isActive: true },
    { id: 'dept-ortho', name: 'Orthopedics', description: 'Bone and joint care', tokenPrefix: 'O', isActive: true },
    { id: 'dept-pediatrics', name: 'Pediatrics', description: 'Child healthcare', tokenPrefix: 'P', isActive: true }
  ];
  const mk = (id: string, name: string, dept: string, room: string, avg: number): Doctor => ({
    id, name, departmentId: dept, roomLabel: room, isActive: true, isAvailable: true,
    averageConsultationMinutes: avg, createdAt: ts, updatedAt: ts
  });
  s.doctors = [
    mk('doc-1', 'Dr. Sharma', 'dept-gen-opd', 'Room 1', 6),
    mk('doc-2', 'Dr. Verma', 'dept-gen-opd', 'Room 2', 6),
    mk('doc-3', 'Dr. Patil', 'dept-ortho', 'Room 3', 8),
    mk('doc-4', 'Dr. Kulkarni', 'dept-pediatrics', 'Room 4', 7)
  ];
  const demoPassword = config.demoPassword || config.staffPassword || randomPassword();
  const pw = hashPassword(demoPassword);
  const st = (username: string, displayName: string, role: Staff['role'], doctorId?: string): Staff => ({
    id: newId('stf'), username, displayName, role, doctorId, passwordHash: pw,
    mustChangePassword: false, tokenVersion: 1, isActive: true, createdAt: ts
  });
  s.staff = [
    st('admin', 'Demo Admin', 'ADMIN'),
    st('reception', 'Demo Reception', 'RECEPTION'),
    st('dr.sharma', 'Dr. Sharma', 'DOCTOR', 'doc-1'),
    st('dr.verma', 'Dr. Verma', 'DOCTOR', 'doc-2')
  ];
  return s;
}

export class PersistentDatabase {
  private state: DatabaseState;
  private readonly filePath: string;
  private saveTimer: NodeJS.Timeout | null = null;
  private lastBackupAt = 0;
  private lastBakCopyAt = 0;
  /** Credentials generated on first run (printed once, never stored in clear). */
  public bootstrapNotice: { username: string; password: string } | null = null;
  /** True when ADMIN_PASSWORD is set but an admin already exists, so the value was NOT applied. */
  public adminPasswordIgnored = false;

  constructor(customFilePath?: string) {
    this.filePath = customFilePath || config.dbPath;
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    this.state = this.load();
    this.bootstrapAdmin();
    this.flushSync();
  }

  /* ───────── load / save (crash-safe) ───────── */
  private readJson(file: string): any {
    return JSON.parse(fs.readFileSync(file, 'utf-8'));
  }

  private load(): DatabaseState {
    const bak = `${this.filePath}.bak`;
    let parsed: any = null;
    if (fs.existsSync(this.filePath)) {
      try {
        parsed = this.readJson(this.filePath);
      } catch (err) {
        // Never silently start from demo data over a damaged real database.
        const corrupt = `${this.filePath}.corrupt-${Date.now()}`;
        try { fs.copyFileSync(this.filePath, corrupt); } catch { /* ignore */ }
        logger.error('Database file unreadable; preserved a copy', { corrupt, error: String(err) });
        if (fs.existsSync(bak)) {
          try { parsed = this.readJson(bak); logger.warn('Recovered database from .bak'); } catch { /* fall through */ }
        }
        if (!parsed) throw new Error(`Database ${this.filePath} is corrupt and no valid backup exists. Restore from backups/ or remove the file to start fresh.`);
      }
    }
    if (!parsed) return config.seedDemo ? demoState() : emptyState();
    return this.migrate(parsed);
  }

  private migrate(p: any): DatabaseState {
    const base = emptyState();
    const s: DatabaseState = {
      schemaVersion: SCHEMA_VERSION,
      departments: p.departments || base.departments,
      doctors: p.doctors || [],
      patients: p.patients || [],
      tokens: p.tokens || [],
      reminderEvents: p.reminderEvents || [],
      staff: p.staff || [],
      counters: {
        patientSequence: p.counters?.patientSequence ?? 0,
        tokenSequence: typeof p.counters?.tokenSequence === 'object' && p.counters?.tokenSequence ? p.counters.tokenSequence : {}
      },
      meta: {
        sessionSecret: p.meta?.sessionSecret || base.meta.sessionSecret,
        lastRolloverDate: p.meta?.lastRolloverDate || todayString()
      }
    };
    // v1 -> v2 field defaults
    const used = new Set<string>();
    s.departments.forEach((d, i) => {
      let pre = (d.tokenPrefix || d.name.trim().charAt(0) || String.fromCharCode(65 + i)).toUpperCase().replace(/[^A-Z]/g, '') || 'X';
      while (used.has(pre)) pre += 'X';
      used.add(pre);
      d.tokenPrefix = pre.slice(0, 3);
    });
    s.doctors.forEach((d, i) => {
      d.roomLabel = d.roomLabel || `Room ${i + 1}`;
      if (d.isActive === undefined) d.isActive = true;
    });
    s.tokens.forEach((t) => {
      t.queueDate = t.queueDate || todayString(new Date(t.registeredAt || Date.now()));
      t.priority = t.priority || 'NORMAL';
      t.source = t.source || 'SELF';
      t.callCount = t.callCount ?? (t.calledAt ? 1 : 0);
      t.queuedAt = t.queuedAt || t.registeredAt;
      t.pinHash = t.pinHash || '';
    });
    return s;
  }

  /** Coalesces bursts of writes into one atomic file replace. */
  public scheduleSave(): void {
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => { this.saveTimer = null; this.flushSync(); }, 120);
    this.saveTimer.unref?.();
  }

  public flushSync(): void {
    if (this.saveTimer) { clearTimeout(this.saveTimer); this.saveTimer = null; }
    try {
      const tmp = `${this.filePath}.tmp`;
      const fd = fs.openSync(tmp, 'w');
      try {
        fs.writeSync(fd, JSON.stringify(this.state));
        fs.fsyncSync(fd);
      } finally { fs.closeSync(fd); }
      const now = Date.now();
      if (fs.existsSync(this.filePath) && now - this.lastBakCopyAt > 60_000) {
        fs.copyFileSync(this.filePath, `${this.filePath}.bak`);
        this.lastBakCopyAt = now;
      }
      fs.renameSync(tmp, this.filePath);
      this.backupIfDue(now);
    } catch (err) {
      logger.error('Failed to persist database', { error: String(err) });
    }
  }

  private backupIfDue(now: number): void {
    if (now - this.lastBackupAt < 60 * 60_000) return;
    this.lastBackupAt = now;
    try {
      const dir = path.join(path.dirname(this.filePath), 'backups');
      fs.mkdirSync(dir, { recursive: true });
      const stamp = new Date(now).toISOString().replace(/[:T]/g, '-').slice(0, 13);
      fs.copyFileSync(this.filePath, path.join(dir, `mediflow-${stamp}.json`));
      const cutoff = now - config.backupKeepDays * 86_400_000;
      for (const f of fs.readdirSync(dir)) {
        const full = path.join(dir, f);
        if (fs.statSync(full).mtimeMs < cutoff) fs.unlinkSync(full);
      }
    } catch (err) {
      logger.warn('Backup failed', { error: String(err) });
    }
  }

  private bootstrapAdmin(): void {
    const ts = nowIso();
    const initialStaffPassword = config.staffPassword || config.adminPassword;

    // Ensure baseline staff accounts exist
    const defaultStaff = [
      { username: 'admin', displayName: 'Administrator', role: 'ADMIN' as const },
      { username: 'reception', displayName: 'Reception Desk', role: 'RECEPTION' as const },
      { username: 'dr.sharma', displayName: 'Dr. Sharma', role: 'DOCTOR' as const, doctorId: 'doc-1' },
      { username: 'dr.verma', displayName: 'Dr. Verma', role: 'DOCTOR' as const, doctorId: 'doc-2' }
    ];

    for (const ds of defaultStaff) {
      let existing = this.state.staff.find((s) => s.username === ds.username);
      if (!existing) {
        const passwordToUse = initialStaffPassword || randomPassword();
        existing = {
          id: newId('stf'),
          username: ds.username,
          displayName: ds.displayName,
          role: ds.role,
          doctorId: ds.doctorId,
          passwordHash: hashPassword(passwordToUse),
          mustChangePassword: !initialStaffPassword,
          tokenVersion: 1,
          isActive: true,
          createdAt: ts
        };
        this.state.staff.push(existing);
        if (!initialStaffPassword) {
          logger.info(`[SECURITY] Initialized staff user '${ds.username}' with random temporary password: ${passwordToUse}`);
          if (ds.role === 'ADMIN') {
            this.bootstrapNotice = { username: ds.username, password: passwordToUse };
          }
        }
      } else if (initialStaffPassword && !existing.passwordHash) {
        existing.passwordHash = hashPassword(initialStaffPassword);
      }
    }

    if (this.state.staff.some((s) => s.role === 'ADMIN' && s.isActive)) {
      this.adminPasswordIgnored = Boolean(config.adminPassword);
      return;
    }
  }

  public getState(): DatabaseState { return this.state; }
  public save(): void { this.scheduleSave(); }

  /* ───────── daily rollover: expire + archive without personal data ───────── */
  public rolloverIfNeeded(): boolean {
    const today = todayString();
    if (this.state.meta.lastRolloverDate === today && !this.state.tokens.some((t) => t.queueDate !== today)) return false;
    const old = this.state.tokens.filter((t) => t.queueDate !== today);
    const byDate = new Map<string, any[]>();
    for (const t of old) {
      if (['WAITING', 'CALLED', 'IN_CONSULTATION'].includes(t.status)) {
        t.status = 'CANCELLED'; t.cancelReason = 'AUTO_EXPIRED_END_OF_DAY'; t.cancelledAt = nowIso();
      }
      const rec = {
        tokenNumber: t.tokenNumber, queueDate: t.queueDate, departmentId: t.departmentId, departmentName: t.departmentName,
        doctorId: t.doctorId, doctorName: t.doctorName, status: t.status, priority: t.priority, source: t.source,
        registeredAt: t.registeredAt, calledAt: t.calledAt, startedAt: t.startedAt, completedAt: t.completedAt,
        cancelledAt: t.cancelledAt, skippedAt: t.skippedAt, cancelReason: t.cancelReason, callCount: t.callCount
      };
      if (!byDate.has(t.queueDate)) byDate.set(t.queueDate, []);
      byDate.get(t.queueDate)!.push(rec);
    }
    try {
      const dir = path.join(path.dirname(this.filePath), 'archive');
      fs.mkdirSync(dir, { recursive: true });
      for (const [date, rows] of byDate) {
        fs.appendFileSync(path.join(dir, `${date}.jsonl`), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
      }
    } catch (err) {
      logger.error('Archive failed; keeping old tokens in place', { error: String(err) });
      return false;
    }
    this.state.tokens = this.state.tokens.filter((t) => t.queueDate === today);
    const keepPatients = new Set(this.state.tokens.map((t) => t.patientId));
    this.state.patients = this.state.patients.filter((p) => keepPatients.has(p.id)); // personal data leaves with the day
    const keepTokens = new Set(this.state.tokens.map((t) => t.id));
    this.state.reminderEvents = this.state.reminderEvents.filter((r) => keepTokens.has(r.tokenId));
    for (const k of Object.keys(this.state.counters.tokenSequence)) {
      if (!k.startsWith(`${today}|`)) delete this.state.counters.tokenSequence[k];
    }
    for (const d of this.state.doctors) {
      if (d.currentTokenId && !keepTokens.has(d.currentTokenId)) { d.currentTokenId = undefined; d.currentTokenNumber = undefined; }
    }
    this.state.meta.lastRolloverDate = today;
    logger.info('Daily rollover complete', { archived: old.length, today });
    this.flushSync();
    return true;
  }

  public readArchive(date: string): any[] {
    const file = path.join(path.dirname(this.filePath), 'archive', `${date}.jsonl`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !fs.existsSync(file)) return [];
    return fs.readFileSync(file, 'utf-8').split('\n').filter(Boolean).map((l: string) => JSON.parse(l));
  }

  /* ───────── audit trail (append-only file, not part of the queue state) ───────── */
  public audit(entry: Omit<AuditEntry, 'at'>): void {
    try {
      fs.appendFileSync(path.join(path.dirname(this.filePath), 'audit.log'), JSON.stringify({ at: nowIso(), ...entry }) + '\n');
    } catch (err) {
      logger.error('Audit write failed', { error: String(err) });
    }
  }

  public readAudit(limit = 200): AuditEntry[] {
    const file = path.join(path.dirname(this.filePath), 'audit.log');
    if (!fs.existsSync(file)) return [];
    const size = fs.statSync(file).size;
    const len = Math.min(size, 1_000_000);
    const fd = fs.openSync(file, 'r');
    try {
      const buf = Buffer.alloc(len);
      fs.readSync(fd, buf, 0, len, size - len);
      return buf.toString('utf-8').split('\n').filter(Boolean).slice(-limit).reverse().flatMap((l: string) => {
        try { return [JSON.parse(l) as AuditEntry]; } catch { return []; }
      });
    } finally { fs.closeSync(fd); }
  }

  /* ───────── helpers ───────── */
  public nextTokenNumber(dept: Department): { sequenceNumber: number; tokenNumber: string } {
    const key = `${todayString()}|${dept.id}`;
    const n = (this.state.counters.tokenSequence[key] || 0) + 1;
    this.state.counters.tokenSequence[key] = n;
    return { sequenceNumber: n, tokenNumber: `${dept.tokenPrefix}-${String(n).padStart(3, '0')}` };
  }

  public nextPatientId(): string {
    this.state.counters.patientSequence += 1;
    return `pat-${this.state.counters.patientSequence}`;
  }

  public getTokenByNumber(tokenNumber: string): Token | undefined {
    const n = (tokenNumber || '').trim().toUpperCase();
    return this.state.tokens.find((t) => t.tokenNumber.toUpperCase() === n);
  }
  public getDoctorById(id: string): Doctor | undefined { return this.state.doctors.find((d) => d.id === id); }
  public getDepartmentById(id: string): Department | undefined { return this.state.departments.find((d) => d.id === id); }
  public getPatientById(id: string): Patient | undefined { return this.state.patients.find((p) => p.id === id); }
  public getStaffByUsername(u: string): Staff | undefined {
    const n = (u || '').trim().toLowerCase();
    return this.state.staff.find((s) => s.username.toLowerCase() === n);
  }
}

export const db = new PersistentDatabase();

const shutdown = () => { try { db.flushSync(); } catch { /* ignore */ } };
process.on('exit', shutdown);
