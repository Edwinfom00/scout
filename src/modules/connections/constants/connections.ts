import { ComposioToolkit } from "@/lib/composio/toolkits";

export const TOOL_CONNECTION_CATALOG_VERSION = "1";

export const TOOL_CONNECTION_DECISIONS = [
  "authorized",
  "connected",
  "skipped",
  "deferred",
  "disconnected",
] as const;

export const TOOL_CONNECTION_RESOLVED_DECISIONS = [
  "connected",
  "skipped",
  "deferred",
  "disconnected",
] as const;

export const TOOL_CONNECTION_SET_ASIDE_DECISIONS = [
  "skipped",
  "deferred",
] as const;

export const CONNECTION_ACCESS = ["read", "act"] as const;

export const TOOL_CATEGORIES = [
  "network",
  "email",
  "calendar",
  "code",
  "messaging",
] as const;

export const OFFERED_TOOLS = [
  {
    toolkit: ComposioToolkit.LinkedIn,
    category: "network",
    access: ["read", "act"],
    recommended: true,
    source: "curated",
  },
  {
    toolkit: ComposioToolkit.Gmail,
    category: "email",
    access: ["read", "act"],
    recommended: true,
    source: "curated",
  },
  {
    toolkit: ComposioToolkit.Outlook,
    category: "email",
    access: ["read", "act"],
    recommended: true,
    source: "curated",
  },
  {
    toolkit: ComposioToolkit.GoogleCalendar,
    category: "calendar",
    access: ["read", "act"],
    recommended: true,
    source: "curated",
  },
  {
    toolkit: ComposioToolkit.GitHub,
    category: "code",
    access: ["read"],
    recommended: false,
    source: "curated",
  },
  {
    toolkit: ComposioToolkit.Slack,
    category: "messaging",
    access: ["act"],
    recommended: false,
    source: "curated",
  },
] as const;

export const CONNECTIONS_ERRORS = [
  "invalid_input",
  "unauthenticated",
  "connections_store_unavailable",
  "authorization_required",
  "already_connected",
  "connections_unavailable",
  "provider_unavailable",
  "toolkit_unavailable",
] as const;

export const CATALOG_TOOL_ACCESS = ["read", "act"] as const

export const CATALOG_SEARCH_LIMIT = 12

export const CATALOG_QUERY_MAX_LENGTH = 80
