import "server-only"
import type {
  ExcludedLocation,
  GeographicTargetContent,
  IncludedLocation,
  LocationFit,
  LocationFitConcern,
  LocationFitCondition,
  LocationFitExclusion,
  LocationFitReason,
  LocationPriority,
  OpportunityLocation,
  OpportunityPlace,
  PhysicalArrangement,
} from "@/modules/geography/@types"
import { LOCATION_PRIORITIES, LOCATION_FIT_RULE_VERSION } from "@/modules/geography/constants/target"
import { distanceKm } from "@/modules/geography/server/geodesy"

type Area = Pick<IncludedLocation | ExcludedLocation, "place" | "radiusKm">

type Containment = { inside: boolean; distanceKm: number | null }

type FitState = {
  reasons: Set<LocationFitReason>
  reviewConditions: Set<LocationFitCondition>
  concerns: Set<LocationFitConcern>
  exclusions: Set<LocationFitExclusion>
  matchedLocationIds: Set<string>
  priority: LocationPriority | null
  distanceKm: number | null
  workCountries: string[]
}

const AUTHORIZATION_RANK = {
  authorized: 0,
  sponsorshipOffered: 1,
  authorizationUnknown: 2,
  sponsorshipUnknown: 3,
  sponsorshipNotOffered: 4,
} as const

function hasCoordinates(place: { latitude: number | null; longitude: number | null }) {
  return place.latitude !== null && place.longitude !== null
}

function isKnownPlace(place: OpportunityPlace) {
  return place.countryCode !== null || place.placeId !== null || hasCoordinates(place)
}

function samePlace(area: Area, place: OpportunityPlace): Containment {
  const inside = place.placeId !== null && place.placeId === area.place.placeId
  return { inside, distanceKm: inside ? 0 : null }
}

export function containsPlace(area: Area, place: OpportunityPlace): Containment {
  const target = area.place
  if (target.kind === "country") {
    return { inside: place.countryCode !== null && place.countryCode === target.countryCode, distanceKm: null }
  }
  if (target.kind === "region") {
    return {
      inside:
        place.countryCode !== null &&
        place.regionCode !== null &&
        place.countryCode === target.countryCode &&
        place.regionCode === target.regionCode,
      distanceKm: null,
    }
  }
  if (area.radiusKm === null || !hasCoordinates(target) || !hasCoordinates(place)) return samePlace(area, place)
  const distance = distanceKm(
    { latitude: target.latitude as number, longitude: target.longitude as number },
    { latitude: place.latitude as number, longitude: place.longitude as number },
  )
  return { inside: distance <= area.radiusKm, distanceKm: distance }
}

function betterPriority(current: LocationPriority | null, candidate: LocationPriority) {
  if (current === null) return candidate
  return LOCATION_PRIORITIES.indexOf(candidate) < LOCATION_PRIORITIES.indexOf(current) ? candidate : current
}

function evaluateRemote(target: GeographicTargetContent, opportunity: OpportunityLocation, state: FitState) {
  if (!target.workArrangements.includes("remote")) {
    state.exclusions.add("arrangement_not_accepted")
    return
  }
  if (opportunity.remoteEligibleCountries.length === 0) {
    state.reviewConditions.add("remote_eligibility_unknown")
    return
  }
  const offered = new Set(opportunity.remoteEligibleCountries)
  const shared = (target.remote?.eligibleCountries ?? []).filter((country) => offered.has(country))
  if (shared.length === 0) {
    state.exclusions.add("remote_country_ineligible")
    return
  }
  state.reasons.add("remote_country_eligible")
  state.workCountries = shared
}

function physicalModes(target: GeographicTargetContent, opportunity: OpportunityLocation, state: FitState) {
  const accepted = target.workArrangements.filter((arrangement): arrangement is PhysicalArrangement => arrangement !== "remote")
  if (opportunity.workplaceMode === "onsite" || opportunity.workplaceMode === "hybrid") {
    if (accepted.includes(opportunity.workplaceMode)) return [opportunity.workplaceMode]
    state.exclusions.add("arrangement_not_accepted")
    return null
  }
  if (accepted.length === 0) {
    state.reviewConditions.add("workplace_mode_unknown")
    return null
  }
  if (accepted.length === 2) state.concerns.add("workplace_mode_unknown")
  else state.reviewConditions.add("workplace_mode_unknown")
  return accepted
}

function evaluateRelocation(target: GeographicTargetContent, candidates: readonly OpportunityPlace[], state: FitState) {
  const { stance, countries } = target.relocation
  const candidateCountries = [
    ...new Set(candidates.flatMap((place) => (place.countryCode === null ? [] : [place.countryCode]))),
  ]
  const eligible = countries.length === 0 ? candidateCountries : candidateCountries.filter((country) => countries.includes(country))
  if ((stance === "willing" || stance === "discuss") && eligible.length > 0) {
    if (stance === "willing") state.reasons.add("relocation_willing")
    else state.reviewConditions.add("relocation_to_discuss")
    state.workCountries = eligible
    return
  }
  state.exclusions.add("outside_target_area")
}

function evaluatePhysical(target: GeographicTargetContent, opportunity: OpportunityLocation, state: FitState) {
  const modes = physicalModes(target, opportunity, state)
  if (modes === null) return

  if (opportunity.physicalPlaces.length === 0) {
    state.reviewConditions.add("location_unknown")
    return
  }

  const known = opportunity.physicalPlaces.filter(isKnownPlace)
  const unknownCount = opportunity.physicalPlaces.length - known.length
  const candidates = known.filter((place) => !target.excludes.some((location) => containsPlace(location, place).inside))

  if (candidates.length === 0 && unknownCount === 0) {
    state.exclusions.add("excluded_location")
    return
  }

  const matchedCountries = new Set<string>()
  for (const place of candidates) {
    for (const location of target.includes) {
      if (!location.arrangements.some((arrangement) => modes.includes(arrangement))) continue
      const containment = containsPlace(location, place)
      if (!containment.inside) continue
      state.matchedLocationIds.add(location.id)
      state.priority = betterPriority(state.priority, location.priority)
      if (containment.distanceKm !== null) {
        state.distanceKm = state.distanceKm === null ? containment.distanceKm : Math.min(state.distanceKm, containment.distanceKm)
      }
      const country = place.countryCode ?? location.place.countryCode
      if (country !== null) matchedCountries.add(country)
    }
  }

  if (state.matchedLocationIds.size > 0) {
    state.reasons.add("matched_location")
    state.workCountries = [...matchedCountries]
    return
  }

  if (unknownCount > 0) {
    state.reviewConditions.add("location_unknown")
    return
  }

  evaluateRelocation(target, candidates, state)
}

function authorizationRank(target: GeographicTargetContent, opportunity: OpportunityLocation, country: string) {
  const status = target.workAuthorizations.find((authorization) => authorization.countryCode === country)?.status ?? "unknown"
  if (status === "authorized") return AUTHORIZATION_RANK.authorized
  if (status === "unknown") return AUTHORIZATION_RANK.authorizationUnknown
  if (opportunity.sponsorship === "offered") return AUTHORIZATION_RANK.sponsorshipOffered
  if (opportunity.sponsorship === "not_offered") return AUTHORIZATION_RANK.sponsorshipNotOffered
  return AUTHORIZATION_RANK.sponsorshipUnknown
}

function evaluateAuthorization(target: GeographicTargetContent, opportunity: OpportunityLocation, state: FitState) {
  if (state.workCountries.length === 0 || state.exclusions.size > 0) return
  const best = Math.min(...state.workCountries.map((country) => authorizationRank(target, opportunity, country)))
  if (best === AUTHORIZATION_RANK.authorized) state.reasons.add("work_authorized")
  else if (best === AUTHORIZATION_RANK.sponsorshipOffered) state.reasons.add("sponsorship_offered")
  else if (best === AUTHORIZATION_RANK.authorizationUnknown) state.concerns.add("work_authorization_unknown")
  else if (best === AUTHORIZATION_RANK.sponsorshipNotOffered) state.exclusions.add("sponsorship_not_offered")
  else if (target.unknownSponsorship === "exclude") state.exclusions.add("sponsorship_unknown")
  else state.reviewConditions.add("sponsorship_unknown")
}

export function evaluateLocationFit(target: GeographicTargetContent, opportunity: OpportunityLocation): LocationFit {
  const state: FitState = {
    reasons: new Set(),
    reviewConditions: new Set(),
    concerns: new Set(),
    exclusions: new Set(),
    matchedLocationIds: new Set(),
    priority: null,
    distanceKm: null,
    workCountries: [],
  }

  if (opportunity.workplaceMode === "remote") evaluateRemote(target, opportunity, state)
  else evaluatePhysical(target, opportunity, state)
  evaluateAuthorization(target, opportunity, state)

  const outcome = state.exclusions.size > 0 ? "excluded" : state.reviewConditions.size > 0 ? "review" : "eligible"

  return {
    ruleVersion: LOCATION_FIT_RULE_VERSION,
    outcome,
    reasons: [...state.reasons],
    reviewConditions: [...state.reviewConditions],
    concerns: [...state.concerns],
    exclusions: [...state.exclusions],
    matchedLocationIds: [...state.matchedLocationIds],
    priority: state.priority,
    distanceKm: state.distanceKm === null ? null : Math.round(state.distanceKm * 10) / 10,
  }
}
