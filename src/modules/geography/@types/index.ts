import type {
  LOCATION_FIT_CONCERNS,
  LOCATION_FIT_CONDITIONS,
  LOCATION_FIT_EXCLUSIONS,
  LOCATION_FIT_OUTCOMES,
  LOCATION_FIT_REASONS,
  OPPORTUNITY_SPONSORSHIP_STATES,
  OPPORTUNITY_WORKPLACE_MODES,
} from "@/modules/geography/constants/fit"
import type {
  GEOGRAPHY_ERRORS,
  GEOGRAPHY_ISSUES,
  LOCATION_PRIORITIES,
  PHYSICAL_ARRANGEMENTS,
  PLACE_KINDS,
  PLACE_LOCALES,
  RELOCATION_STANCES,
  SEARCHABLE_PLACE_KINDS,
  UNKNOWN_SPONSORSHIP_HANDLING,
  WORK_ARRANGEMENTS,
  WORK_AUTHORIZATION_EVIDENCE,
  WORK_AUTHORIZATION_STATUSES,
} from "@/modules/geography/constants/target"

type Member<T extends readonly unknown[]> = T[number]

export type PlaceSuggestion = {
  id: string
  city: string
  countryCode: string
}

export type PlaceRecord = {
  id: string
  city: string
  countryCode: string
  regionCode: string | null
  population: number
  latitude: number
  longitude: number
  names: readonly string[]
}

export type PlaceSearchResult = { ok: true; value: readonly PlaceSuggestion[] } | { ok: false; error: "invalid_input" | "unauthenticated" }

export type PlaceKind = Member<typeof PLACE_KINDS>

export type SearchablePlaceKind = Member<typeof SEARCHABLE_PLACE_KINDS>

export type PlaceLocale = Member<typeof PLACE_LOCALES>

export type WorkArrangement = Member<typeof WORK_ARRANGEMENTS>

export type PhysicalArrangement = Member<typeof PHYSICAL_ARRANGEMENTS>

export type LocationPriority = Member<typeof LOCATION_PRIORITIES>

export type RelocationStance = Member<typeof RELOCATION_STANCES>

export type WorkAuthorizationStatus = Member<typeof WORK_AUTHORIZATION_STATUSES>

export type WorkAuthorizationEvidence = Member<typeof WORK_AUTHORIZATION_EVIDENCE>

export type UnknownSponsorshipHandling = Member<typeof UNKNOWN_SPONSORSHIP_HANDLING>

export type GeographyIssue = Member<typeof GEOGRAPHY_ISSUES>

export type GeographyIssues = Record<string, GeographyIssue>

export type GeographyError = Member<typeof GEOGRAPHY_ERRORS>

export type GeographyFailure =
  | { ok: false; error: "invalid_input"; issues: GeographyIssues }
  | { ok: false; error: Exclude<GeographyError, "invalid_input"> }

export type GeographyResult<T> = { ok: true; value: T } | GeographyFailure

export type ResolvedPlace = {
  placeId: string
  kind: PlaceKind
  name: string
  countryCode: string | null
  regionCode: string | null
  latitude: number | null
  longitude: number | null
}

export type PlaceCandidate = ResolvedPlace & {
  kind: SearchablePlaceKind
  displayName: string
  countryName: string | null
  regionName: string | null
  population: number | null
}

export type PlaceDirectorySearch = {
  query: string
  kinds: readonly SearchablePlaceKind[]
  countryCode: string | null
  locale: PlaceLocale
}

export type PlaceDirectory = {
  version: string
  search(request: PlaceDirectorySearch): Promise<readonly PlaceCandidate[]>
  resolve(placeId: string): Promise<ResolvedPlace | null>
  locate(latitude: number, longitude: number): Promise<ResolvedPlace>
  isCountry(countryCode: string): boolean
}

export type PlaceDirectorySearchResult =
  | { ok: true; value: readonly PlaceCandidate[] }
  | { ok: false; error: "invalid_input" | "unauthenticated" | "place_data_unavailable" }

export type IncludedLocation = {
  id: string
  place: ResolvedPlace
  radiusKm: number | null
  priority: LocationPriority
  arrangements: readonly PhysicalArrangement[]
}

export type ExcludedLocation = {
  id: string
  place: ResolvedPlace
  radiusKm: number | null
}

export type RemoteEligibility = {
  eligibleCountries: readonly string[]
}

export type RelocationPreference = {
  stance: RelocationStance
  countries: readonly string[]
}

export type WorkAuthorizationFact = {
  countryCode: string
  status: WorkAuthorizationStatus
  evidence: WorkAuthorizationEvidence
}

export type GeographicTargetContent = {
  schemaVersion: number
  workArrangements: readonly WorkArrangement[]
  includes: readonly IncludedLocation[]
  excludes: readonly ExcludedLocation[]
  remote: RemoteEligibility | null
  relocation: RelocationPreference
  workAuthorizations: readonly WorkAuthorizationFact[]
  unknownSponsorship: UnknownSponsorshipHandling
}

export type GeographySubject = {
  userId: string
  sessionId: string | null
}

export type NewGeographicTargetVersion = {
  userId: string
  version: number
  schemaVersion: number
  target: GeographicTargetContent
  placeDataVersion: string
  contentHash: string
  sessionId: string | null
}

export type GeographicTargetVersionRecord = NewGeographicTargetVersion & {
  id: string
  sequence: number
  createdAt: Date
}

export type GeographyStatus =
  | { state: "not_confirmed"; current: null }
  | { state: "confirmed"; current: GeographicTargetVersionRecord }

export type GeographyGate =
  | { state: "not_confirmed"; targetVersionId: null; version: null; contentHash: null }
  | { state: "confirmed"; targetVersionId: string; version: number; contentHash: string }

export type GeographyChange = {
  type: "geography.target_confirmed"
  userId: string
  targetVersionId: string
  version: number
  includeCount: number
  excludeCount: number
  arrangements: readonly WorkArrangement[]
  remoteCountryCount: number
  workAuthorizationCount: number
}

export type GeographyChangeSink = (change: GeographyChange) => void | Promise<void>

export type GeoJsonPosition = [number, number]

export type GeoJsonGeometry =
  | { type: "Point"; coordinates: GeoJsonPosition }
  | { type: "Polygon"; coordinates: GeoJsonPosition[][] }

export type GeographicFeatureProperties = {
  role: "include" | "exclude"
  locationId: string
  shape: "center" | "radius"
  kind: PlaceKind
  placeId: string
  name: string
  countryCode: string | null
  regionCode: string | null
  radiusKm: number | null
  priority: LocationPriority | null
  arrangements: readonly PhysicalArrangement[]
}

export type GeographicFeature = {
  type: "Feature"
  id: string
  geometry: GeoJsonGeometry
  properties: GeographicFeatureProperties
}

export type GeographicFeatureCollection = {
  type: "FeatureCollection"
  features: GeographicFeature[]
}

export type BoundingBox = {
  minLatitude: number
  maxLatitude: number
  minLongitude: number
  maxLongitude: number
}

export type GeographicArea = {
  locationId: string
  latitude: number
  longitude: number
  radiusKm: number
  boxes: readonly BoundingBox[]
}

export type GeographicPrefilter = {
  ruleVersion: string
  arrangements: readonly WorkArrangement[]
  physical: {
    countryCodes: readonly string[]
    regions: readonly { countryCode: string; regionCode: string }[]
    cityPlaceIds: readonly string[]
    areas: readonly GeographicArea[]
    relocationCountryCodes: readonly string[] | "any" | null
  } | null
  remoteEligibleCountries: readonly string[] | null
  excludedCountryCodes: readonly string[]
}

export type OpportunityWorkplaceMode = Member<typeof OPPORTUNITY_WORKPLACE_MODES>

export type OpportunitySponsorship = Member<typeof OPPORTUNITY_SPONSORSHIP_STATES>

export type OpportunityPlace = {
  placeId: string | null
  countryCode: string | null
  regionCode: string | null
  latitude: number | null
  longitude: number | null
}

export type OpportunityLocation = {
  workplaceMode: OpportunityWorkplaceMode
  physicalPlaces: readonly OpportunityPlace[]
  remoteEligibleCountries: readonly string[]
  sponsorship: OpportunitySponsorship
}

export type LocationFitOutcome = Member<typeof LOCATION_FIT_OUTCOMES>

export type LocationFitReason = Member<typeof LOCATION_FIT_REASONS>

export type LocationFitCondition = Member<typeof LOCATION_FIT_CONDITIONS>

export type LocationFitConcern = Member<typeof LOCATION_FIT_CONCERNS>

export type LocationFitExclusion = Member<typeof LOCATION_FIT_EXCLUSIONS>

export type LocationFit = {
  ruleVersion: string
  outcome: LocationFitOutcome
  reasons: readonly LocationFitReason[]
  reviewConditions: readonly LocationFitCondition[]
  concerns: readonly LocationFitConcern[]
  exclusions: readonly LocationFitExclusion[]
  matchedLocationIds: readonly string[]
  priority: LocationPriority | null
  distanceKm: number | null
}
