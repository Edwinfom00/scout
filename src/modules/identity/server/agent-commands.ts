import "server-only";
import type {
  AgentResult,
  AgentStatus,
  AgentSubject,
  ReadinessEvidence,
} from "@/modules/identity/@types";
import { ACTIVATED_AGENT_STATES } from "@/modules/identity/constants/agent";
import { getAgentService } from "@/modules/identity/server/agent";

export function getAgentStatus(
  userId: string,
): Promise<AgentResult<AgentStatus>> {
  return getAgentService().getStatus(userId);
}

export function activateAgentForSubject(
  subject: AgentSubject,
  evidence: ReadinessEvidence,
): Promise<AgentResult<AgentStatus>> {
  return getAgentService().activate(subject, evidence);
}

export function isAgentActivated(status: AgentStatus): boolean {
  return (ACTIVATED_AGENT_STATES as readonly string[]).includes(status.state);
}

export async function hasActivatedAgent(userId: string): Promise<boolean> {
  const status = await getAgentStatus(userId);
  return status.ok && isAgentActivated(status.value);
}
