import type {
  FIELD_METHODS,
  FRESHNESS_STATES,
  LINK_RULES,
  OPPORTUNITY_EMPLOYMENT_TYPES,
  OPPORTUNITY_PAY_PERIODS,
  OPPORTUNITY_SENIORITY_LEVELS,
  OPPORTUNITY_SPONSORSHIP,
  OPPORTUNITY_STATUSES,
  OPPORTUNITY_WORKPLACE_MODES,
  PLACE_RESOLUTIONS,
  PROVENANCE_CHANNELS,
  SOURCE_RECORD_STATUSES,
  VERIFICATION_STATES,
} from "@/modules/opportunity-index/constants/opportunity"

type Member<T extends readonly unknown[]> = T[number]

export type OpportunityEmploymentType = Member<typeof OPPORTUNITY_EMPLOYMENT_TYPES>

export type OpportunitySeniority = Member<typeof OPPORTUNITY_SENIORITY_LEVELS>

export type OpportunityWorkplaceMode = Member<typeof OPPORTUNITY_WORKPLACE_MODES>

export type OpportunitySponsorship = Member<typeof OPPORTUNITY_SPONSORSHIP>

export type OpportunityPayPeriod = Member<typeof OPPORTUNITY_PAY_PERIODS>

export type OpportunityStatus = Member<typeof OPPORTUNITY_STATUSES>

export type SourceRecordStatus = Member<typeof SOURCE_RECORD_STATUSES>

export type FreshnessState = Member<typeof FRESHNESS_STATES>

export type VerificationState = Member<typeof VERIFICATION_STATES>

export type FieldMethod = Member<typeof FIELD_METHODS>

export type PlaceResolution = Member<typeof PLACE_RESOLUTIONS>

export type LinkRule = Member<typeof LINK_RULES>

export type ExtractedLocation = {
  label: string
  city: string | null
  region: string | null
  countryText: string | null
  countryCode: string | null
}

export type ExtractedCompensation = {
  minimum: number | null
  maximum: number | null
  currency: string | null
  period: string | null
  summary: string | null
}

export type ExtractedListing = {
  listingKey: string
  sourceUrl: string
  applicationUrl: string | null
  title: string
  organization: string
  organizationWebsite: string | null
  descriptionHtml: string | null
  descriptionText: string | null
  locations: readonly ExtractedLocation[]
  workplaceText: string | null
  remoteFlag: boolean | null
  employmentText: string | null
  department: string | null
  compensation: ExtractedCompensation | null
  publishedAt: string | null
  updatedAt: string | null
  raw: Readonly<Record<string, unknown>>
}

export type OpportunityPlace = {
  label: string
  placeId: string | null
  countryCode: string | null
  regionCode: string | null
  latitude: number | null
  longitude: number | null
  resolution: PlaceResolution
}

export type OpportunitySalary = {
  minimum: number | null
  maximum: number | null
  currency: string | null
  period: OpportunityPayPeriod | null
}

export type FieldEvidence = Partial<Record<CanonicalField, FieldMethod>>

export type CanonicalField =
  | "title"
  | "organization"
  | "description"
  | "employmentType"
  | "seniority"
  | "minimumYearsExperience"
  | "workplaceMode"
  | "places"
  | "salary"
  | "requiredSkills"
  | "preferredSkills"
  | "languages"
  | "education"
  | "sponsorship"
  | "publishedAt"
  | "expiresAt"

export type NormalizedListing = {
  listingKey: string
  sourceUrl: string
  canonicalUrl: string
  applicationUrl: string
  title: string
  normalizedTitle: string
  titleKey: string
  organization: string
  organizationKey: string
  organizationWebsite: string | null
  department: string | null
  descriptionText: string | null
  responsibilities: readonly string[]
  requirements: readonly string[]
  requiredSkills: readonly string[]
  preferredSkills: readonly string[]
  employmentType: OpportunityEmploymentType | null
  seniority: OpportunitySeniority | null
  minimumYearsExperience: number | null
  workplaceMode: OpportunityWorkplaceMode
  places: readonly OpportunityPlace[]
  countryCodes: readonly string[]
  remoteEligibleCountries: readonly string[]
  salary: OpportunitySalary | null
  languages: readonly string[]
  education: string | null
  sponsorship: OpportunitySponsorship
  publishedAt: Date | null
  sourceUpdatedAt: Date | null
  expiresAt: Date | null
  fieldEvidence: FieldEvidence
  confidence: number
  contentHash: string
  descriptionFingerprint: string | null
  identityKey: string
  normalizationVersion: string
}

export type ListingRejection = {
  listingKey: string | null
  reason: "missing_title" | "missing_organization" | "invalid_url" | "invalid_listing_key"
}

export type NormalizationResult =
  | { ok: true; listing: NormalizedListing }
  | { ok: false; rejection: ListingRejection }

export type PlaceResolver = {
  version: string
  resolve(location: ExtractedLocation): Promise<OpportunityPlace>
  countryCode(text: string): Promise<string | null>
}

export type CanonicalCandidate = {
  opportunityId: string
  sequence: number
  canonicalUrl: string
  applicationUrl: string
  organizationKey: string
  titleKey: string
  countryCodes: readonly string[]
  identityKey: string
  descriptionFingerprint: string | null
  sourceIds: readonly string[]
}

export type CanonicalDecision =
  | { kind: "link"; opportunityId: string; rule: LinkRule }
  | { kind: "create"; rule: "new_opportunity" }

export type OpportunityRecord = NormalizedListing & {
  id: string
  sequence: number
  version: number
  status: OpportunityStatus
  verification: VerificationState
  firstSeenAt: Date
  lastObservedAt: Date
  closedAt: Date | null
  updatedAt: Date
}

export type ProvenanceChannel = Member<typeof PROVENANCE_CHANNELS>

export type Provenance = {
  channel: ProvenanceChannel
  provider: string
  boardToken: string | null
  private: boolean
}

export type SourceSummary = {
  sourceId: string
  provenance: Provenance
  listingKey: string
  sourceUrl: string
  applicationUrl: string
  status: SourceRecordStatus
  linkRule: LinkRule
  firstSeenAt: Date
  lastObservedAt: Date
}

export type PublishedOpportunity = {
  opportunityId: string
  sequence: number
  version: number
  status: OpportunityStatus
  freshness: FreshnessState
  verification: VerificationState
  facts: Omit<NormalizedListing, "listingKey" | "sourceUrl" | "contentHash" | "identityKey" | "normalizationVersion">
  sources: readonly SourceSummary[]
  firstSeenAt: Date
  lastObservedAt: Date
  closedAt: Date | null
}

export type IngestCounters = {
  received: number
  created: number
  linked: number
  changed: number
  unchanged: number
  closed: number
  reopened: number
  rejected: number
}

export type IngestResult = {
  counters: IngestCounters
  rejections: readonly ListingRejection[]
  closureSkipped: boolean
}

export type IngestBatch = {
  sourceId: string
  syncRunId: string
  observedAt: Date
  listings: readonly ExtractedListing[]
  complete: boolean
}

export type PublishedSearch = {
  query: string | null
  countryCodes: readonly string[]
  workplaceModes: readonly OpportunityWorkplaceMode[]
  employmentTypes: readonly OpportunityEmploymentType[]
  includeRemote: boolean
  publishedAfter: Date | null
  freshness: readonly FreshnessState[]
  afterSequence: number
  limit: number
}

export type PublishedPage = {
  items: readonly PublishedOpportunity[]
  nextSequence: number | null
}

export type IndexStatistics = {
  openOpportunities: number
  closedOpportunities: number
  sourceRecords: number
  linkedDuplicates: number
  byFreshness: Readonly<Record<FreshnessState, number>>
}
