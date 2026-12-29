/**
 * An error that maps directly to an HTTP response.
 * Throw it from services/routes and the central error handler in app.js
 * will turn it into `{ error: message, details? }` with the given status.
 */
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}
