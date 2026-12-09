import { ApiError, configure, runs, tasks } from "@trigger.dev/sdk"
import type { TriggerEnv } from "@/lib/env"
import {
  isValidDispatchRequest,
  type DispatchFailureReason,
  type DurableDispatcher,
} from "@/lib/trigger/durable-dispatch"

const RETRYABLE_STATUSES = new Set([408, 425, 429])

export function classifyTriggerError(error: unknown): Extract<DispatchFailureReason, "rejected" | "unavailable"> {
  if (!(error instanceof ApiError) || error.status === undefined) return "unavailable"
  if (RETRYABLE_STATUSES.has(error.status) || error.status >= 500) return "unavailable"
  return "rejected"
}

export function createTriggerDispatcher(env: TriggerEnv): DurableDispatcher {
  configure({ accessToken: env.TRIGGER_SECRET_KEY })

  return {
    async dispatch(request) {
      if (!isValidDispatchRequest(request)) return { ok: false, reason: "invalid_request" }

      try {
        const handle = await tasks.trigger(request.taskId, request.payload, {
          idempotencyKey: request.workKey,
          delay: request.delayUntil,
          concurrencyKey: request.concurrencyKey,
          tags: request.tags ? [...request.tags] : undefined,
        })
        return { ok: true, runId: handle.id }
      } catch (error) {
        return { ok: false, reason: classifyTriggerError(error) }
      }
    },

    async cancel(runId) {
      try {
        await runs.cancel(runId)
        return { ok: true }
      } catch (error) {
        return { ok: false, reason: classifyTriggerError(error) }
      }
    },
  }
}
