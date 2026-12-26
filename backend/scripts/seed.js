// npm run seed       creates the first admin from the ADMIN_* values in .env
// npm run seed:demo  also adds sample engineers, services and incidents
// Both are safe to run again: they only add what is missing.
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { seed } from '../src/seed/index.js';

try {
  await connectDB(env.MONGODB_URI, env.MONGODB_DB_NAME);
  await seed({ demo: process.argv.includes('--demo') });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
