import { rateLimit } from 'express-rate-limit';

// Slows down password guessing. Successful requests don't count, so normal
// users are not affected.
export function createAuthLimiter(limit) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many attempts. Please try again in 15 minutes' },
  });
}
