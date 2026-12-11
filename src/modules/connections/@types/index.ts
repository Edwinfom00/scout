import type { ComposioConnectionStatus, ComposioToolkit } from "@/lib/composio/toolkits"
import type {
  CONNECTION_ACCESS,
  CONNECTIONS_ERRORS,
  TOOL_CATEGORIES,
  TOOL_CONNECTION_DECISIONS,
  TOOL_CONNECTION_SET_ASIDE_DECISIONS,
} from "@/modules/connections/constants/connections"

type Member<T extends readonly unknown[]> = T[number]

export type ToolConnectionDecision = Member<typeof TOOL_CONNECTION_DECISIONS>

export type SetAsideDecision = Member<typeof TOOL_CONNECTION_SET_ASIDE_DECISIONS>

export type ConnectionAccess = Member<typeof CONNECTION_ACCESS>

export type ToolCategory = Member<typeof TOOL_CATEGORIES>

export type ConnectionsError = Member<typeof CONNECTIONS_ERRORS>

export type ConnectionsResult<T> = { ok: true; value: T } | { ok: false; error: ConnectionsError }

export type ConnectionsSubject = {
  userId: string
  sessionId: string | null
}

export type OfferedTool = {
  toolkit: ComposioToolkit
  category: ToolCategory
  access: readonly ConnectionAccess[]
  recommended: boolean
}

export type ToolConnectionRecord = {
  id: string
  sequence: number
  userId: string
  toolkit: ComposioToolkit
  decision: ToolConnectionDecision
  access: readonly ConnectionAccess[]
  catalogVersion: string
  sessionId: string | null
  createdAt: Date
}

export type NewToolConnectionRecord = Omit<ToolConnectionRecord, "id" | "sequence" | "createdAt">

export type ToolConnectionState = {
  tool: OfferedTool
  latest: ToolConnectionRecord | null
  resolved: boolean
}

export type ToolConnectionsStage = "decided" | "in_progress" | "not_decided"

export type ToolConnectionsStatus = {
  state: ToolConnectionsStage
  catalogVersion: string
  tools: readonly ToolConnectionState[]
}

export type ConnectionCheck = ComposioConnectionStatus

export type ConnectionsChange =
  | {
      type: "connections.authorized" | "connections.connected" | "connections.disconnected"
      userId: string
      recordId: string
      toolkit: ComposioToolkit
      access: readonly ConnectionAccess[]
    }
  | {
      type: "connections.set_aside"
      userId: string
      recordId: string
      toolkit: ComposioToolkit
      decision: SetAsideDecision
    }

export type ConnectionsChangeSink = (change: ConnectionsChange) => void | Promise<void>
