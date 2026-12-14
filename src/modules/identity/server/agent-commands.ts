import "server-only";
import type {
  AgentResult,
  AgentStatus,
  AgentSubject,
  ReadinessEvidence,
} from "@/modules/identity/@types";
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
