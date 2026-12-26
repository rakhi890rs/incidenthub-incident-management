import 'dotenv/config';
import { z } from 'zod';

// Checking the settings once at startup means a missing secret stops the
// server immediately, instead of causing a confusing failure later.
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1, 'is required'),
  // Named separately, because a connection string without a database name would
  // silently use MongoDB's shared "test" database.
  MONGODB_DB_NAME: z.string().min(1).default('incidenthub'),
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  JWT_EXPIRES_IN_HOURS: z.coerce.number().positive().default(8),
  // A browser never sends a slash at the end of an origin, so one is removed.
  CLIENT_ORIGIN: z
    .url('must be a full address such as https://example.com')
    .default('http://localhost:5173')
    .transform((value) => value.replace(/\/+$/, '')),
  COOKIE_SAME_SITE: z.enum(['lax', 'none']).default('lax'),
  // Adds the admin and sample data when the server starts. Meant for hosting
  // without a command line, where "npm run seed:demo" cannot be run.
  SEED_ON_START: z.enum(['true', 'false']).default('false'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  const problems = result.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`);
  console.error(`Invalid environment settings. Check backend/.env:\n${problems.join('\n')}`);
  process.exit(1);
}

export const env = {
  ...result.data,
  isProduction: result.data.NODE_ENV === 'production',
};
