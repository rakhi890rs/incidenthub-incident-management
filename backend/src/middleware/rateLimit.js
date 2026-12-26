import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

// Slows down password guessing. Successful requests don't count, so normal
// users are not affected.
//
// Attempts are counted per address and email together. Behind a proxy such as
// Vercel, many people can appear to share one address, and one person's typos
// should not lock everybody else out.
export function createAuthLimiter(limit) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => {
      const email = String(req.body?.email ?? '')
        .trim()
        .toLowerCase()
        .slice(0, 254);
      return `${ipKeyGenerator(req.ip)}|${email}`;
    },
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many attempts. Please try again in 15 minutes' },
  });
}
