import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { createAuthLimiter } from './middleware/rateLimit.js';
import { healthCheck, noStore } from './middleware/hosting.js';
import { apiRoutes } from './routes/index.js';

const frontendBuild = fileURLToPath(new URL('../../frontend/dist', import.meta.url));

// Building the app separately from starting it lets the tests use it without
// opening a network port.
export function createApp({ authAttemptLimit = 10 } = {}) {
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY);

  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '50kb' }));
  app.use(cookieParser());

  app.use('/api', noStore);
  app.get('/api/health', healthCheck);
  app.use(['/api/auth/login', '/api/auth/register'], createAuthLimiter(authAttemptLimit));
  app.use('/api', apiRoutes);
  app.use('/api', notFound);

  // In production, Express also serves the built React app. Sharing one origin
  // keeps the login cookie simple.
  if (env.isProduction && existsSync(frontendBuild)) {
    app.use(express.static(frontendBuild));
    app.get('/{*path}', (req, res) => res.sendFile('index.html', { root: frontendBuild }));
  }

  app.use(errorHandler);
  return app;
}
