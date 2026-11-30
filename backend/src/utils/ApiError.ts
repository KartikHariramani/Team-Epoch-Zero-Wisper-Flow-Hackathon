export class ApiError extends Error {
  public statusCode: number;
  public errorCode: string;
  public details?: any;

  constructor(statusCode: number, message: string, errorCode: string = 'INTERNAL_ERROR', details?: any) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static badRequest(message: string, errorCode: string = 'BAD_REQUEST', details?: any) { return new ApiError(400, message, errorCode, details); }
  static unauthorized(message = 'Please sign in.', errorCode = 'UNAUTHENTICATED') { return new ApiError(401, message, errorCode); }
  static forbidden(message = 'You are not allowed to do this.', errorCode = 'FORBIDDEN') { return new ApiError(403, message, errorCode); }
  static notFound(message: string, errorCode: string = 'NOT_FOUND') { return new ApiError(404, message, errorCode); }
  static conflict(message: string, errorCode: string = 'CONFLICT') { return new ApiError(409, message, errorCode); }
  static tooMany(message = 'Too many attempts. Please wait and try again.', errorCode = 'RATE_LIMITED', retryAfterSec = 60) {
    return new ApiError(429, message, errorCode, { retryAfterSec });
  }
  static internal(message: string = 'Internal Server Error', errorCode: string = 'INTERNAL_ERROR') { return new ApiError(500, message, errorCode); }
}
