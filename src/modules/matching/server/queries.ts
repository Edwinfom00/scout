import "server-only"
import { cache } from "react"
import { getCurrentSession } from "@/modules/identity/server/queries"
import type {
  DiscoveryInsights,
  MatchSubject,
  MatchingResult,
  OpportunitiesPreview,
  OpportunityDetail,
  OpportunityFeedFilters,
  OpportunityPage,
  SearchRunRecord,
} from "@/modules/matching/@types"
import { DEFAULT_FEED_OUTCOMES, OVERVIEW_PREVIEW_COUNT, SEARCH_HISTORY_LIMIT } from "@/modules/matching/constants/feed"
import { OPPORTUNITY_LIST_LIMITS } from "@/modules/matching/constants/matching"
import { toListInput } from "@/modules/matching/hooks/feed-filters"
import { toMatchSubject } from "@/modules/matching/server/auth-contract"
import { getOpportunityService } from "@/modules/matching/server/matching"

const currentSubject = cache(async (): Promise<MatchSubject | null> => {
  const session = await getCurrentSession()
  return session ? toMatchSubject(session) : null
})

async function readAs<T>(handler: (subject: MatchSubject) => Promise<MatchingResult<T>>): Promise<MatchingResult<T>> {
  const subject = await currentSubject()
  if (!subject) return { ok: false, error: "unauthenticated" }
  try {
    return await handler(subject)
  } catch {
    return { ok: false, error: "store_unavailable" }
  }
}

export async function getOpportunityFeedPage(filters: OpportunityFeedFilters): Promise<MatchingResult<OpportunityPage>> {
  return readAs((subject) =>
    getOpportunityService().listOpportunities(subject, toListInput(filters, null, OPPORTUNITY_LIST_LIMITS.pageSize)),
  )
}

export async function getOpportunityDetail(opportunityId: string): Promise<MatchingResult<OpportunityDetail>> {
  return readAs((subject) => getOpportunityService().getOpportunity(subject, { opportunityId }))
}

export async function getSearchHistory(): Promise<MatchingResult<SearchRunRecord[]>> {
  return readAs((subject) => getOpportunityService().searchHistory(subject, { limit: SEARCH_HISTORY_LIMIT }))
}

export async function getLatestSearchRun(): Promise<MatchingResult<SearchRunRecord | null>> {
  return readAs(async (subject) => {
    const history = await getOpportunityService().searchHistory(subject, { limit: 1 })
    return history.ok ? { ok: true, value: history.value[0] ?? null } : history
  })
}

export const getDiscoveryInsights = cache(async (): Promise<DiscoveryInsights> => {
  const service = getOpportunityService()
  const [statistics, learned] = await Promise.all([
    readAs((subject) => service.statistics(subject)),
    readAs((subject) => service.learnedSignals(subject)),
  ])
  return { statistics, learned }
})

export async function getOpportunitiesPreview(): Promise<MatchingResult<OpportunitiesPreview>> {
  return readAs(async (subject) => {
    const service = getOpportunityService()
    const [page, history] = await Promise.all([
      service.listOpportunities(subject, {
        outcomes: [...DEFAULT_FEED_OUTCOMES],
        onlyNew: true,
        sort: "score",
        limit: OVERVIEW_PREVIEW_COUNT,
      }),
      service.searchHistory(subject, { limit: SEARCH_HISTORY_LIMIT }),
    ])
    if (!page.ok) return page
    if (!history.ok) return history
    const lastRunAt = history.value.find((run) => run.completedAt !== null)?.completedAt ?? null
    return { ok: true, value: { items: page.value.items, total: page.value.total, lastRunAt } }
  })
}
