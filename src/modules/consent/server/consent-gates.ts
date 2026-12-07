import "server-only"
import type {
  ConsentDenial,
  ConsentEvidence,
  ConsentGateDecision,
  ConsentOperation,
} from "@/modules/consent/@types"
import { toConsentSubject } from "@/modules/consent/server/auth-contract"
import { getConsentService } from "@/modules/consent/server/consent"
import { requireSession } from "@/modules/identity/server/queries"

export class ConsentRequiredError extends Error {
  readonly operation: ConsentOperation
  readonly denials: readonly ConsentDenial[]

  constructor(operation: ConsentOperation, denials: readonly ConsentDenial[]) {
    super(`Consent required for ${operation}`)
    this.name = "ConsentRequiredError"
    this.operation = operation
    this.denials = denials
  }
}

export function evaluateConsentForUser(
  userId: string,
  operation: ConsentOperation,
): Promise<ConsentGateDecision> {
  return getConsentService().evaluate(userId, operation)
}

export async function getConsentGateDecision(
  operation: ConsentOperation,
): Promise<ConsentGateDecision> {
  const { userId } = toConsentSubject(await requireSession())
  return evaluateConsentForUser(userId, operation)
}

export function assertConsentSatisfied(
  decision: ConsentGateDecision,
): readonly ConsentEvidence[] {
  if (decision.outcome === "denied") {
    throw new ConsentRequiredError(decision.operation, decision.denials)
  }
  return decision.evidence
}

export async function requireConsent(
  operation: ConsentOperation,
): Promise<readonly ConsentEvidence[]> {
  return assertConsentSatisfied(await getConsentGateDecision(operation))
}

export async function requireConsentForUser(
  userId: string,
  operation: ConsentOperation,
): Promise<readonly ConsentEvidence[]> {
  return assertConsentSatisfied(await evaluateConsentForUser(userId, operation))
}
