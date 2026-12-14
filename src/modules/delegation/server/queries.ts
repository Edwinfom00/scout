import "server-only"
import type { DelegationResult, DelegationStatus, PolicyContext, PolicyResult, PolicyStatus } from "@/modules/delegation/@types"
import { getDelegationService } from "@/modules/delegation/server/delegation"
import type { EligibleConnections } from "@/modules/delegation/server/delegation-service"
import { getPolicyService } from "@/modules/delegation/server/policy"
import type { PolicyFile } from "@/modules/delegation/server/policy-service"

export function getDelegationStatus(
  userId: string,
  eligibleConnections: EligibleConnections,
): Promise<DelegationResult<DelegationStatus>> {
  return getDelegationService().getStatus(userId, eligibleConnections)
}

export function getPolicyStatus(
  userId: string,
  context: PolicyContext | null,
  eligibleConnections: EligibleConnections,
): Promise<PolicyResult<PolicyStatus>> {
  return getPolicyService().getStatus(userId, context, eligibleConnections)
}

export function getPolicyFile(userId: string, versionId: string): Promise<PolicyResult<PolicyFile>> {
  return getPolicyService().getFile(userId, versionId)
}
