// npm run seed       creates the first admin from the ADMIN_* values in .env
// npm run seed:demo  also adds sample engineers, services and incidents
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { ROLES } from '../src/config/constants.js';
import { User } from '../src/models/User.js';
import { hashPassword } from '../src/services/authService.js';
import { registerBody } from '../src/validators/authValidators.js';
import { addDemoData } from './demoData.js';

async function seedAdmin() {
  const { ADMIN_NAME: name, ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
  const result = registerBody.safeParse({ name, email, password });
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `  ${issue.message}`);
    throw new Error(`Check the ADMIN_* values in backend/.env:\n${problems.join('\n')}`);
  }

  const existing = await User.findOne({ email: result.data.email });
  if (existing) {
    if (existing.role !== ROLES.ADMIN) {
      throw new Error(`${existing.email} already belongs to an engineer. Use another ADMIN_EMAIL.`);
    }
    console.log(`Admin ${existing.email} already exists`);
    return existing;
  }

  const admin = await User.create({
    ...result.data,
    password: await hashPassword(result.data.password),
    role: ROLES.ADMIN,
  });
  console.log(`Created admin ${admin.email}`);
  return admin;
}

try {
  await connectDB(env.MONGODB_URI, env.MONGODB_DB_NAME);
  const admin = await seedAdmin();
  if (process.argv.includes('--demo')) await addDemoData(admin);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
