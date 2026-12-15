import { describe, expect, it } from "vitest"
import {
  activeFilterCount,
  DEFAULT_FEED_FILTERS,
  feedFiltersToSearchParams,
  parseFeedFilters,
  toggleMember,
  toListInput,
} from "@/modules/matching/hooks/feed-filters"
import { opportunityFilterSchema } from "@/modules/matching/validators/opportunities"

describe("feed filters and the URL", () => {
  it("reads an empty URL as the defaults and writes the defaults as an empty URL", () => {
    expect(parseFeedFilters({})).toEqual(DEFAULT_FEED_FILTERS)
    expect(feedFiltersToSearchParams(DEFAULT_FEED_FILTERS).toString()).toBe("")
  })

  it("round-trips every filter", () => {
    const filters = {
      outcomes: ["excluded"] as const,
      states: ["saved", "applied"] as const,
      minimumScore: 60,
      workplaceModes: ["remote", "hybrid"] as const,
      countryCodes: ["FR", "DE"],
      query: "platform engineer",
      onlyNew: true,
      sort: "recent" as const,
    }
    const params = feedFiltersToSearchParams(filters)
    const parsed = parseFeedFilters(Object.fromEntries(params.entries()))
    expect(parsed).toEqual({ ...filters, workplaceModes: ["hybrid", "remote"] })
    expect(params.get("outcome")).toBe("excluded")
    expect(params.get("new")).toBe("1")
  })

  it("writes every outcome as all and reads it back as no outcome filter", () => {
    const params = feedFiltersToSearchParams({ ...DEFAULT_FEED_FILTERS, outcomes: [] })
    expect(params.get("outcome")).toBe("all")
    expect(parseFeedFilters({ outcome: "all" }).outcomes).toEqual([])
  })

  it("drops unknown values, bad country codes, and out-of-range scores", () => {
    const parsed = parseFeedFilters({
      outcome: "maybe",
      state: "archived,saved",
      min: "250",
      mode: "space,remote",
      country: "fr,usa,1A,DE",
      q: "   ",
      new: "yes",
      sort: "random",
    })
    expect(parsed.outcomes).toEqual(DEFAULT_FEED_FILTERS.outcomes)
    expect(parsed.states).toEqual(["saved"])
    expect(parsed.minimumScore).toBe(100)
    expect(parsed.workplaceModes).toEqual(["remote"])
    expect(parsed.countryCodes).toEqual(["FR", "DE"])
    expect(parsed.query).toBeNull()
    expect(parsed.onlyNew).toBe(false)
    expect(parsed.sort).toBe("score")
  })

  it("takes the first value of a repeated parameter", () => {
    expect(parseFeedFilters({ sort: ["recent", "score"] }).sort).toBe("recent")
  })

  it("produces list input the server schema accepts", () => {
    const filters = parseFeedFilters({ outcome: "eligible,excluded", country: "FR", q: "data", min: "40" })
    const parsed = opportunityFilterSchema.safeParse(toListInput(filters, null, 20))
    expect(parsed.success).toBe(true)
    expect(parsed.data?.outcomes).toEqual(["eligible", "excluded"])
  })

  it("counts active filters other than the query and sort", () => {
    expect(activeFilterCount(DEFAULT_FEED_FILTERS)).toBe(0)
    expect(activeFilterCount({ ...DEFAULT_FEED_FILTERS, query: "x", sort: "recent" })).toBe(0)
    expect(activeFilterCount({ ...DEFAULT_FEED_FILTERS, onlyNew: true, countryCodes: ["FR"] })).toBe(2)
  })

  it("toggles a member in and out", () => {
    expect(toggleMember(["a"], "b")).toEqual(["a", "b"])
    expect(toggleMember(["a", "b"], "a")).toEqual(["b"])
  })
})
