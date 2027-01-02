import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin } from "better-auth/plugins";
import { prisma } from "@looksbay/db";

export interface AuthEmailHandlers {
  sendVerificationEmail?: (params: {
    user: { id: string; email: string; name: string };
    url: string;
  }) => Promise<void>;
  sendResetPassword?: (params: {
    user: { id: string; email: string; name: string };
    url: string;
  }) => Promise<void>;
}

const emailHandlers: AuthEmailHandlers = {};

export function registerAuthEmailHandlers(handlers: AuthEmailHandlers): void {
  emailHandlers.sendVerificationEmail = handlers.sendVerificationEmail;
  emailHandlers.sendResetPassword = handlers.sendResetPassword;
}

const webPort = process.env.WEB_PORT || "3000";
const webUrl = process.env.WEB_URL || `http://localhost:${webPort}`;
const betterAuthUrl = process.env.BETTER_AUTH_URL || webUrl;
const secret =
  process.env.BETTER_AUTH_SECRET ||
  "looksbay_dev_better_auth_secret_key_change_in_production_2027_x9z";

const trustedOrigins = Array.from(
  new Set(
    [
      webUrl,
      betterAuthUrl,
      ...(process.env.NODE_ENV !== "production"
        ? [`http://localhost:${webPort}`, `http://127.0.0.1:${webPort}`]
        : []),
    ].filter(Boolean)
  )
);

const googleEnabled = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
);

const authInstance = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  baseURL: betterAuthUrl,
  secret,
  trustedOrigins,
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "USER",
        input: false,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    async sendResetPassword({ user, url }) {
      if (emailHandlers.sendResetPassword) {
        await emailHandlers.sendResetPassword({
          user: { id: user.id, email: user.email, name: user.name },
          url,
        });
      }
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    async sendVerificationEmail({ user, url }) {
      if (emailHandlers.sendVerificationEmail) {
        await emailHandlers.sendVerificationEmail({
          user: { id: user.id, email: user.email, name: user.name },
          url,
        });
      }
    },
  },
  ...(googleEnabled
    ? {
        socialProviders: {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          },
        },
      }
    : {}),
  plugins: [
    admin({
      defaultRole: "USER",
      adminRoles: ["ADMIN"],
    }),
  ],
});

export interface LooksbayAuthSession {
  user: {
    id: string;
    email: string;
    name: string;
    emailVerified: boolean;
    image?: string | null;
    role?: string | null;
  };
  session: {
    id: string;
    userId: string;
    expiresAt: Date;
    token: string;
  };
}

export interface LooksbayAuth {
  handler: (request: Request) => Promise<Response>;
  api: {
    getSession: (opts: { headers: Headers }) => Promise<LooksbayAuthSession | null>;
    signUpEmail: (opts: {
      body: {
        name: string;
        email: string;
        password: string;
        callbackURL?: string;
      };
      headers?: Headers;
      asResponse: true;
    }) => Promise<Response>;
  };
}

export const auth: LooksbayAuth = authInstance;
