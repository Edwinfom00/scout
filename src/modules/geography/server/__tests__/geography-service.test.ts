import { describe, expect, it } from "vitest"
import type {
  GeographicTargetVersionRecord,
  GeographyChange,
  NewGeographicTargetVersion,
  PlaceDirectory,
} from "@/modules/geography/@types"
import { createGeographyService } from "@/modules/geography/server/geography-service"
import type { GeographicTargetRepository } from "@/modules/geography/server/target-repository"
import { createFixtureDirectory, FIXTURE_VERSION } from "@/modules/geography/server/__tests__/geography-fixtures"

const USER_ID = "00000000-0000-4000-8000-000000000001"
const OTHER_USER_ID = "00000000-0000-4000-8000-000000000002"
const SUBJECT = { userId: USER_ID, sessionId: "00000000-0000-4000-8000-0000000000aa" }
const NOW = new Date("2026-12-09T12:00:00.000Z")

const LYON_AREA_ID = "6f1c2d3e-4b5a-4c6d-8e7f-8091a2b3c4d5"
const GERMANY_ID = "7a1c2d3e-4b5a-4c6d-8e7f-8091a2b3c4d6"
const PARIS_EXCLUSION_ID = "8b1c2d3e-4b5a-4c6d-8e7f-8091a2b3c4d7"
const POINT_ID = "9c1c2d3e-4b5a-4c6d-8e7f-8091a2b3c4d8"

function createMemoryRepository(options: { failList?: boolean; failInsert?: boolean } = {}) {
  const versions: GeographicTargetVersionRecord[] = []
  const repository: GeographicTargetRepository = {
    async listVersions(userId) {
      if (options.failList) throw new Error("down")
      return versions.filter((version) => version.userId === userId)
    },
    async insertVersion(version: NewGeographicTargetVersion) {
      if (options.failInsert) throw new Error("down")
      const record = { ...version, id: `target-${versions.length + 1}`, sequence: versions.length + 1, createdAt: NOW }
      versions.push(record)
      return record
    },
  }
  return { ...repository, versions }
}

function setup(
  options: Parameters<typeof createMemoryRepository>[0] & { failSink?: boolean; directory?: PlaceDirectory } = {},
) {
  const repository = createMemoryRepository(options)
  const changes: GeographyChange[] = []
  const failures: GeographyChange[] = []
  const placeFailures: unknown[] = []
  const service = createGeographyService({
    repository,
    directory: options.directory ?? createFixtureDirectory(),
    onChange: (change) => {
      if (options.failSink) throw new Error("sink down")
      changes.push(change)
    },
    onChangeFailure: (change) => failures.push(change),
    onPlaceDataFailure: (error) => placeFailures.push(error),
  })
  return { service, repository, changes, failures, placeFailures }
}

const TARGET = {
  workArrangements: ["remote", "onsite", "hybrid", "onsite"],
  includes: [
    { id: LYON_AREA_ID, place: { placeId: "city:2996944" }, radiusKm: 30, priority: "primary", arrangements: ["onsite", "hybrid"] },
    { id: GERMANY_ID, place: { placeId: "country:DE" }, radiusKm: null, priority: "acceptable", arrangements: ["hybrid"] },
  ],
  excludes: [{ id: PARIS_EXCLUSION_ID, place: { placeId: "city:2988507" }, radiusKm: 20 }],
  remote: { eligibleCountries: ["fr", "DE", "FR"] },
  relocation: { stance: "discuss", countries: ["DE"] },
  workAuthorizations: [
    { countryCode: "FR", status: "authorized" },
    { countryCode: "DE", status: "requires_sponsorship" },
  ],
  unknownSponsorship: "review",
}

function withTarget(overrides: Record<string, unknown>) {
  return { ...TARGET, ...overrides }
}

async function issuesOf(input: unknown) {
  const { service } = setup()
  const result = await service.confirm(SUBJECT, input)
  if (result.ok) throw new Error("expected invalid input")
  return result.error === "invalid_input" ? result.issues : result.error
}

describe("geography service", () => {
  it("reports no target before one is confirmed", async () => {
    const { service } = setup()
    expect(await service.getStatus(USER_ID)).toEqual({ ok: true, value: { state: "not_confirmed", current: null } })
    expect(await service.getGate(USER_ID)).toEqual({
      ok: true,
      value: { state: "not_confirmed", targetVersionId: null, version: null, contentHash: null },
    })
  })

  it("resolves places on the server and stores a normalized, pinned version", async () => {
    const { service, changes } = setup()
    const result = await service.confirm(SUBJECT, TARGET)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const record = result.value
    expect(record).toMatchObject({ userId: USER_ID, version: 1, schemaVersion: 1, placeDataVersion: FIXTURE_VERSION })
    expect(record.contentHash).toMatch(/^[0-9a-f]{64}$/)
    expect(record.target.workArrangements).toEqual(["hybrid", "onsite", "remote"])
    expect(record.target.includes[0].place).toEqual({
      placeId: "city:2996944",
      kind: "city",
      name: "Lyon",
      countryCode: "FR",
      regionCode: "84",
      latitude: 45.74846,
      longitude: 4.84671,
    })
    expect(record.target.includes[1].place).toMatchObject({ kind: "country", countryCode: "DE", name: "Germany" })
    expect(record.target.remote).toEqual({ eligibleCountries: ["DE", "FR"] })
    expect(record.target.workAuthorizations).toEqual([
      { countryCode: "DE", status: "requires_sponsorship", evidence: "user_declared" },
      { countryCode: "FR", status: "authorized", evidence: "user_declared" },
    ])
    expect(changes).toEqual([
      {
        type: "geography.target_confirmed",
        userId: USER_ID,
        targetVersionId: "target-1",
        version: 1,
        includeCount: 2,
        excludeCount: 1,
        arrangements: ["hybrid", "onsite", "remote"],
        remoteCountryCount: 2,
        workAuthorizationCount: 2,
      },
    ])
    expect(JSON.stringify(changes)).not.toMatch(/Lyon|Paris|city:/)
  })

  it("ignores client-supplied coordinates and names for catalog places", async () => {
    const { service } = setup()
    const result = await service.confirm(
      SUBJECT,
      withTarget({
        includes: [{ ...TARGET.includes[0], place: { placeId: "city:2996944", name: "Elsewhere", latitude: 0 } }],
      }),
    )
    expect(result).toMatchObject({ ok: false, error: "invalid_input" })
  })

  it("locates map points on the server and round-trips their identifier", async () => {
    const { service } = setup()
    const point = { id: POINT_ID, place: { latitude: 45.7712345, longitude: 4.8701234 }, radiusKm: 12.34, priority: "preferred", arrangements: ["onsite"] }
    const first = await service.confirm(SUBJECT, withTarget({ includes: [point] }))
    expect(first.ok && first.value.target.includes[0]).toMatchObject({
      radiusKm: 12.3,
      place: { placeId: "point:45.7712,4.8701", kind: "point", name: "Villeurbanne", countryCode: "FR" },
    })
    const second = await service.confirm(
      SUBJECT,
      withTarget({ includes: [{ ...point, radiusKm: 12.3, place: { placeId: "point:45.7712,4.8701" } }] }),
    )
    expect(second.ok && first.ok && second.value.id).toBe(first.ok && first.value.id)
  })

  it("records nothing when the same target is confirmed again", async () => {
    const { service, repository, changes } = setup()
    await service.confirm(SUBJECT, TARGET)
    const again = await service.confirm(SUBJECT, { ...TARGET, workArrangements: ["onsite", "hybrid", "remote"] })
    expect(again.ok && again.value.version).toBe(1)
    expect(repository.versions).toHaveLength(1)
    expect(changes).toHaveLength(1)
  })

  it("creates a new version for a changed target and gates on the latest", async () => {
    const { service } = setup()
    await service.confirm(SUBJECT, TARGET)
    const second = await service.confirm(SUBJECT, withTarget({ unknownSponsorship: "exclude" }))
    expect(second.ok && second.value.version).toBe(2)
    const gate = await service.getGate(USER_ID)
    expect(gate.ok && gate.value).toMatchObject({ state: "confirmed", targetVersionId: "target-2", version: 2 })
    expect((await service.getVersion(USER_ID, "target-1")).ok).toBe(true)
  })

  it("keeps each user's targets separate", async () => {
    const { service } = setup()
    await service.confirm(SUBJECT, TARGET)
    expect(await service.getStatus(OTHER_USER_ID)).toEqual({ ok: true, value: { state: "not_confirmed", current: null } })
    expect(await service.getVersion(OTHER_USER_ID, "target-1")).toEqual({ ok: true, value: null })
  })

  it("accepts a remote-only target without locations", async () => {
    const { service } = setup()
    const result = await service.confirm(
      SUBJECT,
      withTarget({ workArrangements: ["remote"], includes: [], excludes: [], relocation: { stance: "unknown", countries: [] } }),
    )
    expect(result.ok).toBe(true)
  })

  it.each([
    [{ workArrangements: [] }, { workArrangements: "arrangements_required" }],
    [{ workArrangements: ["office"] }, { "workArrangements.0": "invalid_value" }],
    [{ includes: [] }, { includes: "location_required" }],
    [{ remote: null }, { "remote.eligibleCountries": "remote_countries_required" }],
    [{ remote: { eligibleCountries: [] } }, { "remote.eligibleCountries": "remote_countries_required" }],
    [{ remote: { eligibleCountries: ["ZZ"] } }, { "remote.eligibleCountries.0": "unknown_country" }],
    [{ remote: { eligibleCountries: ["FRA"] } }, { "remote.eligibleCountries.0": "unknown_country" }],
    [{ relocation: { stance: "unwilling", countries: ["DE"] } }, { "relocation.countries": "relocation_countries_not_allowed" }],
    [
      { workAuthorizations: [{ countryCode: "FR", status: "authorized" }, { countryCode: "fr", status: "unknown" }] },
      { "workAuthorizations.1.countryCode": "duplicate_country" },
    ],
    [{ workAuthorizations: [{ countryCode: "FR", status: "citizen" }] }, { "workAuthorizations.0.status": "invalid_value" }],
    [{ unknownSponsorship: "maybe" }, { unknownSponsorship: "invalid_value" }],
  ])("reports blocking issues for %j", async (overrides, expected) => {
    expect(await issuesOf(withTarget(overrides))).toEqual(expected)
  })

  it("rejects a remote section when remote work is not accepted", async () => {
    expect(await issuesOf(withTarget({ workArrangements: ["onsite", "hybrid"] }))).toEqual({ remote: "remote_not_accepted" })
  })

  it("rejects a location arrangement that the target does not accept", async () => {
    expect(await issuesOf(withTarget({ workArrangements: ["onsite", "remote"] }))).toEqual({
      "includes.0.arrangements": "arrangement_not_accepted",
      "includes.1.arrangements": "arrangement_not_accepted",
    })
  })

  it.each([
    [{ ...TARGET.includes[1], radiusKm: 50 }, { "includes.0.radiusKm": "radius_not_allowed" }],
    [{ ...TARGET.includes[0], radiusKm: 0 }, { "includes.0.radiusKm": "radius_out_of_range" }],
    [{ ...TARGET.includes[0], radiusKm: 501 }, { "includes.0.radiusKm": "radius_out_of_range" }],
    [{ ...TARGET.includes[0], place: { latitude: 45, longitude: 4 }, radiusKm: null }, { "includes.0.radiusKm": "radius_required" }],
    [{ ...TARGET.includes[0], place: { latitude: 91, longitude: 4 } }, { "includes.0.place.latitude": "invalid_coordinates" }],
    [{ ...TARGET.includes[0], place: { latitude: 45 } }, { "includes.0.place": "invalid_coordinates" }],
    [{ ...TARGET.includes[0], place: { placeId: "city:1" } }, { "includes.0.place": "place_not_found" }],
    [{ ...TARGET.includes[0], place: { placeId: "point:95,4" } }, { "includes.0.place": "place_not_found" }],
    [{ ...TARGET.includes[0], place: {} }, { "includes.0.place": "required" }],
    [{ ...TARGET.includes[0], arrangements: [] }, { "includes.0.arrangements": "arrangements_required" }],
    [{ ...TARGET.includes[0], arrangements: ["remote"] }, { "includes.0.arrangements.0": "invalid_value" }],
    [{ ...TARGET.includes[0], priority: "urgent" }, { "includes.0.priority": "invalid_value" }],
    [{ ...TARGET.includes[0], id: "lyon" }, { "includes.0.id": "required" }],
  ])("validates included location %#", async (location, expected) => {
    expect(await issuesOf(withTarget({ includes: [location] }))).toEqual(expected)
  })

  it("rejects duplicate and conflicting locations", async () => {
    expect(await issuesOf(withTarget({ includes: [TARGET.includes[0], { ...TARGET.includes[0], id: GERMANY_ID }] }))).toEqual({
      "includes.1.place": "duplicate_location",
    })
    expect(
      await issuesOf(withTarget({ excludes: [{ id: PARIS_EXCLUSION_ID, place: { placeId: "city:2996944" }, radiusKm: 5 }] })),
    ).toEqual({ "excludes.0.place": "conflicting_location" })
    expect(
      await issuesOf(withTarget({ excludes: [{ ...TARGET.excludes[0], id: LYON_AREA_ID }] })),
    ).toEqual({ "excludes.0.id": "duplicate_location" })
  })

  it("rejects too many locations and unknown fields", async () => {
    const many = Array.from({ length: 21 }, (_, index) => ({
      ...TARGET.includes[1],
      id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    }))
    expect(await issuesOf(withTarget({ includes: many }))).toEqual({ includes: "too_many" })
    expect(await issuesOf(withTarget({ tenantId: OTHER_USER_ID }))).toEqual({ target: "invalid_value" })
    expect(await issuesOf(null)).toEqual({ target: "invalid_value" })
  })

  it("fails closed when the store is unavailable", async () => {
    expect(await setup({ failList: true }).service.getStatus(USER_ID)).toEqual({ ok: false, error: "geography_store_unavailable" })
    expect(await setup({ failList: true }).service.confirm(SUBJECT, TARGET)).toEqual({
      ok: false,
      error: "geography_store_unavailable",
    })
    const failedInsert = setup({ failInsert: true })
    expect(await failedInsert.service.confirm(SUBJECT, TARGET)).toEqual({ ok: false, error: "geography_store_unavailable" })
    expect(failedInsert.changes).toEqual([])
  })

  it("fails closed when place data is unavailable", async () => {
    const directory = { ...createFixtureDirectory(), resolve: async () => Promise.reject(new Error("down")) }
    const { service, repository, placeFailures } = setup({ directory })
    expect(await service.confirm(SUBJECT, TARGET)).toEqual({ ok: false, error: "place_data_unavailable" })
    expect(repository.versions).toEqual([])
    expect(placeFailures).toHaveLength(1)
  })

  it("keeps the confirmed version when the change sink fails", async () => {
    const { service, repository, failures } = setup({ failSink: true })
    const result = await service.confirm(SUBJECT, TARGET)
    expect(result.ok).toBe(true)
    expect(repository.versions).toHaveLength(1)
    expect(failures.map((change) => change.type)).toEqual(["geography.target_confirmed"])
  })
})
