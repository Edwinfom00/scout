import { describe, expect, it } from "vitest"
import { DEFAULT_FEED_FILTERS } from "@/modules/matching/hooks/feed-filters"
import { collectionFiltersOf, feedHrefOf, searchAssistantErrorOf } from "@/modules/matching/hooks/search-assistant-scope"

describe("search assistant scope", () => {
  it("maps model filters onto the feed filters", () => {
    expect(collectionFiltersOf({ keyword: "  React  ", countryCodes: ["de", "DE"], workplaceModes: ["hybrid"] }, "all", false)).toEqual({
      ...DEFAULT_FEED_FILTERS,
      query: "React",
      countryCodes: ["DE"],
      workplaceModes: ["hybrid"],
    })
  })

  it("lets the chosen scope and remote toggle override the model", () => {
    const filters = collectionFiltersOf({ onlyNew: false, workplaceModes: ["onsite"] }, "new", true)
    expect(filters.onlyNew).toBe(true)
    expect(filters.workplaceModes).toEqual(["remote"])
    expect(collectionFiltersOf({}, "saved", false).states).toEqual(["saved"])
    expect(collectionFiltersOf({}, "strong", false).outcomes).toEqual(["eligible"])
  })

  it("builds a feed link without default parameters", () => {
    expect(feedHrefOf("/opportunities", DEFAULT_FEED_FILTERS)).toBe("/opportunities")
    expect(feedHrefOf("/opportunities", { ...DEFAULT_FEED_FILTERS, query: "Go" })).toBe("/opportunities?q=Go")
  })

  it("reads stable error codes from a failed request", () => {
    expect(searchAssistantErrorOf(undefined)).toBeNull()
    expect(searchAssistantErrorOf(new Error('{"error":"ai_not_allowed"}'))).toBe("ai_not_allowed")
    expect(searchAssistantErrorOf(new Error("network"))).toBe("generic")
  })
})
