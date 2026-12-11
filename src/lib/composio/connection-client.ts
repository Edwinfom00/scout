import {
  COMPOSIO_CONNECTION_STATUSES,
  COMPOSIO_ERRORS,
  composioConnectionPath,
  type ComposioConnectionStatus,
  type ComposioErrorCode,
  type ComposioToolkit,
} from "@/lib/composio/toolkits"

export class ComposioConnectionError extends Error {
  readonly code: ComposioErrorCode

  constructor(code: ComposioErrorCode) {
    super(`Composio connection request failed: ${code}`)
    this.name = "ComposioConnectionError"
    this.code = code
  }
}

const knownErrors: ReadonlySet<string> = new Set(Object.values(COMPOSIO_ERRORS))

const knownStatuses: ReadonlySet<string> = new Set(COMPOSIO_CONNECTION_STATUSES)

async function request(toolkit: ComposioToolkit, init: RequestInit): Promise<Record<string, unknown>> {
  const response = await fetch(composioConnectionPath(toolkit), {
    ...init,
    cache: "no-store",
    credentials: "same-origin",
  })
  const body: unknown = await response.json().catch(() => null)
  const record = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {}
  if (!response.ok) {
    const code = typeof record.error === "string" && knownErrors.has(record.error) ? record.error : COMPOSIO_ERRORS.unavailable
    throw new ComposioConnectionError(code as ComposioErrorCode)
  }
  return record
}

function readStatus(record: Record<string, unknown>): ComposioConnectionStatus {
  if (typeof record.status === "string" && knownStatuses.has(record.status)) {
    return record.status as ComposioConnectionStatus
  }
  throw new ComposioConnectionError(COMPOSIO_ERRORS.unavailable)
}

export async function fetchConnectionStatus(toolkit: ComposioToolkit): Promise<ComposioConnectionStatus> {
  return readStatus(await request(toolkit, { method: "GET" }))
}

export async function requestConnectLink(toolkit: ComposioToolkit, returnTo: string): Promise<string> {
  const record = await request(toolkit, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ returnTo }),
  })
  if (typeof record.redirectUrl !== "string") throw new ComposioConnectionError(COMPOSIO_ERRORS.unavailable)
  return record.redirectUrl
}

export async function removeConnection(toolkit: ComposioToolkit): Promise<ComposioConnectionStatus> {
  return readStatus(await request(toolkit, { method: "DELETE" }))
}
