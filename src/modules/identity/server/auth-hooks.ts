import "server-only";
import type { BetterAuthOptions } from "better-auth";
import type { AuthSecurityEventSink } from "@/modules/identity/server/auth-events";

export type AuthDatabaseHooks = NonNullable<BetterAuthOptions["databaseHooks"]>;

export function createAuthDatabaseHooks(
  emit: AuthSecurityEventSink,
): AuthDatabaseHooks {
  return {
    user: {
      create: {
        before: async (user) => {
          if (!user.emailVerified) {
            await emit({
              type: "auth.user.rejected",
              reason: "unverified_email",
            });
            return false;
          }
        },
        after: async (user) => {
          await emit({ type: "auth.user.created", userId: user.id });
        },
      },
    },
    session: {
      create: {
        after: async (session) => {
          await emit({
            type: "auth.session.created",
            userId: session.userId,
            sessionId: session.id,
          });
        },
      },
      delete: {
        after: async (session) => {
          await emit({
            type: "auth.session.revoked",
            userId: session.userId,
            sessionId: session.id,
          });
        },
      },
    },
    account: {
      create: {
        after: async (account) => {
          await emit({
            type: "auth.account.linked",
            userId: account.userId,
            providerId: account.providerId,
          });
        },
      },
      delete: {
        after: async (account) => {
          await emit({
            type: "auth.account.unlinked",
            userId: account.userId,
            providerId: account.providerId,
          });
        },
      },
    },
  };
}
