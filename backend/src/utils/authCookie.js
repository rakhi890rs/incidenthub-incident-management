import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const COOKIE_NAME = 'incidenthub_token';

const cookieOptions = {
  httpOnly: true, // JavaScript in the browser cannot read it
  // 'lax': not sent with POST or PATCH requests from other websites.
  // 'none': only for a frontend that calls the API on another domain directly.
  sameSite: env.COOKIE_SAME_SITE,
  // HTTPS only in production. Browsers also insist on it for 'none'.
  secure: env.isProduction || env.COOKIE_SAME_SITE === 'none',
  path: '/',
};

export function setAuthCookie(res, userId) {
  const seconds = Math.round(env.JWT_EXPIRES_IN_HOURS * 60 * 60);
  // Only the user id goes in. A JWT is signed, not encrypted, so anyone holding
  // it can read it.
  const token = jwt.sign({}, env.JWT_SECRET, { subject: String(userId), expiresIn: seconds });
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: seconds * 1000 });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
}

export function readUserId(token) {
  return jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }).sub;
}
