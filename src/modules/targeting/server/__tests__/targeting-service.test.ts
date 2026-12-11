import { describe, expect, it } from "vitest"
import type {
  CareerObjectivesVersionRecord,
  CurrencyRecord,
  NewCareerObjectivesVersion,
  TargetingChange,
} from "@/modules/targeting/@types"
import type { CareerObjectivesRepository } from "@/modules/targeting/server/objectives-repository"
import { createTargetingService } from "@/modules/targeting/server/targeting-service"

const USER_ID = "00000000-0000-4000-8000-000000000001"
const OTHER_USER_ID = "00000000-0000-4000-8000-000000000002"
const SUBJECT = { userId: USER_ID, sessionId: "00000000-0000-4000-8000-0000000000aa" }
const NOW = new Date("2026-12-11T12:00:00.000Z")
const DESIGNER_ID = "6f1c2d3e-4b5a-4c6d-8e7f-8091a2b3c4d5"
const RESEARCHER_ID = "7a1c2d3e-4b5a-4c6d-8e7f-8091a2b3c4d6"

function createMemoryRepository(options: { failList?: boolean; failInsert?: boolean } = {}) {
  const versions: CareerObjectivesVersionRecord[] = []
  const repository: CareerObjectivesRepository = {
    async listVersions(userId) {
      if (options.failList) throw new Error("down")
      return versions.filter((version) => version.userId === userId)
    },
    async insertVersion(version: NewCareerObjectivesVersion) {
      if (options.failInsert) throw new Error("down")
      const record = { ...version, id: `objectives-${versions.length + 1}`, sequence: versions.length + 1, createdAt: NOW }
      versions.push(record)
      return record
    },
  }
  return { ...repository, versions }
}

const CURRENCIES: CurrencyRecord[] = [
  { code: "EUR", name: "Euro", minorUnits: 2, countryCodes: ["DE", "FR"] },
  { code: "XAF", name: "CFA Franc BEAC", minorUnits: 0, countryCodes: ["CM"] },
]

function setup(
  options: Parameters<typeof createMemoryRepository>[0] & { failSink?: boolean; failCurrencies?: boolean } = {},
) {
  const repository = createMemoryRepository(options)
  const currencyFailures: unknown[] = []
  const changes: TargetingChange[] = []
  const failures: TargetingChange[] = []
  const service = createTargetingService({
    repository,
    currencies: {
      async list() {
        if (options.failCurrencies) throw new Error("down")
        return CURRENCIES
      },
    },
    onCurrencyDataFailure: (error) => currencyFailures.push(error),
    onChange: (change) => {
      if (options.failSink) throw new Error("sink down")
      changes.push(change)
    },
    onChangeFailure: (change) => failures.push(change),
  })
  return { service, repository, changes, failures, currencyFailures }
}

const OBJECTIVES = {
  roles: [
    {
      id: DESIGNER_ID,
      title: "  Product   Designer ",
      alternativeTitles: ["UX Designer", "ux designer", "Interaction Designer"],
      seniority: ["senior", "mid", "senior"],
      priority: "primary",
    },
    { id: RESEARCHER_ID, title: "UX Researcher", alternativeTitles: [], seniority: ["senior"], priority: "acceptable" },
  ],
  employmentTypes: ["contract", "full_time"],
  industries: ["Fintech", "fintech", "Health"],
  skills: ["Figma"],
  compensation: { currency: "eur", period: "year", minimum: 65000, target: 75000.456, unpublished: "review" },
  exclusions: { keywords: ["Sales"], organizations: ["Acme Corp"], industries: ["Gambling"] },
}

function withObjectives(overrides: Record<string, unknown>) {
  return { ...OBJECTIVES, ...overrides }
}

async function issuesOf(input: unknown) {
  const { service } = setup()
  const result = await service.confirm(SUBJECT, input)
  if (result.ok || result.error !== "invalid_input") throw new Error("expected invalid input")
  return result.issues
}

describe("targeting service", () => {
  it("normalizes and records the first version", async () => {
    const { service, changes } = setup()
    const result = await service.confirm(SUBJECT, OBJECTIVES)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const objectives = result.value.objectives
    expect(result.value.version).toBe(1)
    expect(result.value.contentHash).toMatch(/^[0-9a-f]{64}$/)
    expect(objectives.schemaVersion).toBe(1)
    expect(objectives.roles[0]).toMatchObject({
      title: "Product Designer",
      alternativeTitles: ["UX Designer", "Interaction Designer"],
      seniority: ["mid", "senior"],
    })
    expect(objectives.employmentTypes).toEqual(["full_time", "contract"])
    expect(objectives.industries).toEqual(["Fintech", "Health"])
    expect(objectives.compensation).toEqual({
      currency: "EUR",
      period: "year",
      minimum: 65000,
      target: 75000.46,
      unpublished: "review",
    })
    expect(changes).toEqual([
      expect.objectContaining({
        type: "targeting.objectives_confirmed",
        version: 1,
        roleCount: 2,
        hasCompensation: true,
        exclusionCount: 3,
      }),
    ])
    expect(JSON.stringify(changes)).not.toMatch(/Designer|Acme|Fintech/)
  })

  it("records nothing when the content is unchanged", async () => {
    const { service, repository } = setup()
    await service.confirm(SUBJECT, OBJECTIVES)
    const again = await service.confirm(SUBJECT, withObjectives({ industries: ["Health", "Fintech"].reverse() }))
    expect(again.ok && again.value.version).toBe(1)
    expect(repository.versions).toHaveLength(1)
  })

  it("records a new version on change and moves the gate", async () => {
    const { service } = setup()
    await service.confirm(SUBJECT, OBJECTIVES)
    const second = await service.confirm(SUBJECT, withObjectives({ compensation: null }))
    expect(second.ok && second.value.version).toBe(2)
    const gate = await service.getGate(USER_ID)
    expect(gate).toEqual({
      ok: true,
      value: { state: "confirmed", objectivesVersionId: "objectives-2", version: 2, contentHash: expect.any(String) },
    })
  })

  it("keeps users apart", async () => {
    const { service } = setup()
    await service.confirm(SUBJECT, OBJECTIVES)
    expect(await service.getStatus(OTHER_USER_ID)).toEqual({ ok: true, value: { state: "not_confirmed", current: null } })
    expect(await service.getVersion(OTHER_USER_ID, "objectives-1")).toEqual({ ok: true, value: null })
  })

  it.each([
    [withObjectives({ roles: [] }), "roles", "roles_required"],
    [withObjectives({ employmentTypes: [] }), "employmentTypes", "employment_required"],
    [
      withObjectives({ roles: [{ ...OBJECTIVES.roles[0], seniority: [] }] }),
      "roles.0.seniority",
      "seniority_required",
    ],
    [withObjectives({ roles: [{ ...OBJECTIVES.roles[0], title: "   " }] }), "roles.0.title", "required"],
    [withObjectives({ roles: [{ ...OBJECTIVES.roles[0], title: "x".repeat(81) }] }), "roles.0.title", "too_long"],
    [
      withObjectives({ roles: [OBJECTIVES.roles[0], { ...OBJECTIVES.roles[1], title: "product designer" }] }),
      "roles.1.title",
      "duplicate_role",
    ],
    [
      withObjectives({ exclusions: { ...OBJECTIVES.exclusions, industries: ["FINTECH"] } }),
      "exclusions.industries.0",
      "conflicting_term",
    ],
    [
      withObjectives({ exclusions: { ...OBJECTIVES.exclusions, keywords: ["designer"] } }),
      "exclusions.keywords.0",
      "conflicting_term",
    ],
    [withObjectives({ compensation: { ...OBJECTIVES.compensation, currency: "EURO" } }), "compensation.currency", "unknown_currency"],
    [withObjectives({ compensation: { ...OBJECTIVES.compensation, minimum: 0 } }), "compensation.minimum", "amount_out_of_range"],
    [withObjectives({ compensation: { ...OBJECTIVES.compensation, target: 1000 } }), "compensation.target", "range_inverted"],
    [withObjectives({ skills: Array.from({ length: 31 }, (_, index) => `skill ${index}`) }), "skills", "too_many"],
    [withObjectives({ employmentTypes: ["gig"] }), "employmentTypes.0", "invalid_value"],
  ])("refuses invalid objectives with a stable code (%#)", async (input, path, code) => {
    expect((await issuesOf(input))[path]).toBe(code)
  })

  it("checks the currency against the stored currency list without converting it", async () => {
    expect(await issuesOf(withObjectives({ compensation: { ...OBJECTIVES.compensation, currency: "usd" } }))).toEqual({
      "compensation.currency": "unknown_currency",
    })
    const { service } = setup()
    const result = await service.confirm(SUBJECT, withObjectives({ compensation: { ...OBJECTIVES.compensation, currency: "xaf" } }))
    expect(result.ok && result.value.objectives.compensation).toMatchObject({ currency: "XAF", minimum: 65000 })
  })

  it("reports unavailable currency data without saving and skips the check without pay", async () => {
    const failing = setup({ failCurrencies: true })
    expect(await failing.service.confirm(SUBJECT, OBJECTIVES)).toEqual({ ok: false, error: "currency_data_unavailable" })
    expect(failing.repository.versions).toHaveLength(0)
    expect(failing.currencyFailures).toHaveLength(1)
    expect((await failing.service.confirm(SUBJECT, withObjectives({ compensation: null }))).ok).toBe(true)
  })

  it("refuses unknown fields", async () => {
    expect(await issuesOf(withObjectives({ workMode: "remote" }))).toEqual({ objectives: "invalid_value" })
  })

  it("reports an unavailable store without saving", async () => {
    expect(await setup({ failList: true }).service.confirm(SUBJECT, OBJECTIVES)).toEqual({
      ok: false,
      error: "targeting_store_unavailable",
    })
    expect(await setup({ failInsert: true }).service.confirm(SUBJECT, OBJECTIVES)).toEqual({
      ok: false,
      error: "targeting_store_unavailable",
    })
  })

  it("still saves when the change sink fails", async () => {
    const { service, failures } = setup({ failSink: true })
    const result = await service.confirm(SUBJECT, OBJECTIVES)
    expect(result.ok).toBe(true)
    expect(failures).toHaveLength(1)
  })
})
