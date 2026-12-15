import "server-only"
import { toBoundTools } from "@/lib/ai/tools/bound-tools"
import type { MatchSubject } from "@/modules/matching/@types"
import { createAgentOperations } from "@/modules/matching/server/agent-operations"
import { getOpportunityService, getSearchService } from "@/modules/matching/server/matching"

export function getDiscoveryAgentTools(subject: MatchSubject) {
  return toBoundTools(createAgentOperations(getSearchService(), getOpportunityService()), subject)
}
