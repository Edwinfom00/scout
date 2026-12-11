import "server-only";
import type { ComposioToolkit } from "@/lib/composio/toolkits";
import type {
  ConnectionCheck,
  ConnectionsResult,
  ConnectionsSubject,
  ToolConnectionRecord,
  ToolConnectionsStatus,
} from "@/modules/connections/@types";
import { getConnectionsService } from "@/modules/connections/server/connections";

export function authorizeToolConnectionForSubject(
  subject: ConnectionsSubject,
  input: unknown,
): Promise<ConnectionsResult<ToolConnectionRecord>> {
  return getConnectionsService().authorize(subject, input);
}

export function setAsideToolConnectionForSubject(
  subject: ConnectionsSubject,
  input: unknown,
): Promise<ConnectionsResult<ToolConnectionRecord>> {
  return getConnectionsService().setAside(subject, input);
}

export function deferRemainingToolConnectionsForSubject(
  subject: ConnectionsSubject,
): Promise<ConnectionsResult<ToolConnectionsStatus>> {
  return getConnectionsService().deferRemaining(subject);
}

export function verifyToolConnectionForSubject(
  subject: ConnectionsSubject,
  input: unknown,
): Promise<ConnectionsResult<ConnectionCheck>> {
  return getConnectionsService().verify(subject, input);
}

export function recordToolDisconnectionForSubject(
  subject: ConnectionsSubject,
  toolkit: ComposioToolkit,
): Promise<ConnectionsResult<ToolConnectionRecord | null>> {
  return getConnectionsService().recordDisconnection(subject, toolkit);
}
