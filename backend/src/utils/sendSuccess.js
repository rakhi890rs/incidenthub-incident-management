// Keeps every successful response in the same shape.
export function sendSuccess(res, { status = 200, message = 'OK', data = null }) {
  res.status(status).json({ success: true, message, data });
}
