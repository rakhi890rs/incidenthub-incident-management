import { AppError } from '../utils/AppError.js';

export function notFound(req, res, next) {
  next(new AppError(404, `No API route matches ${req.method} ${req.path}`));
}

const DUPLICATE_MESSAGES = {
  email: 'An account with this email already exists',
  name: 'A service with this name already exists',
};

function toKnownError(err) {
  if (err instanceof AppError) return err;

  // MongoDB's code for breaking a unique index
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern ?? {})[0];
    return new AppError(409, DUPLICATE_MESSAGES[field] ?? 'This record already exists');
  }
  if (err.type === 'entity.parse.failed') {
    return new AppError(400, 'The request body is not valid JSON');
  }
  if (err.type === 'entity.too.large') {
    return new AppError(413, 'The request body is too large');
  }
  return null;
}

// Express treats a function with four arguments as an error handler. Every
// error thrown in a route, controller or service ends up here.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const known = toKnownError(err);
  if (known) {
    res.status(known.statusCode).json({ success: false, message: known.message });
    return;
  }

  // Unexpected: log the details for us, but don't show them to the user.
  console.error(err);
  res.status(500).json({ success: false, message: 'Something went wrong. Please try again' });
}
