import express, { Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import { config } from './config';
import { db } from './database/db';
import { errorHandler } from './middleware/errorHandler';
import { securityHeaders } from './security/http';
import { ReminderService } from './services/notification/reminder.service';
import { adminRouter } from './routes/admin.routes';
import { authRouter } from './routes/auth.routes';
import { publicRouter } from './routes/public.routes';
import { queueRouter } from './routes/queue.routes';
import { staffRouter } from './routes/staff.routes';
import { voiceRouter } from './routes/voice.routes';
import { speechRouter } from './routes/speech.routes';
import { logger } from './utils/logger';

const app = express();
if (config.trustProxy) app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(securityHeaders);

// CORS configuration supporting local dev, custom origins, and Vercel production frontend
const isAllowedOrigin = (origin: string): boolean => {
  if (config.allowedOrigins.includes('*')) return true;
  if (config.allowedOrigins.includes(origin)) return true;
  // Specific Vercel production deployment
  if (origin === 'https://team-epoch-zero-wisper-flow-hackath.vercel.app') return true;
  // Any Vercel preview or branch deployment for this project
  if (/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.vercel\.app$/i.test(origin)) return true;
  // Local development origins
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  return false;
};

const corsOptions: cors.CorsOptions = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    // Non-browser requests (curl, server-to-server, health checkers) do not provide an origin header
    if (!origin) return callback(null, true);
    if (!config.allowedOrigins.length || isAllowedOrigin(origin)) {
      return callback(null, true);
    }
    logger.warn('CORS request blocked for origin', { origin });
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Token-Number', 'X-Token-Pin', 'Cache-Control', 'Accept', 'X-Requested-With'],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  optionsSuccessStatus: 204
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use(express.json({ limit: '32kb' }));
app.use((_req, _res, next) => { db.rolloverIfNeeded(); next(); }); // cheap date compare; archives yesterday on first request of a new day

// Static frontend (built into backend/public). index.html + sw.js must never be cached by the browser.
const publicDir = path.resolve(__dirname, '../public');
app.use(express.static(publicDir, {
  setHeaders: (res, file) => {
    if (/(index\.html|sw\.js|manifest\.json)$/.test(file)) res.setHeader('Cache-Control', 'no-cache');
    else if (file.includes(`${path.sep}assets${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  }
}));

// Liveness/readiness for monitoring and reverse proxies (both /health and /api/health supported). No patient data.
const handleHealth = (_req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    product: 'MediFlow Voice',
    time: new Date().toISOString(),
    uptimeSec: Math.round(process.uptime())
  });
};
app.get('/health', handleHealth);
app.get('/api/health', handleHealth);

app.use('/api/public', publicRouter);
app.use('/api/queue', queueRouter);
app.use('/api/voice/speech', speechRouter);
app.use('/api/voice', voiceRouter);
app.use('/api/auth', authRouter);
app.use('/api/staff', staffRouter);
app.use('/api/admin', adminRouter);
app.use('/api', (_req, res) => res.status(404).json({ success: false, message: 'Unknown API route.', error: { code: 'NOT_FOUND' } }));

app.use(errorHandler);

// SPA fallback
app.get('*', (_req: Request, res: Response) => {
  res.sendFile(path.join(publicDir, 'index.html'), (err) => {
    if (err) res.status(200).type('text/plain').send('MediFlow Voice API is running. Build the frontend into backend/public to serve the app.');
  });
});

export function start(port = config.port, host?: string) {
  db.rolloverIfNeeded();
  ReminderService.start();
  const onListen = () => {
    logger.info('MediFlow Voice started', { port, env: config.nodeEnv, registrationMode: config.registrationMode, tz: config.timeZone });
    if (db.bootstrapNotice) {
      const n = db.bootstrapNotice;
      // Printed once, to the console only. Change it at first sign-in.
      process.stdout.write(`\n==== FIRST-RUN ADMIN ACCOUNT ====\n  username: ${n.username}\n  password: ${n.password}\n  (you must change it at first sign-in; it is not stored in clear text)\n=================================\n\n`);
      db.bootstrapNotice = null;
    }
    if (db.adminPasswordIgnored) {
      logger.warn('ADMIN_PASSWORD is set but an admin account already exists in the database, so it was NOT applied. ADMIN_PASSWORD only seeds the very first admin. Stop the server and run `npm run admin:reset -- admin` from the backend directory to reset it.');
    }
    if (config.isProd && !config.sessionSecret) logger.warn('SESSION_SECRET is not set; using a generated secret stored in the database file. Set it explicitly for multi-instance deployments.');
    if (config.isProd && config.allowedOrigins.length === 0 && !config.trustProxy) logger.warn('Running without TRUST_PROXY: behind a reverse proxy every client will share one rate-limit bucket. Set TRUST_PROXY=true.');
  };

  const bindHost = host !== undefined ? host : (port === 0 ? undefined : (process.env.HOST || '0.0.0.0'));
  const server = bindHost ? app.listen(port, bindHost, onListen) : app.listen(port, onListen);
  const stop = (sig: string) => {
    logger.info(`${sig} received, flushing database`);
    ReminderService.stop();
    db.flushSync();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.on('SIGTERM', () => stop('SIGTERM'));
  process.on('SIGINT', () => stop('SIGINT'));
  return server;
}

if (require.main === module) start();

export default app;
