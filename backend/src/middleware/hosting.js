import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/sendSuccess.js';

// API replies contain private data, so no browser or CDN may keep a copy.
export function noStore(req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
}

// The hosting platform calls this to see whether the app can do its job, which
// it can't without the database.
export function healthCheck(req, res) {
  const connected = mongoose.connection.readyState === mongoose.ConnectionStates.connected;
  if (!connected) throw new AppError(503, 'The database is not connected');
  sendSuccess(res, { message: 'Healthy' });
}
