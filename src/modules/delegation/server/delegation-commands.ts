import "server-only"
import type {
  DelegationResult,
  DelegationStatus,
  DelegationSubject,
  PolicyContext,
  PolicyLanguage,
  PolicyResult,
  PolicyStatus,
} from "@/modules/delegation/@types"
import { getDelegationService } from "@/modules/delegation/server/delegation"
import { getPolicyService } from "@/modules/delegation/server/policy"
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

export function generatePolicyForSubject(
  subject: DelegationSubject,
  context: PolicyContext | null,
  eligibleConnections: EligibleConnections,
  language: PolicyLanguage,
): Promise<PolicyResult<PolicyStatus>> {
  return getPolicyService().generate(subject, context, eligibleConnections, language)
}

export function approvePolicyForSubject(
  subject: DelegationSubject,
  input: unknown,
  context: PolicyContext | null,
  eligibleConnections: EligibleConnections,
): Promise<PolicyResult<PolicyStatus>> {
  return getPolicyService().approve(subject, input, context, eligibleConnections)
}
