import { cookies } from "next/headers";
import type { Role, SellerStatus } from "@looksbay/shared";
import { apiClient, ApiError } from "./api-client";

export interface ServerUserProfile {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  role: Role;
  createdAt: string;
  sellerProfile: {
    id: string;
    handle: string;
    displayName: string;
    status: SellerStatus;
    rejectionReason: string | null;
  } | null;
}

export async function getServerSession(): Promise<ServerUserProfile | null> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  if (!cookieHeader) {
    return null;
  }

  try {
    return await apiClient<ServerUserProfile>("/api/v1/me", {
      cookieHeader,
      cache: "no-store",
    });
  } catch (err) {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
      return null;
    }
    return null;
  }
}

export async function getCookieHeaderString(): Promise<string> {
  const cookieStore = await cookies();
  return cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");
}
