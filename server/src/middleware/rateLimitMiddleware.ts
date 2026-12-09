import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';

const MILLISECONDS_PER_MINUTE = 60_000;
const RATE_LIMIT_WINDOW_MINUTES = 15;
const MAX_REQUESTS_PER_WINDOW = 30;

export function createRateLimitMiddleware(): RequestHandler {
  return rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MINUTES * MILLISECONDS_PER_MINUTE,
    limit: MAX_REQUESTS_PER_WINDOW,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
  });
}
