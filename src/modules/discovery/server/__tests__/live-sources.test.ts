import { describe, expect, it } from "vitest"
import type { SourceAdapter, SourceRegistration } from "@/modules/discovery/@types"
import { ashbyAdapter } from "@/modules/discovery/server/adapters/ashby"
import { greenhouseAdapter } from "@/modules/discovery/server/adapters/greenhouse"
import { leverAdapter } from "@/modules/discovery/server/adapters/lever"
import { createSourceHttpClient } from "@/modules/discovery/server/http-client"
import { getPlaceDirectory } from "@/modules/geography/server/place-data"
import { normalizeListing } from "@/modules/opportunity-index/server/normalize-listing"
import { createPlaceResolver } from "@/modules/opportunity-index/server/place-resolver"

const LIVE = process.env.SCOUT_LIVE_SOURCES === "1"

const BOARDS: readonly [SourceAdapter, string, string][] = [
  [greenhouseAdapter, "vercel", "Vercel"],
  [leverAdapter, "palantir", "Palantir"],
  [ashbyAdapter, "linear", "Linear"],
]

function registration(adapter: SourceAdapter, boardToken: string, organizationName: string): SourceRegistration {
  return {
    id: `ats:${adapter.key}:${boardToken}`,
    adapterKey: adapter.key,
    adapterVersion: adapter.version,
    boardToken,
    instance: "global",
    organizationName,
    organizationWebsite: null,
    catalogVersion: "live",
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

describe.skipIf(!LIVE)("live public ATS sources", () => {
  const http = createSourceHttpClient()
  const resolver = createPlaceResolver(getPlaceDirectory())

  it.each(BOARDS)("fetches and normalizes a real %s board", async (adapter, token, name) => {
    const fetched = await adapter.fetchBoard(registration(adapter, token, name), http)
    if (!fetched.ok) throw new Error(`${adapter.key} returned ${fetched.outcome}`)
    expect(fetched.listings.length).toBeGreaterThan(0)
    const now = new Date()
    const results = await Promise.all(fetched.listings.map((listing) => normalizeListing(listing, resolver, now)))
    const accepted = results.flatMap((result) => (result.ok ? [result.listing] : []))
    const resolved = accepted.filter((listing) => listing.places.some((place) => place.resolution !== "unresolved") || listing.remoteEligibleCountries.length > 0)
    const summary = {
      adapter: adapter.key,
      board: token,
      fetched: fetched.listings.length,
      skipped: fetched.skipped,
      accepted: accepted.length,
      rejected: results.length - accepted.length,
      bytes: fetched.bytes,
      requests: fetched.requests,
      withPlaces: resolved.length,
      remote: accepted.filter((listing) => listing.workplaceMode === "remote").length,
      withSalary: accepted.filter((listing) => listing.salary !== null).length,
      withSeniority: accepted.filter((listing) => listing.seniority !== null).length,
      withEmployment: accepted.filter((listing) => listing.employmentType !== null).length,
      withSkills: accepted.filter((listing) => listing.requiredSkills.length > 0).length,
      sample: accepted.slice(0, 2).map((listing) => ({
        title: listing.title,
        places: listing.places.map((place) => `${place.label} -> ${place.placeId ?? "?"} (${place.resolution})`),
        mode: listing.workplaceMode,
        salary: listing.salary,
        confidence: listing.confidence,
      })),
    }
    console.info(JSON.stringify(summary))
    expect(accepted.length / results.length).toBeGreaterThan(0.95)
  }, 120_000)
})
