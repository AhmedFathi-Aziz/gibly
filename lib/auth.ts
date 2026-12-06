import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { createDatabase } from "@/lib/db/client";
import * as schema from "@/lib/db/schema";
import { MockEmailProvider } from "@/lib/integrations/email";
import { getAuthTrustedOrigins } from "@/lib/auth/origins";

type AuthEnvironment = {
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  NEXTJS_ENV?: string;
};

export function createAuth(d1: D1Database, environment: AuthEnvironment) {
  const secret = environment.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "BETTER_AUTH_SECRET must be configured with at least 32 characters.",
    );
  }

  const db = createDatabase(d1);
  const baseURL = environment.BETTER_AUTH_URL ?? "http://127.0.0.1:8787";

  return betterAuth({
    baseURL,
    secret,
    trustedOrigins: getAuthTrustedOrigins(baseURL, environment),
    database: drizzleAdapter(db, {
      provider: "sqlite",
      schema: {
        ...schema,
        user: schema.users,
        session: schema.sessions,
        account: schema.accounts,
        verification: schema.verifications,
      },
    }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: environment.NEXTJS_ENV === "production",
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    emailVerification: {
      sendVerificationEmail: async ({ user, url }) => {
        await new MockEmailProvider().send({
          to: user.email,
          subject: "Verify your Gibly email",
          text: `Verify your Gibly account: ${url}`,
        });
      },
    },
    advanced: {
      useSecureCookies: baseURL.startsWith("https://"),
      cookiePrefix: "gibly",
    },
    hooks: {
      after: createAuthMiddleware(async (context) => {
        if (context.path.startsWith("/sign-up") && context.context.newSession) {
          const now = new Date();
          const user = context.context.newSession.user;

          await db
            .insert(schema.customerProfiles)
            .values({
              id: crypto.randomUUID(),
              userId: user.id,
              preferredLocale: "en",
              status: "active",
              createdAt: now,
              updatedAt: now,
            })
            .onConflictDoNothing();

          await db
            .insert(schema.userRoles)
            .values({
              userId: user.id,
              roleId: "customer",
            })
            .onConflictDoNothing();
        }
      }),
    },
    plugins: [nextCookies()],
  });
}
