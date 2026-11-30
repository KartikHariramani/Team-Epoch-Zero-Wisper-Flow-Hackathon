import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';
import { logger } from '../utils/logger';

export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ApiError) {
    if (err.statusCode === 429 && err.details?.retryAfterSec) res.setHeader('Retry-After', String(err.details.retryAfterSec));
    return res.status(err.statusCode).json({ success: false, message: err.message, error: { code: err.errorCode, details: err.details } });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Request body is not valid JSON.', error: { code: 'BAD_JSON' } });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request body too large.', error: { code: 'PAYLOAD_TOO_LARGE' } });
  }
  logger.error('Unhandled error', { path: req.path, method: req.method, error: String(err?.stack || err) });
  return res.status(500).json({ success: false, message: 'Internal server error occurred.', error: { code: 'INTERNAL_SERVER_ERROR' } });
}
