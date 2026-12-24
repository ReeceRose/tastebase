import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { db } from "@/db";
import {
  accounts,
  sessions,
  users,
  verificationTokens,
} from "@/db/schema.base";
import {
  deleteAccountFiles,
  rememberAccountFiles,
} from "@/lib/auth/account-files";
import {
  clearFailedSignIns,
  isSignInLocked,
  recordFailedSignIn,
  SIGN_IN_LOCKED_MESSAGE,
} from "@/lib/auth/sign-in-throttle";
import {
  areSignUpsOpen,
  SIGN_UPS_CLOSED_MESSAGE,
} from "@/lib/auth/sign-up-policy";
import { env } from "@/lib/config/env";
import { createOperationLogger } from "@/lib/logging/logger";

// BetterAuth hook context types
interface AuthContext {
  path: string;
  body?: Record<string, unknown>;
  returned?: {
    user?: {
      id: string;
      email?: string;
    };
  };
}

const logger = createOperationLogger("auth");

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "sqlite",
    usePlural: true,
    schema: {
      users,
      sessions,
      accounts,
      verifications: verificationTokens,
    },
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    revokeSessionsOnPasswordReset: true,
    requireEmailVerification: false, // Simplified for single-user recipe app
    sendResetPassword: async ({ user, url }) => {
      // For single-user local deployment, log the reset link instead of sending email
      logger.info(
        {
          userId: user.id,
          resetLink: url,
          email: user.email,
        },
        "Password reset requested - reset link generated",
      );

      // In a production multi-user setup, you would send email here
      // For local single-user deployment, the link is logged for manual access
      return;
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days - convenient for recipe browsing
    updateAge: 60 * 60 * 24, // 24 hours - update session daily for fresh recipe access
    // Off so revoked sessions and changed preferences apply straight away. The
    // lookup is a local SQLite read, so the cache would save almost nothing.
    cookieCache: {
      enabled: false,
    },
  },
  user: {
    additionalFields: {
      // Recipe app specific user preferences
      preferredTemperatureUnit: {
        type: "string",
        defaultValue: "fahrenheit", // fahrenheit or celsius
      },
      preferredWeightUnit: {
        type: "string",
        defaultValue: "imperial", // imperial (oz, lb) or metric (g, kg)
      },
      preferredVolumeUnit: {
        type: "string",
        defaultValue: "imperial", // imperial (tsp, tbsp, cup, fl oz) or metric (ml, l)
      },
    },
    deleteUser: {
      enabled: true,
      beforeDelete: async (user) => {
        await rememberAccountFiles(user.id);
      },
      afterDelete: async (user) => {
        await deleteAccountFiles(user.id);
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email" && !(await areSignUpsOpen())) {
        throw new APIError("FORBIDDEN", { message: SIGN_UPS_CLOSED_MESSAGE });
      }
      if (ctx.path === "/sign-in/email" && isSignInLocked(ctx.body?.email)) {
        throw new APIError("TOO_MANY_REQUESTS", {
          message: SIGN_IN_LOCKED_MESSAGE,
        });
      }
    }),
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-in/email") return;
      const { returned } = ctx.context;
      if (!(returned instanceof APIError)) clearFailedSignIns(ctx.body?.email);
      else if (returned.statusCode === 401) recordFailedSignIn(ctx.body?.email);
    }),
  },
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: [env.BETTER_AUTH_URL, "http://localhost:3000"],
  advanced: {
    database: {
      generateId: () => {
        // Use crypto.randomUUID for secure ID generation
        return crypto.randomUUID();
      },
    },
    hooks: {
      after: [
        {
          matcher: (context: AuthContext) => {
            return (
              context.path === "/sign-up/email" ||
              context.path === "/sign-in/email"
            );
          },
          handler: async (ctx: AuthContext) => {
            if (ctx.returned?.user) {
              logger.info(
                { userId: ctx.returned.user.id, method: ctx.path },
                "User authentication successful",
              );
            }
          },
        },
        {
          matcher: (context: AuthContext) => context.path === "/sign-out",
          handler: async (_ctx: AuthContext) => {
            logger.info("User signed out");
          },
        },
      ],
      before: [
        {
          matcher: (context: AuthContext) => context.path === "/sign-up/email",
          handler: async (ctx: AuthContext) => {
            logger.info({ email: ctx.body?.email }, "User signup attempt");
          },
        },
      ],
    },
  },
  rateLimit: {
    window: 60, // 1 minute window
    max: 30, // 30 requests per minute - generous for recipe browsing
  },
});
