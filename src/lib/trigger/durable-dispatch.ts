export type DurablePayloadValue = string | number | boolean | null

export type DurablePayload = Readonly<Record<string, DurablePayloadValue>>

export type DurableDispatchRequest = {
  taskId: string
  payload: DurablePayload
  workKey: string
  delayUntil?: Date
  concurrencyKey?: string
  tags?: readonly string[]
}

export const DISPATCH_FAILURE_REASONS = ["unconfigured", "invalid_request", "rejected", "unavailable"] as const

export type DispatchFailureReason = (typeof DISPATCH_FAILURE_REASONS)[number]

export type DispatchOutcome =
  | { ok: true; runId: string }
  | { ok: false; reason: DispatchFailureReason }

export type CancelOutcome =
  | { ok: true }
  | { ok: false; reason: Exclude<DispatchFailureReason, "invalid_request"> }

export type DurableDispatcher = {
  dispatch(request: DurableDispatchRequest): Promise<DispatchOutcome>
  cancel(runId: string): Promise<CancelOutcome>
}

export const TASK_ID_PATTERN = /^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)+$/

export const WORK_KEY_PATTERN = /^[\w:.-]{1,256}$/

export const MAX_DISPATCH_TAGS = 10

export const TAG_PATTERN = /^[\w:.-]{1,128}$/

export function isValidDispatchRequest(request: DurableDispatchRequest): boolean {
  const tags = request.tags ?? []
  return (
    TASK_ID_PATTERN.test(request.taskId) &&
    WORK_KEY_PATTERN.test(request.workKey) &&
    (request.concurrencyKey === undefined || WORK_KEY_PATTERN.test(request.concurrencyKey)) &&
    (request.delayUntil === undefined || !Number.isNaN(request.delayUntil.getTime())) &&
    tags.length <= MAX_DISPATCH_TAGS &&
    tags.every((tag) => TAG_PATTERN.test(tag))
  )
}

export const unconfiguredDispatcher: DurableDispatcher = {
  dispatch: async () => ({ ok: false, reason: "unconfigured" }),
  cancel: async () => ({ ok: false, reason: "unconfigured" }),
}
