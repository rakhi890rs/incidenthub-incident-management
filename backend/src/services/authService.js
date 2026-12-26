import bcrypt from 'bcryptjs';
import { ROLES } from '../config/constants.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

// More rounds make each password guess slower. Tests use the minimum for speed.
const HASH_ROUNDS = env.NODE_ENV === 'test' ? 4 : 12;

// Compared against when the email is unknown, so both kinds of failed login
// take about the same time and don't reveal which emails exist.
const placeholderHash = bcrypt.hashSync('no-such-user', HASH_ROUNDS);

export const hashPassword = (password) => bcrypt.hash(password, HASH_ROUNDS);

export function toPublicUser(user) {
  return { _id: user._id, name: user.name, email: user.email, role: user.role };
}

export async function registerUser({ name, email, password }) {
  const user = await User.create({
    name,
    email,
    password: await hashPassword(password),
    role: ROLES.ENGINEER, // always, whatever the request contained
  });
  return toPublicUser(user);
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  const matches = await bcrypt.compare(password, user?.password ?? placeholderHash);
  if (!user || !matches) throw new AppError(401, 'Incorrect email or password');
  return toPublicUser(user);
}

export async function listUsers({ role }) {
  const users = await User.find(role ? { role } : {}).sort({ name: 1 });
  return users.map(toPublicUser);
}
