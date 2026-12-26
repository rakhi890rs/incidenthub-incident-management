import { ROLES } from '../config/constants.js';
import { User } from '../models/User.js';
import { hashPassword } from '../services/authService.js';
import { registerBody } from '../validators/authValidators.js';
import { addDemoData } from './demoData.js';

// Creates the first admin, and the sample data if asked. Passwords come only
// from environment variables, never from the code.
export async function seed({ demo = false, settings = process.env } = {}) {
  const admin = await findOrCreateAdmin(settings);
  if (!demo) return;
  const added = await addDemoData(admin, settings.DEMO_PASSWORD);
  console.log(`Sample data: added ${added.services} services and ${added.incidents} incidents`);
}

async function findOrCreateAdmin(settings) {
  const result = registerBody.safeParse({
    name: settings.ADMIN_NAME,
    email: settings.ADMIN_EMAIL,
    password: settings.ADMIN_PASSWORD,
  });
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `  ${issue.message}`);
    throw new Error(`Check the ADMIN_* settings:\n${problems.join('\n')}`);
  }

  const existing = await User.findOne({ email: result.data.email });
  if (existing && existing.role !== ROLES.ADMIN) {
    throw new Error(`${existing.email} already belongs to an engineer. Use another ADMIN_EMAIL`);
  }
  if (existing) {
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
