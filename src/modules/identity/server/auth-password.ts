import "server-only"
import type { BetterAuthOptions } from "better-auth"
import type { AuthSecurityEventSink } from "@/modules/identity/server/auth-events"

type OnPasswordReset = NonNullable<
  NonNullable<BetterAuthOptions["emailAndPassword"]>["onPasswordReset"]
>

export function createOnPasswordReset(emit: AuthSecurityEventSink): OnPasswordReset {
  return async ({ user }) => {
    await emit({ type: "auth.password.reset", userId: user.id })
  }
}
