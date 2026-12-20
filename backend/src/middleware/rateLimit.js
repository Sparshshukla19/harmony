import rateLimit from 'express-rate-limit';

const limiter = ({ windowMs, limit, message }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: { message } },
  });

// Login / signup: blunts password guessing and signup spam (per IP)
export const authLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: 'Too many attempts. Please try again in a few minutes.',
});

// Each uncached YouTube search costs ~101 quota units, so keep a lid on it
export const youtubeLimiter = limiter({
  windowMs: 60 * 1000,
  limit: 20,
  message: 'Too many YouTube searches. Please slow down for a moment.',
});