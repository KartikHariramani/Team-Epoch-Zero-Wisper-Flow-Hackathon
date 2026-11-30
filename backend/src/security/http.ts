import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';

export function securityHeaders(req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'microphone=(self), camera=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
  );
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  if (req.path.startsWith('/api/')) res.setHeader('Cache-Control', 'no-store');
  next();
}

interface Bucket { count: number; resetAt: number }
const buckets = new Map<string, Bucket>();
setInterval(() => { const now = Date.now(); for (const [k, b] of buckets) if (b.resetAt < now) buckets.delete(k); }, 60_000).unref();

/** Fixed-window in-memory counter. Returns seconds to wait when the limit is exceeded, else 0. */
export function hit(key: string, max: number, windowMs: number): number {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt < now) { buckets.set(key, { count: 1, resetAt: now + windowMs }); return 0; }
  b.count += 1;
  return b.count > max ? Math.ceil((b.resetAt - now) / 1000) : 0;
}
export function peek(key: string, max: number): number {
  const b = buckets.get(key);
  if (!b || b.resetAt < Date.now()) return 0;
  return b.count >= max ? Math.ceil((b.resetAt - Date.now()) / 1000) : 0;
}
export function clearKey(key: string) { buckets.delete(key); }
export function resetAllLimits() { buckets.clear(); }

export function rateLimit(name: string, max: number, windowMs: number) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const wait = hit(`${name}:${req.ip}`, max, windowMs);
    if (wait) return next(ApiError.tooMany('Too many requests. Please slow down.', 'RATE_LIMITED', wait));
    next();
  };
}
