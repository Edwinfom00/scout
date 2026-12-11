export const ComposioToolkit = {
  Gmail: "gmail",
  Outlook: "outlook",
  GoogleCalendar: "googlecalendar",
  GitHub: "github",
  Slack: "slack",
  LinkedIn: "linkedin",
} as const

export type ComposioToolkit = (typeof ComposioToolkit)[keyof typeof ComposioToolkit]

const toolkitSlugs: ReadonlySet<string> = new Set(Object.values(ComposioToolkit))

export function isComposioToolkit(value: string): value is ComposioToolkit {
  return toolkitSlugs.has(value)
}

export const COMPOSIO_CONNECTION_STATUSES = ["connected", "pending", "disconnected"] as const

export type ComposioConnectionStatus = (typeof COMPOSIO_CONNECTION_STATUSES)[number]

export const COMPOSIO_ERRORS = {
  unauthenticated: "unauthenticated",
  unknownToolkit: "unknown_toolkit",
  invalidRequest: "invalid_request",
  authorizationRequired: "authorization_required",
  stateUnavailable: "connection_state_unavailable",
  unconfigured: "connections_unavailable",
  unavailable: "provider_unavailable",
} as const

export type ComposioErrorCode = (typeof COMPOSIO_ERRORS)[keyof typeof COMPOSIO_ERRORS]

export function composioConnectionPath(toolkit: ComposioToolkit): string {
  return `/api/composio/connections/${toolkit}`
}
