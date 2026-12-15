import type {
  CardReason,
  FeedbackRecord,
  MatchEvaluation,
  OpportunityCard,
  OpportunityDetail,
  OpportunityStateRecord,
  StoredEvaluation,
} from "@/modules/matching/@types"
import { OPPORTUNITY_LIST_LIMITS } from "@/modules/matching/constants/matching"
import type { Provenance, PublishedOpportunity, SourceSummary } from "@/modules/opportunity-index/@types"

const PROVIDER_NAMES: Readonly<Record<string, string>> = {
  greenhouse: "Greenhouse",
  lever: "Lever",
  ashby: "Ashby",
  linkedin: "LinkedIn",
  gmail: "Gmail",
  outlook: "Outlook",
}

const REASON_PRIORITY = [
  "title_match",
  "semantic_role_relevance",
  "skill_match",
  "matched_location",
  "remote_country_eligible",
  "seniority_match",
  "compensation_meets_minimum",
  "employment_match",
  "work_authorized",
  "sponsorship_offered",
  "transferable_skill",
  "relocation_willing",
  "feedback_organization_interest",
]

export function provenanceLabel(provenance: Provenance, organization: string): string {
  const provider = PROVIDER_NAMES[provenance.provider] ?? provenance.provider
  if (provenance.channel === "user_connector") return `From your ${provider} connection`
  if (provenance.channel === "user_supplied") return "Added by you"
  if (provenance.channel === "external_search") return `Found through ${provider} search`
  return `${organization} careers via ${provider}`
}

function cardProvenance(sources: readonly SourceSummary[], organization: string) {
  return sources.map((source) => ({
    ...source.provenance,
    label: provenanceLabel(source.provenance, organization),
    sourceUrl: source.sourceUrl,
    firstSeenAt: source.firstSeenAt,
    lastObservedAt: source.lastObservedAt,
  }))
}

function topReasons(evaluation: MatchEvaluation): CardReason[] {
  const seen = new Set<string>()
  return [...evaluation.positives]
    .sort((a, b) => {
      const left = REASON_PRIORITY.indexOf(a.code)
      const right = REASON_PRIORITY.indexOf(b.code)
      return (left === -1 ? 99 : left) - (right === -1 ? 99 : right)
    })
    .filter((reason) => {
      const key = reason.code === "skill_match" ? "skill_match" : `${reason.code}:${reason.detail}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, OPPORTUNITY_LIST_LIMITS.topReasons)
}

function topConcerns(evaluation: MatchEvaluation): CardReason[] {
  return [
    ...evaluation.mismatches,
    ...evaluation.reviewConditions,
    ...evaluation.concerns,
    ...evaluation.missingRequirements.slice(0, 2).map((skill) => ({ code: "missing_requirement", detail: skill })),
  ].slice(0, OPPORTUNITY_LIST_LIMITS.topReasons)
}

function excerpt(text: string | null): string | null {
  if (!text) return null
  const flat = text.replace(/\s+/g, " ").trim()
  return flat.length > OPPORTUNITY_LIST_LIMITS.excerptLength ? `${flat.slice(0, OPPORTUNITY_LIST_LIMITS.excerptLength).trimEnd()}…` : flat
}

export function toOpportunityCard(
  opportunity: PublishedOpportunity,
  stored: StoredEvaluation,
  state: OpportunityStateRecord | null,
): OpportunityCard {
  const facts = opportunity.facts
  const dismissedVersion = state?.dismissedVersion ?? null
  return {
    opportunityId: opportunity.opportunityId,
    version: opportunity.version,
    title: facts.title,
    organization: facts.organization,
    organizationWebsite: facts.organizationWebsite,
    department: facts.department,
    places: facts.places.map((place) => place.label),
    workplaceMode: facts.workplaceMode,
    employmentType: facts.employmentType,
    seniority: facts.seniority,
    salary: facts.salary && facts.salary.currency ? { ...facts.salary, currency: facts.salary.currency } : null,
    excerpt: excerpt(facts.responsibilities.length > 0 ? facts.responsibilities.join(" · ") : facts.descriptionText),
    publishedAt: facts.publishedAt,
    firstSeenAt: opportunity.firstSeenAt,
    freshness: opportunity.freshness,
    verification: opportunity.verification,
    provenance: cardProvenance(opportunity.sources, facts.organization),
    applicationUrl: facts.applicationUrl,
    match: {
      outcome: stored.outcome,
      score: stored.score,
      confidence: stored.evaluation.confidence,
      topReasons: topReasons(stored.evaluation),
      topConcerns: topConcerns(stored.evaluation),
      evaluatedAt: stored.evaluatedAt,
    },
    state: state?.state ?? "new",
    isNew: state?.presentedAt == null,
    changedSinceDismissal: state?.state === "dismissed" && dismissedVersion !== null && dismissedVersion < opportunity.version,
  }
}

export function toOpportunityDetail(
  opportunity: PublishedOpportunity,
  stored: StoredEvaluation,
  state: OpportunityStateRecord | null,
  feedback: readonly FeedbackRecord[],
): OpportunityDetail {
  const facts = opportunity.facts
  return {
    ...toOpportunityCard(opportunity, stored, state),
    description: facts.descriptionText,
    responsibilities: facts.responsibilities,
    requirements: facts.requirements,
    requiredSkills: facts.requiredSkills,
    preferredSkills: facts.preferredSkills,
    languages: facts.languages,
    education: facts.education,
    sponsorship: facts.sponsorship,
    evaluation: stored.evaluation,
    feedback,
  }
}
