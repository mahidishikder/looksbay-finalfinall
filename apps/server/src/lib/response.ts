import type { Response } from "express";
import type { PaginationMeta } from "@looksbay/shared";

export function sendSuccess<T>(
  res: Response,
  data: T,
  status = 200,
  meta?: PaginationMeta
): void {
  if (meta) {
    res.status(status).json({ success: true, data, meta });
    return;
  }
  res.status(status).json({ success: true, data });
}

export function buildPaginationMeta(
  page: number,
  pageSize: number,
  total: number
): PaginationMeta {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
