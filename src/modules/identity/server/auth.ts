import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/db";
import * as authSchema from "@/db/auth-schema";
import type { AuthEnv } from "@/lib/env";
import { getAuthEnv } from "@/lib/server-env";
import {
  AUTH_APP_NAME,
  AUTH_COOKIE_PREFIX,
  AUTH_RATE_LIMIT,
  AUTH_SESSION,
} from "@/modules/identity/constants/auth";
import {
  logAuthSecurityEvent,
  type AuthSecurityEventSink,
} from "@/modules/identity/server/auth-events";
import { createAuthDatabaseHooks } from "@/modules/identity/server/auth-hooks";

type CreateAuthOptions = {
  env: AuthEnv;
  emit?: AuthSecurityEventSink;
};

export function createAuth({
  env,
  emit = logAuthSecurityEvent,
}: CreateAuthOptions) {
  return betterAuth({
    appName: AUTH_APP_NAME,
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: authSchema,
      transaction: false,
    }),
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        prompt: "select_account",
      },
      github: {
        clientId: env.GITHUB_CLIENT_ID,
        clientSecret: env.GITHUB_CLIENT_SECRET,
      },
    },
    emailAndPassword: {
      enabled: false,
    },
    session: {
      expiresIn: AUTH_SESSION.expiresIn,
      updateAge: AUTH_SESSION.updateAge,
      freshAge: AUTH_SESSION.freshAge,
      cookieCache: {
        enabled: true,
        maxAge: AUTH_SESSION.cookieCacheMaxAge,
        strategy: "jwe",
      },
    },
    account: {
      encryptOAuthTokens: true,
      accountLinking: {
        enabled: true,
        allowDifferentEmails: false,
      },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: AUTH_RATE_LIMIT.window,
      max: AUTH_RATE_LIMIT.max,
      customRules: AUTH_RATE_LIMIT.customRules,
    },
    advanced: {
      cookiePrefix: AUTH_COOKIE_PREFIX,
      useSecureCookies: env.BETTER_AUTH_URL.startsWith("https://"),
      database: {
        generateId: "uuid",
      },
    },
    databaseHooks: createAuthDatabaseHooks(emit),
    telemetry: {
      enabled: false,
    },
    plugins: [nextCookies()],
  });
}

export type Auth = ReturnType<typeof createAuth>;

let auth: Auth | undefined;

export function getAuth(): Auth {
  auth ??= createAuth({ env: getAuthEnv() });
  return auth;
}
