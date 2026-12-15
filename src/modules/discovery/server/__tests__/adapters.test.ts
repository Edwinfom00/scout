import { describe, expect, it, vi } from "vitest"
import type { FetchResult, SourceHttpClient, SourceRegistration } from "@/modules/discovery/@types"
import { ashbyAdapter } from "@/modules/discovery/server/adapters/ashby"
import { greenhouseAdapter } from "@/modules/discovery/server/adapters/greenhouse"
import { leverAdapter } from "@/modules/discovery/server/adapters/lever"
import { classifyStatus, createSourceHttpClient, parseRetryAfter } from "@/modules/discovery/server/http-client"

function source(adapterKey: SourceRegistration["adapterKey"], instance: SourceRegistration["instance"] = "global"): SourceRegistration {
  return {
    id: `ats:${adapterKey}:northwind`,
    adapterKey,
    adapterVersion: "test",
    boardToken: "northwind",
    instance,
    organizationName: "Northwind",
    organizationWebsite: "https://northwind.example",
    catalogVersion: "test",
    priority: 100,
    enabled: true,
    review: "pending",
    reviewNote: null,
    policyVersion: "source-policy.1",
    health: "healthy",
    consecutiveFailures: 0,
    circuitOpenUntil: null,
    lastAttemptAt: null,
    lastSuccessAt: null,
    lastListingCount: null,
    lastOutcome: null,
  }
}

function fakeHttp(result: FetchResult) {
  const calls: { url: string; origin: string }[] = []
  const http: SourceHttpClient = {
    async getJson(url, origin) {
      calls.push({ url, origin })
      return result
    },
  }
  return { http, calls }
}

describe("greenhouse adapter", () => {
  it("maps the documented board response and skips unusable jobs", async () => {
    const { http, calls } = fakeHttp({
      ok: true,
      requests: 1,
      bytes: 100,
      body: {
        jobs: [
          {
            id: 127817,
            title: "Vault Designer",
            updated_at: "2026-12-10T10:55:28-05:00",
            first_published: "2026-12-01T20:00:00Z",
            location: { name: "NYC" },
            absolute_url: "https://boards.greenhouse.io/northwind/jobs/127817",
            content: "&lt;p&gt;Design vaults.&lt;/p&gt;",
            departments: [{ name: "Design" }],
            offices: [{ name: "East Coast", location: "United States" }],
            metadata: [{ name: "Employment Type", value: "Full-time" }],
          },
          { id: 2, title: null, absolute_url: null },
          { nonsense: true },
        ],
        meta: { total: 3 },
      },
    })
    const result = await greenhouseAdapter.fetchBoard(source("greenhouse"), http)
    expect(calls[0]).toEqual({ url: "https://boards-api.greenhouse.io/v1/boards/northwind/jobs?content=true", origin: "https://boards-api.greenhouse.io" })
    expect(result).toMatchObject({ ok: true, complete: true, skipped: 2 })
    if (!result.ok) return
    expect(result.listings[0]).toMatchObject({
      listingKey: "127817",
      title: "Vault Designer",
      organization: "Northwind",
      department: "Design",
      employmentText: "Full-time",
      publishedAt: "2026-12-01T20:00:00Z",
      locations: [{ label: "NYC" }, { label: "United States" }],
    })
  })

  it("reports schema drift when the board shape changes", async () => {
    const { http } = fakeHttp({ ok: true, requests: 1, bytes: 10, body: { postings: [] } })
    expect(await greenhouseAdapter.fetchBoard(source("greenhouse"), http)).toMatchObject({ ok: false, outcome: "schema_drift" })
  })

  it("passes provider failures through as Scout outcomes", async () => {
    const { http } = fakeHttp({ ok: false, outcome: "not_found", status: 404, requests: 1, bytes: 0, retryAfterMs: null })
    expect(await greenhouseAdapter.fetchBoard(source("greenhouse"), http)).toMatchObject({ ok: false, outcome: "not_found" })
  })
})

describe("lever adapter", () => {
  it("uses the EU instance origin and maps salary, country, and workplace", async () => {
    const { http, calls } = fakeHttp({
      ok: true,
      requests: 1,
      bytes: 100,
      body: [
        {
          id: "5ac21346-8e0c-4494-8e7a-3eb92ff77902",
          text: "Backend Engineer",
          hostedUrl: "https://jobs.eu.lever.co/northwind/5ac21346-8e0c-4494-8e7a-3eb92ff77902",
          applyUrl: "https://jobs.eu.lever.co/northwind/5ac21346-8e0c-4494-8e7a-3eb92ff77902/apply",
          createdAt: 1764000000000,
          country: "de",
          workplaceType: "hybrid",
          categories: { commitment: "Permanent", location: "Berlin", department: "Engineering" },
          lists: [{ text: "Requirements", content: "<li>Go</li>" }],
          salaryRange: { min: 70000, max: 90000, currency: "EUR", interval: "per-year-salary" },
        },
      ],
    })
    const result = await leverAdapter.fetchBoard(source("lever", "eu"), http)
    expect(calls[0].origin).toBe("https://api.eu.lever.co")
    if (!result.ok) throw new Error("expected success")
    expect(result.listings[0]).toMatchObject({
      workplaceText: "hybrid",
      employmentText: "Permanent",
      locations: [{ label: "Berlin", countryCode: "DE" }],
      compensation: { minimum: 70000, maximum: 90000, currency: "EUR", period: "per-year-salary" },
    })
    expect(result.listings[0].descriptionHtml).toContain("<h3>Requirements</h3>")
  })

  it("rejects a non-array response as schema drift", async () => {
    const { http } = fakeHttp({ ok: true, requests: 1, bytes: 2, body: { ok: true } })
    expect(await leverAdapter.fetchBoard(source("lever"), http)).toMatchObject({ ok: false, outcome: "schema_drift" })
  })
})

describe("ashby adapter", () => {
  it("maps addresses, compensation components, and unlisted jobs", async () => {
    const { http } = fakeHttp({
      ok: true,
      requests: 1,
      bytes: 100,
      body: {
        apiVersion: "1",
        jobs: [
          {
            title: "Product Manager",
            location: "Houston, TX",
            secondaryLocations: [{ location: "San Francisco", address: { addressLocality: "San Francisco", addressRegion: "California", addressCountry: "USA" } }],
            isListed: true,
            isRemote: true,
            workplaceType: "Remote",
            descriptionHtml: "<p>Join our team</p>",
            publishedAt: "2026-11-30T16:21:55.393+00:00",
            employmentType: "FullTime",
            address: { postalAddress: { addressLocality: "Houston", addressRegion: "Texas", addressCountry: "USA" } },
            jobUrl: "https://jobs.ashbyhq.com/northwind/0b9a4b54-6f6a-4f5b-9f7e-2a1c0e0f1234",
            applyUrl: "https://jobs.ashbyhq.com/northwind/0b9a4b54-6f6a-4f5b-9f7e-2a1c0e0f1234/application",
            compensation: {
              scrapeableCompensationSalarySummary: "$81K - $87K",
              summaryComponents: [
                { compensationType: "EquityPercentage", interval: "NONE", currencyCode: null, minValue: 0.5, maxValue: 1.75 },
                { compensationType: "Salary", interval: "1 YEAR", currencyCode: "USD", minValue: 81000, maxValue: 87000 },
              ],
            },
          },
          { title: "Hidden", jobUrl: "https://jobs.ashbyhq.com/northwind/0b9a4b54-6f6a-4f5b-9f7e-2a1c0e0f9999", isListed: false },
        ],
      },
    })
    const result = await ashbyAdapter.fetchBoard(source("ashby"), http)
    if (!result.ok) throw new Error("expected success")
    expect(result.skipped).toBe(1)
    expect(result.listings[0]).toMatchObject({
      listingKey: "0b9a4b54-6f6a-4f5b-9f7e-2a1c0e0f1234",
      employmentText: "full-time",
      workplaceText: "Remote",
      compensation: { minimum: 81000, maximum: 87000, currency: "USD", period: "1 YEAR" },
      locations: [
        { label: "Houston, TX", city: "Houston", region: "Texas", countryText: "USA" },
        { label: "San Francisco", city: "San Francisco", countryText: "USA" },
      ],
    })
  })
})

describe("source http client", () => {
  function response(status: number, body: string, headers: Record<string, string> = {}, url = "https://api.lever.co/v0/postings/x") {
    const value = new Response(body, { status, headers })
    Object.defineProperty(value, "url", { value: url })
    return value
  }

  it("refuses URLs outside the registered origin before any request", async () => {
    const fetchImpl = vi.fn()
    const client = createSourceHttpClient({ fetchImpl })
    expect(await client.getJson("https://evil.example/x", "https://api.lever.co")).toMatchObject({ ok: false, outcome: "policy_blocked", requests: 0 })
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it("refuses a redirect to another origin", async () => {
    const fetchImpl = vi.fn(async () => response(200, "[]", {}, "https://elsewhere.example/x"))
    const client = createSourceHttpClient({ fetchImpl })
    expect(await client.getJson("https://api.lever.co/v0/postings/x", "https://api.lever.co")).toMatchObject({ ok: false, outcome: "policy_blocked" })
  })

  it("retries transient failures with backoff and honors Retry-After", async () => {
    const sleeps: number[] = []
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(response(503, "down"))
      .mockResolvedValueOnce(response(429, "slow", { "retry-after": "2" }))
      .mockResolvedValueOnce(response(200, "[1,2]"))
    const client = createSourceHttpClient({ fetchImpl, sleep: async (ms) => void sleeps.push(ms), random: () => 0.5 })
    const result = await client.getJson("https://api.lever.co/v0/postings/x", "https://api.lever.co")
    expect(result).toMatchObject({ ok: true, body: [1, 2], requests: 3 })
    expect(sleeps).toEqual([750, 2000])
  })

  it("does not retry not-found or forbidden responses", async () => {
    const fetchImpl = vi.fn(async () => response(404, "missing"))
    const client = createSourceHttpClient({ fetchImpl, sleep: async () => undefined })
    expect(await client.getJson("https://api.lever.co/v0/postings/x", "https://api.lever.co")).toMatchObject({ ok: false, outcome: "not_found", requests: 1 })
  })

  it("stops reading responses above the size limit", async () => {
    const fetchImpl = vi.fn(async () => response(200, "x".repeat(2048)))
    const client = createSourceHttpClient({ fetchImpl, policy: { maxResponseBytes: 1024 } })
    expect(await client.getJson("https://api.lever.co/v0/postings/x", "https://api.lever.co")).toMatchObject({ ok: false, outcome: "terminal" })
  })

  it("classifies invalid JSON as schema drift", async () => {
    const fetchImpl = vi.fn(async () => response(200, "<html>"))
    const client = createSourceHttpClient({ fetchImpl })
    expect(await client.getJson("https://api.lever.co/v0/postings/x", "https://api.lever.co")).toMatchObject({ ok: false, outcome: "schema_drift" })
  })

  it("classifies statuses and parses retry hints", () => {
    expect([404, 403, 429, 500, 408, 400].map(classifyStatus)).toEqual(["not_found", "policy_blocked", "rate_limited", "retryable", "retryable", "terminal"])
    expect(parseRetryAfter("5", 0, 60_000)).toBe(5000)
    expect(parseRetryAfter("999", 0, 60_000)).toBe(60_000)
    expect(parseRetryAfter(null, 0, 60_000)).toBeNull()
  })
})
