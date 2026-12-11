import "server-only"
import type { DelegationResult, DelegationStatus } from "@/modules/delegation/@types"
import { getDelegationService } from "@/modules/delegation/server/delegation"
import type { EligibleConnections } from "@/modules/delegation/server/delegation-service"

export function getDelegationStatus(
  userId: string,
  eligibleConnections: EligibleConnections,
): Promise<DelegationResult<DelegationStatus>> {
  return getDelegationService().getStatus(userId, eligibleConnections)
}
