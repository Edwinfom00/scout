import { describe, expect, it } from "vitest"
import { assistCacheKey, createAssistResultCache } from "@/modules/professional-profile/server/assist-result-cache"

describe("assist result cache", () => {
  it("returns a stored value until it expires", () => {
    let now = 0
    const cache = createAssistResultCache<string>({ ttlMs: 1000, maxEntries: 10, clock: () => now })
    cache.set("a", "value")
    expect(cache.get("a")).toBe("value")
    now = 1000
    expect(cache.get("a")).toBeUndefined()
  })

  it("evicts the least recently used entry beyond its size", () => {
    const cache = createAssistResultCache<number>({ ttlMs: 1000, maxEntries: 2, clock: () => 0 })
    cache.set("a", 1)
    cache.set("b", 2)
    cache.get("a")
    cache.set("c", 3)
    expect([cache.get("a"), cache.get("b"), cache.get("c")]).toEqual([1, undefined, 3])
  })

  it("shares one load between concurrent identical requests and forgets it afterwards", async () => {
    const cache = createAssistResultCache<number>({ ttlMs: 1000, maxEntries: 10 })
    let loads = 0
    const load = async () => {
      loads += 1
      return loads
    }
    expect(await Promise.all([cache.share("k", load), cache.share("k", load)])).toEqual([1, 1])
    expect(await cache.share("k", load)).toBe(2)
  })

  it("forgets a failed load so the next request retries", async () => {
    const cache = createAssistResultCache<number>({ ttlMs: 1000, maxEntries: 10 })
    await expect(cache.share("k", async () => Promise.reject(new Error("down")))).rejects.toThrow("down")
    expect(await cache.share("k", async () => 7)).toBe(7)
  })

  it("scopes keys by user and hides the request text", () => {
    const request = { query: "excel" }
    expect(assistCacheKey("user-a", request)).not.toBe(assistCacheKey("user-b", request))
    expect(assistCacheKey("user-a", request)).not.toContain("excel")
  })
})
