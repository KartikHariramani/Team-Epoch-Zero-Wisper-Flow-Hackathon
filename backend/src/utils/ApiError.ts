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

  static badRequest(message: string, errorCode: string = 'BAD_REQUEST', details?: any) {
    return new ApiError(400, message, errorCode, details);
  }

  static notFound(message: string, errorCode: string = 'NOT_FOUND') {
    return new ApiError(404, message, errorCode);
  }

  static conflict(message: string, errorCode: string = 'CONFLICT') {
    return new ApiError(409, message, errorCode);
  }

  static internal(message: string = 'Internal Server Error', errorCode: string = 'INTERNAL_ERROR') {
    return new ApiError(500, message, errorCode);
  }
}
