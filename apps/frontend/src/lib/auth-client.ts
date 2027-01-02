"use client";

import { createAuthClient } from "better-auth/react";
import { adminClient, inferAdditionalFields } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  baseURL:
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL ||
        `http://localhost:${process.env.WEB_PORT || "3000"}`,
  plugins: [
    adminClient(),
    inferAdditionalFields({
      user: {
        role: { type: "string", required: false },
      },
    }),
  ],
});
