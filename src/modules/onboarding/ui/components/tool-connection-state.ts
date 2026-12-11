import type { ComposioConnectionStatus, ComposioErrorCode } from "@/lib/composio/toolkits"
import type { ToolConnectionView, ToolConnectionsStageView } from "@/modules/onboarding/@types"

export type ToolDisplayState = "open" | "pending" | "connected" | "lost" | "deferred" | "skipped" | "disconnected"

export function toolDisplayState(
  tool: Pick<ToolConnectionView, "decision">,
  liveStatus: ComposioConnectionStatus | "loading",
  liveError: ComposioErrorCode | null,
): ToolDisplayState {
  if (tool.decision === null) return "open"
  if (tool.decision === "authorized") return "pending"
  if (tool.decision === "connected") {
    return liveStatus === "disconnected" && liveError === null ? "lost" : "connected"
  }
  return tool.decision
}

export type ToolConnectionsTally = {
  connected: number
  deferred: number
  skipped: number
  open: number
  total: number
  decided: number
  deferrable: number
}

export function tallyToolConnections(view: ToolConnectionsStageView): ToolConnectionsTally {
  const count = (predicate: (tool: ToolConnectionView) => boolean) => view.tools.filter(predicate).length
  const total = view.tools.length
  const decided = count((tool) => tool.resolved)
  return {
    connected: count((tool) => tool.decision === "connected"),
    deferred: count((tool) => tool.decision === "deferred"),
    skipped: count((tool) => tool.decision === "skipped" || tool.decision === "disconnected"),
    open: total - decided,
    total,
    decided,
    deferrable: count((tool) => tool.decision === null),
  }
}
