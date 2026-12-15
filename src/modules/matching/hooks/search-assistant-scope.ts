import type {
  CollectionSearchInput,
  OpportunityFeedFilters,
  SearchAssistantError,
  SearchAssistantScope,
} from "@/modules/matching/@types"
import { SEARCH_ASSISTANT_ERRORS, SEARCH_ASSISTANT_SCOPES } from "@/modules/matching/constants/search-assistant"
import { DEFAULT_FEED_FILTERS, feedFiltersToSearchParams } from "@/modules/matching/hooks/feed-filters"

const SCOPE_FILTERS: Record<SearchAssistantScope, Partial<OpportunityFeedFilters>> = {
  all: {},
  new: { onlyNew: true },
  saved: { states: ["saved"] },
  strong: { outcomes: ["eligible"] },
}

export function isSearchAssistantScope(value: unknown): value is SearchAssistantScope {
  return typeof value === "string" && (SEARCH_ASSISTANT_SCOPES as readonly string[]).includes(value)
}

export function collectionFiltersOf(input: CollectionSearchInput, scope: SearchAssistantScope, remoteOnly: boolean): OpportunityFeedFilters {
  const keyword = input.keyword?.replace(/\s+/g, " ").trim()
  return {
    ...DEFAULT_FEED_FILTERS,
    query: keyword ? keyword : null,
    workplaceModes: remoteOnly ? ["remote"] : [...new Set(input.workplaceModes ?? [])],
    countryCodes: [...new Set((input.countryCodes ?? []).map((code) => code.toUpperCase()))],
    onlyNew: input.onlyNew ?? false,
    minimumScore: input.minimumScore ?? 0,
    sort: input.sort ?? "score",
    ...SCOPE_FILTERS[scope],
  }
}

export function feedHrefOf(pathname: string, filters: OpportunityFeedFilters) {
  const query = feedFiltersToSearchParams(filters).toString()
  return query ? `${pathname}?${query}` : pathname
}

export function searchAssistantErrorOf(error: Error | undefined): SearchAssistantError | "generic" | null {
  if (!error) return null
  return SEARCH_ASSISTANT_ERRORS.find((code) => error.message.includes(code)) ?? "generic"
}
