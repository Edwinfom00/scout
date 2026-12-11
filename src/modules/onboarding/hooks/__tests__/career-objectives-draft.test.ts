import { describe, expect, it } from "vitest"
import {
  addTerm,
  createRole,
  draftFromObjectives,
  hasRoleTitle,
  parseAmount,
  toCareerObjectivesInput,
  toggleSeniority,
} from "@/modules/onboarding/hooks/career-objectives-draft"

describe("parseAmount", () => {
  it.each([
    ["65000", 65000],
    ["65,000", 65000],
    ["65 000", 65000],
    ["65\u202f000,50", 65000.5],
    ["1.234.567,89", 1234567.89],
    ["42.50", 42.5],
    ["", null],
  ])("reads %s", (input, expected) => {
    expect(parseAmount(input)).toBe(expected)
  })

  it("refuses text that is not an amount", () => {
    expect(parseAmount("60k")).toBeNaN()
    expect(parseAmount("-5")).toBeNaN()
  })
})

describe("career objectives draft", () => {
  it("starts with full-time and the suggested currency, without pay", () => {
    const draft = draftFromObjectives(null, "XAF")
    expect(draft.employmentTypes).toEqual(["full_time"])
    expect(draft.compensationEnabled).toBe(false)
    expect(draft.compensation.currency).toBe("XAF")
  })

  it("sends pay only when it is enabled, with parsed amounts", () => {
    const draft = draftFromObjectives(null, "EUR")
    expect(toCareerObjectivesInput(draft).compensation).toBeNull()
    const enabled = { ...draft, compensationEnabled: true, compensation: { ...draft.compensation, minimum: "60 000", target: "" } }
    expect(toCareerObjectivesInput(enabled).compensation).toMatchObject({ currency: "EUR", minimum: 60000, target: null })
  })

  it("round-trips confirmed objectives", () => {
    const objectives = {
      schemaVersion: 1,
      roles: [{ id: "a", title: "Designer", alternativeTitles: ["UX"], seniority: ["senior" as const], priority: "primary" as const }],
      employmentTypes: ["contract" as const],
      industries: [],
      skills: ["Figma"],
      compensation: { currency: "EUR", period: "month" as const, minimum: 4000, target: null, unpublished: "exclude" as const },
      exclusions: { keywords: [], organizations: ["Acme"], industries: [] },
    }
    const input = toCareerObjectivesInput(draftFromObjectives(objectives, "USD"))
    expect(input).toEqual({ ...objectives, schemaVersion: undefined, compensation: objectives.compensation } as never)
  })

  it("keeps levels in catalog order and refuses duplicate terms and titles", () => {
    expect(toggleSeniority(["senior"], "junior")).toEqual(["junior", "senior"])
    expect(addTerm(["Fintech"], "fintech", 5)).toEqual(["Fintech"])
    expect(hasRoleTitle({ ...draftFromObjectives(null, "EUR"), roles: [createRole("a", "Product Designer")] }, "product  designer")).toBe(true)
  })
})
