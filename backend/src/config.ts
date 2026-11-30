import path from 'path';
import { readFileSync } from 'fs';

function loadLocalEnv(): void {
  try {
    const envFile = readFileSync(path.resolve(__dirname, '../../.env'), 'utf8').replace(/^\uFEFF/, '');
    for (const line of envFile.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*(?:#.*)?$/);
      if (!match || process.env[match[1]] !== undefined) continue;
      process.env[match[1]] = match[2].replace(/^(["'])(.*)\1$/, '$2').trim();
    }
  } catch {
    // A local .env file is optional; process environment values take precedence.
  }
}

loadLocalEnv();

const bool = (v: string | undefined, d: boolean) => (v === undefined ? d : /^(1|true|yes|on)$/i.test(v));
const int = (v: string | undefined, d: number) => {
  const n = parseInt(v ?? '', 10);
  return Number.isFinite(n) ? n : d;
};

const NODE_ENV = process.env.NODE_ENV || 'development';

function readLocalSarvamKey(): string {
  if (process.env.SARVAM_API_KEY) return process.env.SARVAM_API_KEY;
  try {
    const envFile = readFileSync(path.resolve(__dirname, '../../.env'), 'utf8').replace(/^\uFEFF/, '');
    const assignment = envFile.split(/\r?\n/).find((line) => /^\s*SARVAM_API_KEY\s*=/.test(line));
    return assignment?.slice(assignment.indexOf('=') + 1).trim().replace(/^("|')|("|')$/g, '') || '';
  } catch {
    return '';
  }
}

export const config = {
  nodeEnv: NODE_ENV,
  isProd: NODE_ENV === 'production',
  port: int(process.env.PORT, 5000),
  hospitalName: process.env.HOSPITAL_NAME || 'MediFlow Hospital',
  timeZone: process.env.HOSPITAL_TZ || 'Asia/Kolkata',
  dbPath: process.env.DB_PATH || path.resolve(__dirname, '../data/mediflow.json'),
  defaultAvgConsultMinutes: int(process.env.DEFAULT_AVG_CONSULT_MINUTES, 5),
  /** 'open' = patients may self-register (rate limited); 'staff_only' = reception issues every token. */
  registrationMode: (process.env.REGISTRATION_MODE || 'open') as 'open' | 'staff_only',
  sessionSecret: process.env.SESSION_SECRET || '',
  sessionHours: int(process.env.SESSION_HOURS, 12),
  adminUsername: process.env.ADMIN_USERNAME || 'admin',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  staffPassword: process.env.STAFF_PASSWORD || '',
  demoPassword: process.env.DEMO_PASSWORD || '',
  allowedOrigins: (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  trustProxy: bool(process.env.TRUST_PROXY, false),
  seedDemo: bool(process.env.SEED_DEMO, false),
  notifyWebhookUrl: process.env.NOTIFY_WEBHOOK_URL || '',
  notifyWebhookSecret: process.env.NOTIFY_WEBHOOK_SECRET || '',
  sarvamApiKey: readLocalSarvamKey(),
  warnMinutes: int(process.env.WARN_MINUTES, 10),
  maxActiveTokensPerPhone: int(process.env.MAX_ACTIVE_TOKENS_PER_PHONE, 1),
  selfRegisterPerHourPerIp: int(process.env.SELF_REGISTER_PER_HOUR_PER_IP, 8),
  backupKeepDays: int(process.env.BACKUP_KEEP_DAYS, 14)
};
