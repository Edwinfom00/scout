export const ComposioToolkit = {
  Gmail: "gmail",
  Outlook: "outlook",
  GoogleCalendar: "googlecalendar",
  GitHub: "github",
  Slack: "slack",
  LinkedIn: "linkedin",
} as const

export type CuratedToolkit = (typeof ComposioToolkit)[keyof typeof ComposioToolkit]

export type ToolkitSlug = string

export const TOOL_BRANDS: Record<CuratedToolkit, { name: string }> = {
  linkedin: { name: "LinkedIn" },
  gmail: { name: "Gmail" },
  outlook: { name: "Outlook" },
  googlecalendar: { name: "Google Calendar" },
  github: { name: "GitHub" },
  slack: { name: "Slack" },
}

const COMPOSIO_LOGO_ORIGIN = "https://logos.composio.dev/api/"

export function composioLogoOf(toolkit: ToolkitSlug) {
  return `${COMPOSIO_LOGO_ORIGIN}${encodeURIComponent(toolkit)}`
}

export const TOOLKIT_SLUG_PATTERN = /^[a-z0-9][a-z0-9_]{0,63}$/

const curatedSlugs: ReadonlySet<string> = new Set(Object.values(ComposioToolkit))

export function isCuratedToolkit(value: string): value is CuratedToolkit {
  return curatedSlugs.has(value)
}

export function isToolkitSlug(value: string): value is ToolkitSlug {
  return TOOLKIT_SLUG_PATTERN.test(value)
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

export function composioConnectionPath(toolkit: ToolkitSlug): string {
  return `/api/composio/connections/${encodeURIComponent(toolkit)}`
}
