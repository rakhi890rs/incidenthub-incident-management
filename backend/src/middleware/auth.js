import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { COOKIE_NAME, readUserId } from '../utils/authCookie.js';

// "Who are you?" Answers 401 when we don't know.
export async function authenticate(req, res, next) {
  const token = req.cookies[COOKIE_NAME];
  if (!token) throw new AppError(401, 'Please log in to continue');

  let userId;
  try {
    userId = readUserId(token);
  } catch {
    throw new AppError(401, 'Your session has expired. Please log in again');
  }

  // Loading the user each time means the role always comes from the database,
  // so a role change takes effect at once.
  const user = await User.findById(userId);
  if (!user) throw new AppError(401, 'This account no longer exists');

  req.user = user;
  next();
}

// "Are you allowed to do this?" Answers 403 when the role doesn't fit.
export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(403, 'You do not have permission to do this');
    }
    next();
  };
}
