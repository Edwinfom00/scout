import type { FreshnessState, OpportunityStatus, VerificationState } from "@/modules/opportunity-index/@types"
import { FRESHNESS_POLICY } from "@/modules/opportunity-index/constants/opportunity"

const HOUR_MS = 60 * 60 * 1000

export function deriveFreshness(input: {
  status: OpportunityStatus
  lastObservedAt: Date
  expiresAt: Date | null
  now: Date
}): FreshnessState {
  if (input.status === "closed") return "expired"
  if (input.expiresAt !== null && input.expiresAt.getTime() <= input.now.getTime()) return "expired"
  const ageHours = (input.now.getTime() - input.lastObservedAt.getTime()) / HOUR_MS
  if (ageHours <= FRESHNESS_POLICY.currentHours) return "current"
  if (ageHours <= FRESHNESS_POLICY.agingHours) return "aging"
  return "stale"
}

export function freshnessCutoffs(now: Date) {
  return {
    currentAfter: new Date(now.getTime() - FRESHNESS_POLICY.currentHours * HOUR_MS),
    agingAfter: new Date(now.getTime() - FRESHNESS_POLICY.agingHours * HOUR_MS),
  }
}

export function deriveVerification(confidence: number, openSources: number): VerificationState {
  if (openSources === 0) return "unverified"
  return confidence >= 0.5 ? "verified" : "partial"
}
