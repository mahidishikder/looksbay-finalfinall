import type { ApiErrorPayload, ApiResponse, ErrorCode, PaginationMeta } from "@looksbay/shared";

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;
  public readonly fields?: Record<string, string[]>;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message);
    this.name = "ApiError";
    this.status = status;
    this.code = payload.code;
    this.fields = payload.fields;
  }
}

export interface ApiResultWithMeta<T> {
  data: T;
  meta: PaginationMeta;
}

function getBaseUrl(): string {
  if (typeof window !== "undefined") {
    return "";
  }
  const apiPort = process.env.API_PORT || "4000";
  return process.env.API_INTERNAL_URL || `http://localhost:${apiPort}`;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { cookieHeader?: string } = {}
): Promise<ApiResponse<T>> {
  const { cookieHeader, headers, ...rest } = options;
  const url = path.startsWith("http") ? path : `${getBaseUrl()}${path}`;

  const mergedHeaders = new Headers(headers);
  if (!mergedHeaders.has("Content-Type") && rest.body && !(rest.body instanceof FormData)) {
    mergedHeaders.set("Content-Type", "application/json");
  }
  if (cookieHeader) {
    mergedHeaders.set("cookie", cookieHeader);
  }

  const response = await fetch(url, {
    ...rest,
    headers: mergedHeaders,
    credentials: "include",
  });

  if (response.status === 204) {
    return { success: true, data: undefined as T };
  }

  const text = await response.text();
  let json: ApiResponse<T>;
  try {
    json = JSON.parse(text) as ApiResponse<T>;
  } catch {
    throw new ApiError(response.status, {
      code: "INTERNAL_ERROR",
      message: text || `Request failed with status ${response.status}`,
    });
  }

  if (!response.ok || !json.success) {
    const errPayload: ApiErrorPayload = !json.success
      ? json.error
      : {
          code: "INTERNAL_ERROR",
          message: `Request failed with status ${response.status}`,
        };
    throw new ApiError(response.status, errPayload);
  }

  return json;
}

export async function apiClient<T>(
  path: string,
  options?: RequestInit & { cookieHeader?: string }
): Promise<T> {
  const result = await apiRequest<T>(path, options);
  if (!result.success) {
    throw new ApiError(500, result.error);
  }
  return result.data;
}

export async function apiClientWithMeta<T>(
  path: string,
  options?: RequestInit & { cookieHeader?: string }
): Promise<ApiResultWithMeta<T>> {
  const result = await apiRequest<T>(path, options);
  if (!result.success) {
    throw new ApiError(500, result.error);
  }
  return {
    data: result.data,
    meta: result.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 1 },
  };
}
