import type { ErrorCode } from "./enums.js";

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorPayload {
  code: ErrorCode;
  message: string;
  fields?: Record<string, string[]>;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorPayload;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface PlatformSettings {
  commissionBps: number;
  holdDays: number;
  minPayoutCents: number;
}

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMeta;
}
