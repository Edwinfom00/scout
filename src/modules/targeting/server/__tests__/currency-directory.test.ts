import { describe, expect, it } from "vitest"
import type { CurrencyRecord } from "@/modules/targeting/@types"
import { withCurrencyCache } from "@/modules/targeting/server/currency-directory"

const EURO: CurrencyRecord = { code: "EUR", name: "Euro", minorUnits: 2, countryCodes: ["FR"] }

function source(results: (readonly CurrencyRecord[] | Error)[]) {
  let calls = 0
  return {
    get calls() {
      return calls
    },
    async list() {
      const result = results[Math.min(calls, results.length - 1)]
      calls += 1
      if (result instanceof Error) throw result
      return result
    },
  }
}

describe("withCurrencyCache", () => {
  it("reuses the list until it expires", async () => {
    let now = 0
    const directory = source([[EURO]])
    const cached = withCurrencyCache(directory, { ttlMs: 100, now: () => now })
    await cached.list()
    await cached.list()
    expect(directory.calls).toBe(1)
    now = 150
    await cached.list()
    expect(directory.calls).toBe(2)
  })

  it("shares one request in flight", async () => {
    const directory = source([[EURO]])
    const cached = withCurrencyCache(directory)
    await Promise.all([cached.list(), cached.list(), cached.list()])
    expect(directory.calls).toBe(1)
  })

  it("does not cache failures or an empty table", async () => {
    const directory = source([new Error("down"), [], [EURO]])
    const cached = withCurrencyCache(directory)
    await expect(cached.list()).rejects.toThrow("down")
    await expect(cached.list()).rejects.toThrow("currencies:sync")
    await expect(cached.list()).resolves.toEqual([EURO])
  })
})
