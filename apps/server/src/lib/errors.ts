import type { ErrorCode } from "@looksbay/shared";

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly status: number;
  public readonly fields?: Record<string, string[]>;

  constructor(
    code: ErrorCode,
    status: number,
    message: string,
    fields?: Record<string, string[]>
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.fields = fields;
  }

  static validation(message: string, fields?: Record<string, string[]>): AppError {
    return new AppError("VALIDATION_ERROR", 400, message, fields);
  }

  static unauthenticated(message = "Authentication required"): AppError {
    return new AppError("UNAUTHENTICATED", 401, message);
  }

  static forbidden(message = "You do not have permission to perform this action"): AppError {
    return new AppError("FORBIDDEN", 403, message);
  }

  static notFound(message = "Resource not found"): AppError {
    return new AppError("NOT_FOUND", 404, message);
  }

  static conflict(message: string): AppError {
    return new AppError("CONFLICT", 409, message);
  }

  static alreadyOwned(message = "You already own a license for this template"): AppError {
    return new AppError("ALREADY_OWNED", 409, message);
  }

  static invalidState(message: string): AppError {
    return new AppError("INVALID_STATE", 422, message);
  }

  static insufficientBalance(message = "Insufficient available balance"): AppError {
    return new AppError("INSUFFICIENT_BALANCE", 422, message);
  }

  static couponInvalid(message = "Coupon is invalid, expired, or usage limit reached"): AppError {
    return new AppError("COUPON_INVALID", 422, message);
  }
}
