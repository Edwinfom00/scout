export const RUN_ACCESS_FAILURE_REASONS = ["unconfigured", "invalid_request", "unavailable"] as const

export type RunAccessFailureReason = (typeof RUN_ACCESS_FAILURE_REASONS)[number]

export type RunAccessOutcome =
  | { ok: true; runId: string; accessToken: string; expiresAt: Date }
  | { ok: false; reason: RunAccessFailureReason }

export type RunAccessIssuer = {
  issueReadToken(runId: string, lifetimeSeconds: number): Promise<RunAccessOutcome>
}

export const RUN_ID_PATTERN = /^run_[\w]{1,128}$/

export const MIN_RUN_ACCESS_SECONDS = 30

export const MAX_RUN_ACCESS_SECONDS = 3600

export function isValidRunAccessRequest(runId: string, lifetimeSeconds: number): boolean {
  return (
    RUN_ID_PATTERN.test(runId) &&
    Number.isInteger(lifetimeSeconds) &&
    lifetimeSeconds >= MIN_RUN_ACCESS_SECONDS &&
    lifetimeSeconds <= MAX_RUN_ACCESS_SECONDS
  )
}

export const unconfiguredRunAccess: RunAccessIssuer = {
  issueReadToken: async () => ({ ok: false, reason: "unconfigured" }),
}

export function createInMemoryRunAccess(now: () => Date = () => new Date()): RunAccessIssuer & {
  readonly issued: readonly { runId: string; lifetimeSeconds: number }[]
} {
  const issued: { runId: string; lifetimeSeconds: number }[] = []
  return {
    issued,
    async issueReadToken(runId, lifetimeSeconds) {
      if (!isValidRunAccessRequest(runId, lifetimeSeconds)) return { ok: false, reason: "invalid_request" }
      issued.push({ runId, lifetimeSeconds })
      return {
        ok: true,
        runId,
        accessToken: `memory_token_${issued.length}`,
        expiresAt: new Date(now().getTime() + lifetimeSeconds * 1000),
      }
    },
  }
}
