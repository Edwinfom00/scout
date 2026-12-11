import "server-only";
import type { ComposioToolkit } from "@/lib/composio/toolkits";
import type {
  ConnectionsResult,
  ToolConnectionsStatus,
} from "@/modules/connections/@types";
import { getConnectionsService } from "@/modules/connections/server/connections";

export function getToolConnectionsStatus(
  userId: string,
): Promise<ConnectionsResult<ToolConnectionsStatus>> {
  return getConnectionsService().getStatus(userId);
}

export function isConnectionBrokerConfigured(): boolean {
  return getConnectionsService().isConfigured();
}

export function canStartToolConnection(
  userId: string,
  toolkit: ComposioToolkit,
): Promise<boolean> {
  return getConnectionsService().canStartConnection(userId, toolkit);
}
