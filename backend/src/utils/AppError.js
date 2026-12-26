// An error we expect and want to explain to the user, with its HTTP status.
// Anything that is not an AppError is treated as a bug and returned as a 500.
export class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}
