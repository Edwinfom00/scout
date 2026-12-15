import type { LocationFit, OpportunityLocation } from "@/modules/geography/@types"
import { evaluateLocationFit } from "@/modules/geography/server/target-fit"
import type {
  ComponentScore,
  FeedbackSignal,
  MatchEvaluation,
  MatchEvidence,
  MatchProfile,
  MatchSignal,
  ScoreComponent,
  SemanticAnalysis,
} from "@/modules/matching/@types"
import { COMPONENT_WEIGHTS, RELEVANCE_VERSION } from "@/modules/matching/constants/matching"
import type { PublishedOpportunity } from "@/modules/opportunity-index/@types"
import { canonicalLanguage } from "@/modules/opportunity-index/server/normalization/classification"
import { containsTerm, foldKey } from "@/modules/opportunity-index/server/normalization/text"
import { titleCoreTokens, titleSimilarity } from "@/modules/opportunity-index/server/normalization/title"
import type { CareerFit, OpportunityRole, PayPeriod } from "@/modules/targeting/@types"
import { evaluateCareerFit } from "@/modules/targeting/server/career-fit"

const COMPARABLE_PERIODS: readonly PayPeriod[] = ["year", "month", "day", "hour"]

const PRIORITY_FACTOR = { primary: 1, preferred: 0.92, acceptable: 0.85 } as const

const ROLE_PRIORITY_ORDER = ["primary", "preferred", "acceptable"] as const

const LOCATION_PRIORITY_SCORE = { primary: 1, preferred: 0.85, acceptable: 0.7 } as const

const EXCERPT_LENGTH = 200

const DAY_MS = 86_400_000

const ROLE_NOUN_EQUIVALENTS: ReadonlyMap<string, string> = new Map([
  ["developer", "engineer"],
  ["programmer", "engineer"],
])

export function toOpportunityRole(opportunity: PublishedOpportunity): OpportunityRole {
  const salary = opportunity.facts.salary
  const period = salary?.period ?? null
  return {
    title: opportunity.facts.title,
    organization: opportunity.facts.organization,
    industries: [],
    seniority: opportunity.facts.seniority,
    employmentType: opportunity.facts.employmentType,
    compensation:
      salary && salary.currency && period !== null && (COMPARABLE_PERIODS as readonly string[]).includes(period)
        ? { currency: salary.currency, period: period as PayPeriod, minimum: salary.minimum, maximum: salary.maximum }
        : null,
  }
}

export function toOpportunityLocation(opportunity: PublishedOpportunity): OpportunityLocation {
  return {
    workplaceMode: opportunity.facts.workplaceMode,
    physicalPlaces: opportunity.facts.places
      .filter((place) => place.resolution !== "unresolved" || place.placeId !== null)
      .map((place) => ({
        placeId: place.placeId,
        countryCode: place.countryCode,
        regionCode: place.regionCode,
        latitude: place.latitude,
        longitude: place.longitude,
      })),
    remoteEligibleCountries: opportunity.facts.remoteEligibleCountries,
    sponsorship: opportunity.facts.sponsorship,
  }
}

function excerptAround(text: string | null, term: string): string | null {
  if (!text) return null
  const folded = foldKey(term)
  for (const line of text.split("\n")) {
    if (containsTerm(foldKey(line), folded)) {
      const clean = line.replace(/^•\s*/, "").trim()
      return clean.length > EXCERPT_LENGTH ? `${clean.slice(0, EXCERPT_LENGTH)}…` : clean
    }
  }
  return null
}

function roleTokens(title: string): Set<string> {
  return new Set(titleCoreTokens(title).map((token) => ROLE_NOUN_EQUIVALENTS.get(token) ?? token))
}

function coveringRoles(profile: MatchProfile, postingTitle: string) {
  const posting = roleTokens(postingTitle)
  return profile.objectives.roles.filter((role) =>
    [role.title, ...role.alternativeTitles].some((title) => {
      const wanted = roleTokens(title)
      return wanted.size > 0 && [...wanted].every((token) => posting.has(token))
    }),
  )
}

function reconcileTitleMatch(profile: MatchProfile, opportunity: PublishedOpportunity, careerFit: CareerFit): CareerFit {
  if (!careerFit.reviewConditions.includes("title_unmatched")) return careerFit
  const covering = coveringRoles(profile, opportunity.facts.title)
  if (covering.length === 0) return careerFit
  const reviewConditions = careerFit.reviewConditions.filter((condition) => condition !== "title_unmatched")
  const priority = ROLE_PRIORITY_ORDER.find((level) => covering.some((role) => role.priority === level)) ?? null
  return {
    ...careerFit,
    outcome: careerFit.exclusions.length > 0 ? "excluded" : reviewConditions.length > 0 ? "review" : "eligible",
    reasons: [...careerFit.reasons, "title_match"],
    reviewConditions,
    matchedRoleIds: covering.map((role) => role.id),
    priority,
  }
}

function roleComponent(profile: MatchProfile, opportunity: PublishedOpportunity, careerFit: CareerFit): ComponentScore {
  let best = 0
  let basis = "no_role_similarity"
  for (const role of profile.objectives.roles) {
    for (const title of [role.title, ...role.alternativeTitles]) {
      const similarity = titleSimilarity(opportunity.facts.title, title) * PRIORITY_FACTOR[role.priority]
      if (similarity > best) {
        best = similarity
        basis = `title_similarity:${role.id}`
      }
    }
  }
  if (careerFit.reasons.includes("title_match")) best = Math.max(best, 0.85 * PRIORITY_FACTOR[careerFit.priority ?? "acceptable"])
  return { score: Math.round(best * 1000) / 1000, weight: COMPONENT_WEIGHTS.role, basis }
}

function skillMatches(profileSkill: string, jobSkill: string) {
  return foldKey(profileSkill) === foldKey(jobSkill)
}

function skillsComponent(profile: MatchProfile, opportunity: PublishedOpportunity) {
  const required = opportunity.facts.requiredSkills
  const preferred = opportunity.facts.preferredSkills
  const descriptionKey = foldKey(opportunity.facts.descriptionText ?? "")
  const matchedRequired = required.filter((skill) => profile.skills.some((own) => skillMatches(own, skill)))
  const matchedPreferred = preferred.filter((skill) => profile.skills.some((own) => skillMatches(own, skill)))
  const textual = profile.skills.filter(
    (skill) =>
      !matchedRequired.some((matched) => skillMatches(skill, matched)) &&
      !matchedPreferred.some((matched) => skillMatches(skill, matched)) &&
      containsTerm(descriptionKey, skill),
  )
  const missing = required.filter((skill) => !matchedRequired.includes(skill))
  let score: number | null
  let basis: string
  if (required.length > 0) {
    const coverage = matchedRequired.length / required.length
    const bonus = preferred.length > 0 ? (matchedPreferred.length / preferred.length) * 0.15 : 0
    const textualBonus = Math.min(0.1, textual.length * 0.02)
    score = Math.min(1, coverage * 0.85 + bonus + textualBonus)
    basis = "required_skill_coverage"
  } else if (profile.skills.length > 0 && descriptionKey !== "") {
    const found = [...matchedPreferred, ...textual].length
    score = found === 0 ? null : Math.min(1, found / Math.min(6, profile.skills.length))
    basis = found === 0 ? "no_detectable_skill_requirements" : "skills_mentioned_in_description"
  } else {
    score = null
    basis = "no_detectable_skill_requirements"
  }
  return {
    component: { score: score === null ? null : Math.round(score * 1000) / 1000, weight: COMPONENT_WEIGHTS.skills, basis },
    matched: [...matchedRequired, ...matchedPreferred, ...textual],
    missing,
  }
}

function experienceComponent(profile: MatchProfile, opportunity: PublishedOpportunity, careerFit: CareerFit): ComponentScore {
  const parts: number[] = []
  if (careerFit.reasons.includes("seniority_match")) parts.push(1)
  else if (careerFit.exclusions.includes("seniority_mismatch")) parts.push(0.2)
  const minimum = opportunity.facts.minimumYearsExperience
  if (minimum !== null) {
    const years = profile.experienceMonths / 12
    const gap = minimum - years
    parts.push(gap <= 0 ? 1 : gap <= 1 ? 0.7 : gap <= 2 ? 0.4 : 0.1)
  }
  if (parts.length === 0) return { score: null, weight: COMPONENT_WEIGHTS.experience, basis: "seniority_and_years_unknown" }
  const score = parts.reduce((sum, value) => sum + value, 0) / parts.length
  return { score: Math.round(score * 1000) / 1000, weight: COMPONENT_WEIGHTS.experience, basis: minimum === null ? "seniority" : "seniority_and_years" }
}

function locationComponent(fit: LocationFit): ComponentScore {
  if (fit.outcome === "excluded") return { score: 0, weight: COMPONENT_WEIGHTS.location, basis: "location_excluded" }
  if (fit.outcome === "review") return { score: 0.5, weight: COMPONENT_WEIGHTS.location, basis: "location_needs_review" }
  const score = fit.priority === null ? 0.9 : LOCATION_PRIORITY_SCORE[fit.priority]
  return { score, weight: COMPONENT_WEIGHTS.location, basis: fit.priority === null ? "location_eligible" : `location_priority:${fit.priority}` }
}

function compensationComponent(profile: MatchProfile, careerFit: CareerFit): ComponentScore {
  if (profile.objectives.compensation === null) return { score: null, weight: COMPONENT_WEIGHTS.compensation, basis: "no_pay_expectation" }
  if (careerFit.exclusions.includes("compensation_below_minimum")) return { score: 0, weight: COMPONENT_WEIGHTS.compensation, basis: "below_minimum" }
  if (careerFit.reasons.includes("compensation_meets_minimum")) {
    const belowTarget = careerFit.concerns.includes("compensation_below_target")
    return { score: belowTarget ? 0.75 : 1, weight: COMPONENT_WEIGHTS.compensation, basis: belowTarget ? "meets_minimum_below_target" : "meets_target" }
  }
  return { score: null, weight: COMPONENT_WEIGHTS.compensation, basis: "pay_not_comparable" }
}

function freshnessComponent(opportunity: PublishedOpportunity, now: Date): ComponentScore {
  const reference = opportunity.facts.publishedAt ?? opportunity.firstSeenAt
  const days = (now.getTime() - reference.getTime()) / DAY_MS
  const score = days <= 7 ? 1 : days <= 30 ? 0.75 : days <= 60 ? 0.45 : 0.2
  const freshnessFactor = opportunity.freshness === "current" ? 1 : opportunity.freshness === "aging" ? 0.8 : 0.4
  return {
    score: Math.round(score * freshnessFactor * 1000) / 1000,
    weight: COMPONENT_WEIGHTS.freshness,
    basis: opportunity.facts.publishedAt ? "published_age" : "first_seen_age",
  }
}

function weightedScore(components: Readonly<Record<ScoreComponent, ComponentScore>>) {
  let total = 0
  let known = 0
  let all = 0
  for (const component of Object.values(components)) {
    all += component.weight
    if (component.score === null) continue
    total += component.score * component.weight
    known += component.weight
  }
  return { score: known === 0 ? 0 : (total / known) * 100, coverage: all === 0 ? 0 : known / all }
}

function feedbackAdjustment(opportunity: PublishedOpportunity, signals: readonly FeedbackSignal[]) {
  const applied: FeedbackSignal[] = []
  for (const signal of signals) {
    if (signal.code === "feedback_location_declined") {
      if (opportunity.facts.countryCodes.includes(signal.key) && opportunity.facts.workplaceMode !== "remote") applied.push(signal)
    } else if (signal.key === opportunity.facts.organizationKey) applied.push(signal)
  }
  return { applied, total: applied.reduce((sum, signal) => sum + signal.adjustment, 0) }
}

function languageGaps(profile: MatchProfile, opportunity: PublishedOpportunity) {
  const own = new Set(profile.languages.map((language) => foldKey(canonicalLanguage(language))))
  return opportunity.facts.languages.filter((language) => !own.has(foldKey(canonicalLanguage(language))))
}

function signal(code: string, detail: string | null = null): MatchSignal {
  return { code, detail }
}

export function evaluateOpportunity(
  profile: MatchProfile,
  opportunity: PublishedOpportunity,
  signals: readonly FeedbackSignal[],
  now: Date,
  semantic: SemanticAnalysis | null = null,
): MatchEvaluation {
  const careerFit = reconcileTitleMatch(profile, opportunity, evaluateCareerFit(profile.objectives, toOpportunityRole(opportunity)))
  const locationFit = evaluateLocationFit(profile.geography, toOpportunityLocation(opportunity))
  const skills = skillsComponent(profile, opportunity)
  const role = roleComponent(profile, opportunity, careerFit)
  if (semantic !== null && semantic.roleRelevance * 0.9 > (role.score ?? 0)) {
    role.score = Math.round(semantic.roleRelevance * 0.9 * 1000) / 1000
    role.basis = "semantic_role_relevance"
  }
  const components: Record<ScoreComponent, ComponentScore> = {
    role,
    skills: skills.component,
    experience: experienceComponent(profile, opportunity, careerFit),
    location: locationComponent(locationFit),
    compensation: compensationComponent(profile, careerFit),
    freshness: freshnessComponent(opportunity, now),
  }

  const positives: MatchSignal[] = [
    ...careerFit.reasons.map((reason) => signal(reason)),
    ...locationFit.reasons.map((reason) => signal(reason)),
    ...skills.matched.slice(0, 10).map((skill) => signal("skill_match", skill)),
  ]
  const mismatches: MatchSignal[] = [
    ...careerFit.exclusions.map((reason) => signal(reason)),
    ...locationFit.exclusions.map((reason) => signal(reason)),
  ]
  const concerns: MatchSignal[] = [
    ...careerFit.concerns.map((reason) => signal(reason)),
    ...locationFit.concerns.map((reason) => signal(reason)),
  ]
  const reviewConditions: MatchSignal[] = [
    ...careerFit.reviewConditions.map((reason) => signal(reason)),
    ...locationFit.reviewConditions.map((reason) => signal(reason)),
  ]
  for (const language of languageGaps(profile, opportunity)) reviewConditions.push(signal("language_requirement_unconfirmed", language))
  if (opportunity.freshness === "stale") reviewConditions.push(signal("listing_stale"))
  if (opportunity.facts.salary !== null && opportunity.facts.salary.period === null) concerns.push(signal("pay_period_unknown"))
  if (semantic !== null) {
    if (semantic.roleRelevance >= 0.6) positives.push(signal("semantic_role_relevance", semantic.roleRelevance.toFixed(2)))
    for (const skill of semantic.transferableSkills) positives.push(signal("transferable_skill", skill))
    for (const concern of semantic.concerns) concerns.push(signal("semantic_concern", concern))
  }

  const feedback = feedbackAdjustment(opportunity, signals)
  for (const applied of feedback.applied) (applied.adjustment < 0 ? concerns : positives).push(signal(applied.code, applied.key))

  const evidence: MatchEvidence[] = []
  for (const skill of skills.matched.slice(0, 6)) {
    const excerpt = excerptAround(opportunity.facts.descriptionText, skill)
    if (excerpt) evidence.push({ kind: "skill", label: skill, excerpt })
  }
  for (const quote of semantic?.quotes ?? []) evidence.push({ kind: "semantic", label: "role_relevance", excerpt: quote })

  const weighted = weightedScore(components)
  const score = Math.max(0, Math.min(100, Math.round(weighted.score + feedback.total)))
  const outcome = mismatches.length > 0 ? "excluded" : reviewConditions.length > 0 ? "review" : "eligible"
  const confidence = Math.round(weighted.coverage * Math.max(0.3, opportunity.facts.confidence) * 100) / 100

  return {
    evaluationVersion: RELEVANCE_VERSION,
    outcome,
    score,
    confidence,
    components,
    positives,
    missingRequirements: skills.missing,
    mismatches,
    concerns,
    reviewConditions,
    evidence,
    feedbackAdjustment: feedback.total,
    careerFit,
    locationFit,
    semantic,
  }
}

export function needsSemanticReview(evaluation: MatchEvaluation): boolean {
  if (evaluation.outcome === "excluded") return false
  const role = evaluation.components.role.score ?? 0
  const skills = evaluation.components.skills.score ?? 0
  const titleUnmatched = evaluation.careerFit.reviewConditions.includes("title_unmatched")
  return titleUnmatched && role < 0.6 && skills >= 0.4 && evaluation.score >= 45
}
