import "server-only"
import type { CatalogToolkit, ConnectionsError, ToolConnectionsStatus } from "@/modules/connections/@types"
import type { ToolConnectionsStageError, ToolConnectionsStageView } from "@/modules/onboarding/@types"

export const CONNECTIONS_TO_STAGE_ERRORS: Record<ConnectionsError, ToolConnectionsStageError> = {
  invalid_input: "invalid_input",
  unauthenticated: "unauthenticated",
  connections_store_unavailable: "store_unavailable",
  authorization_required: "authorization_required",
  already_connected: "already_connected",
  connections_unavailable: "connections_unavailable",
  provider_unavailable: "provider_unavailable",
  toolkit_unavailable: "toolkit_unavailable",
}

export function catalogSlugsOf(status: ToolConnectionsStatus): string[] {
  return status.tools.filter(({ tool }) => tool.source === "catalog").map(({ tool }) => tool.toolkit)
}

export function toToolConnectionsStageView(
  status: ToolConnectionsStatus,
  catalog: Readonly<Record<string, CatalogToolkit>> = {},
): ToolConnectionsStageView {
  return {
    state: status.state,
    tools: status.tools.map(({ tool, latest, resolved }) => ({
      toolkit: tool.toolkit,
      source: tool.source,
      category: tool.category,
      catalog: catalog[tool.toolkit] ?? null,
      offeredAccess: tool.access,
      recommended: tool.recommended,
      decision: latest?.decision ?? null,
      access: latest?.access ?? [],
      decidedAt: latest?.createdAt ?? null,
      resolved,
    })),
  }
}
