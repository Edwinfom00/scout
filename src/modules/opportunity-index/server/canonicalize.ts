import type { CanonicalCandidate, CanonicalDecision, NormalizedListing } from "@/modules/opportunity-index/@types"

export type CanonicalizationInput = {
  sourceId: string
  listing: NormalizedListing
  existingOpportunityId: string | null
  candidates: readonly CanonicalCandidate[]
}

function oldest(candidates: readonly CanonicalCandidate[]) {
  return [...candidates].sort((a, b) => a.sequence - b.sequence)[0]
}

function fromOtherSource(candidate: CanonicalCandidate, sourceId: string) {
  return !candidate.sourceIds.includes(sourceId)
}

function compatibleCountries(candidate: CanonicalCandidate, listing: NormalizedListing) {
  if (candidate.countryCodes.length === 0 || listing.countryCodes.length === 0) return true
  return candidate.countryCodes.some((code) => listing.countryCodes.includes(code))
}

export function decideCanonical({ sourceId, listing, existingOpportunityId, candidates }: CanonicalizationInput): CanonicalDecision {
  if (existingOpportunityId !== null) return { kind: "link", opportunityId: existingOpportunityId, rule: "source_listing" }

  const sameOrganization = candidates.filter((candidate) => candidate.organizationKey === listing.organizationKey)

  const byUrl = candidates.filter(
    (candidate) =>
      candidate.canonicalUrl === listing.canonicalUrl ||
      candidate.applicationUrl === listing.applicationUrl ||
      candidate.canonicalUrl === listing.applicationUrl,
  )
  if (byUrl.length > 0) return { kind: "link", opportunityId: oldest(byUrl).opportunityId, rule: "canonical_url" }

  const byIdentity = sameOrganization.filter(
    (candidate) => candidate.identityKey === listing.identityKey && fromOtherSource(candidate, sourceId),
  )
  if (byIdentity.length === 1) return { kind: "link", opportunityId: byIdentity[0].opportunityId, rule: "cross_source_identity" }

  const byContent = sameOrganization.filter(
    (candidate) =>
      listing.descriptionFingerprint !== null &&
      candidate.descriptionFingerprint === listing.descriptionFingerprint &&
      candidate.titleKey === listing.titleKey &&
      compatibleCountries(candidate, listing) &&
      fromOtherSource(candidate, sourceId),
  )
  if (byContent.length === 1) return { kind: "link", opportunityId: byContent[0].opportunityId, rule: "content_fingerprint" }

  return { kind: "create", rule: "new_opportunity" }
}
