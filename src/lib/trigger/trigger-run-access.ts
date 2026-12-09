import { auth, configure } from "@trigger.dev/sdk"
import type { TriggerEnv } from "@/lib/env"
import { isValidRunAccessRequest, type RunAccessIssuer } from "@/lib/trigger/run-access"

type TokenMinter = Pick<typeof auth, "createPublicToken">

export function createTriggerRunAccess(
  env: TriggerEnv,
  minter: TokenMinter = auth,
  now: () => Date = () => new Date(),
): RunAccessIssuer {
  configure({ accessToken: env.TRIGGER_SECRET_KEY })

  return {
    async issueReadToken(runId, lifetimeSeconds) {
      if (!isValidRunAccessRequest(runId, lifetimeSeconds)) return { ok: false, reason: "invalid_request" }
      try {
        const issuedAt = now()
        const expiresAt = new Date(issuedAt.getTime() + lifetimeSeconds * 1000)
        const accessToken = await minter.createPublicToken({
          scopes: { read: { runs: [runId] } },
          expirationTime: Math.floor(expiresAt.getTime() / 1000),
        })
        return { ok: true, runId, accessToken, expiresAt }
      } catch {
        return { ok: false, reason: "unavailable" }
      }
    },
  }
}
