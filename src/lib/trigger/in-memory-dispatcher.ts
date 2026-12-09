import {
  isValidDispatchRequest,
  type DispatchFailureReason,
  type DurableDispatchRequest,
  type DurableDispatcher,
} from "@/lib/trigger/durable-dispatch"

export type RecordedDispatch = DurableDispatchRequest & { runId: string }

export type InMemoryDispatcher = DurableDispatcher & {
  readonly dispatched: readonly RecordedDispatch[]
  readonly cancelled: readonly string[]
  failNextWith(reason: Exclude<DispatchFailureReason, "invalid_request">): void
}

export function createInMemoryDispatcher(): InMemoryDispatcher {
  const dispatched: RecordedDispatch[] = []
  const cancelled: string[] = []
  const runIdsByWorkKey = new Map<string, string>()
  let pendingFailure: Exclude<DispatchFailureReason, "invalid_request"> | undefined

  function takeFailure() {
    const failure = pendingFailure
    pendingFailure = undefined
    return failure
  }

  return {
    dispatched,
    cancelled,

    failNextWith(reason) {
      pendingFailure = reason
    },

    async dispatch(request) {
      if (!isValidDispatchRequest(request)) return { ok: false, reason: "invalid_request" }
      const failure = takeFailure()
      if (failure) return { ok: false, reason: failure }

      const existing = runIdsByWorkKey.get(request.workKey)
      if (existing) return { ok: true, runId: existing }

      const runId = `run_memory_${dispatched.length + 1}`
      runIdsByWorkKey.set(request.workKey, runId)
      dispatched.push({ ...request, runId })
      return { ok: true, runId }
    },

    async cancel(runId) {
      const failure = takeFailure()
      if (failure) return { ok: false, reason: failure }
      cancelled.push(runId)
      return { ok: true }
    },
  }
}
