"use server"

import { getCurrentSession } from "@/modules/identity/server/queries"
import type {
  DiscoveryStatistics,
  FeedbackRecord,
  FeedbackSignal,
  MatchSubject,
  MatchingResult,
  OpportunityDetail,
  OpportunityPage,
  OpportunityStateRecord,
  SearchPlanPreview,
  SearchRunRecord,
} from "@/modules/matching/@types"
import { toMatchSubject } from "@/modules/matching/server/auth-contract"
import { getOpportunityService, getSearchService } from "@/modules/matching/server/matching"
import { runIdSchema } from "@/modules/matching/validators/search"

async function withSubject<T>(handler: (subject: MatchSubject) => Promise<MatchingResult<T>>): Promise<MatchingResult<T>> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  try {
    return await handler(toMatchSubject(session))
  } catch {
    return { ok: false, error: "store_unavailable" }
  }
}

export async function startOpportunitySearch(input: unknown): Promise<MatchingResult<SearchRunRecord>> {
  return withSubject((subject) => getSearchService().requestSearch(subject, input))
}

export async function getOpportunitySearchStatus(input: unknown): Promise<MatchingResult<SearchRunRecord>> {
  return withSubject((subject) => getOpportunityService().searchStatus(subject, input))
}

export async function previewOpportunitySearch(): Promise<MatchingResult<SearchPlanPreview>> {
  return withSubject((subject) => getSearchService().previewPlan(subject))
}

export async function cancelOpportunitySearch(input: unknown): Promise<MatchingResult<SearchRunRecord>> {
  return withSubject(async (subject) => {
    const parsed = runIdSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input" }
    return getSearchService().cancelSearch(subject, parsed.data.runId)
  })
}

export async function resumeOpportunitySearch(input: unknown): Promise<MatchingResult<SearchRunRecord>> {
  return withSubject(async (subject) => {
    const parsed = runIdSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input" }
    return getSearchService().resumeSearch(subject, parsed.data.runId)
  })
}

export async function listOpportunitySearchHistory(input: unknown): Promise<MatchingResult<SearchRunRecord[]>> {
  return withSubject((subject) => getOpportunityService().searchHistory(subject, input))
}

export async function listDiscoveredOpportunities(input: unknown): Promise<MatchingResult<OpportunityPage>> {
  return withSubject((subject) => getOpportunityService().listOpportunities(subject, input))
}

export async function getDiscoveredOpportunity(input: unknown): Promise<MatchingResult<OpportunityDetail>> {
  return withSubject((subject) => getOpportunityService().getOpportunity(subject, input))
}

export async function recordOpportunityFeedback(
  input: unknown,
): Promise<MatchingResult<{ feedback: FeedbackRecord; state: OpportunityStateRecord }>> {
  return withSubject((subject) => getOpportunityService().recordFeedback(subject, input))
}

export async function saveOpportunity(input: unknown): Promise<MatchingResult<{ feedback: FeedbackRecord; state: OpportunityStateRecord }>> {
  return withSubject((subject) => getOpportunityService().recordFeedback(subject, { ...(input as object), kind: "saved" }))
}

export async function dismissOpportunity(input: unknown): Promise<MatchingResult<{ feedback: FeedbackRecord; state: OpportunityStateRecord }>> {
  return withSubject((subject) => getOpportunityService().recordFeedback(subject, { ...(input as object), kind: "dismissed" }))
}

export async function retractOpportunityFeedback(
  input: unknown,
): Promise<MatchingResult<{ feedback: FeedbackRecord; state: OpportunityStateRecord }>> {
  return withSubject((subject) => getOpportunityService().retractFeedback(subject, input))
}

export async function markOpportunitiesPresented(input: unknown): Promise<MatchingResult<{ marked: number }>> {
  return withSubject((subject) => getOpportunityService().markPresented(subject, input))
}

export async function getLearnedSearchSignals(): Promise<MatchingResult<{ signals: FeedbackSignal[]; feedback: FeedbackRecord[] }>> {
  return withSubject((subject) => getOpportunityService().learnedSignals(subject))
}

export async function getDiscoveryStatistics(): Promise<MatchingResult<DiscoveryStatistics>> {
  return withSubject((subject) => getOpportunityService().statistics(subject))
}
