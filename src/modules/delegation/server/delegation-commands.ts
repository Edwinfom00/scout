import "server-only"
import type { DelegationResult, DelegationStatus, DelegationSubject } from "@/modules/delegation/@types"
import { getDelegationService } from "@/modules/delegation/server/delegation"
import type { EligibleConnections } from "@/modules/delegation/server/delegation-service"

export function selectDelegationModeForSubject(
  subject: DelegationSubject,
  input: unknown,
  eligibleConnections: EligibleConnections,
): Promise<DelegationResult<DelegationStatus>> {
  return getDelegationService().selectMode(subject, input, eligibleConnections)
}

export function decideActionClassForSubject(
  subject: DelegationSubject,
  input: unknown,
  eligibleConnections: EligibleConnections,
): Promise<DelegationResult<DelegationStatus>> {
  return getDelegationService().decideActionClass(subject, input, eligibleConnections)
}
