import { describe, expect, it } from "vitest"
import type { CareerObjectivesContent, OpportunityRole } from "@/modules/targeting/@types"
import { evaluateCareerFit } from "@/modules/targeting/server/career-fit"

const OBJECTIVES: CareerObjectivesContent = {
  schemaVersion: 1,
  roles: [
    { id: "designer", title: "Product Designer", alternativeTitles: ["UX Designer"], seniority: ["mid", "senior"], priority: "preferred" },
    { id: "lead", title: "Design Lead", alternativeTitles: [], seniority: ["lead"], priority: "primary" },
  ],
  employmentTypes: ["full_time", "contract"],
  industries: ["Fintech"],
  skills: [],
  compensation: { currency: "EUR", period: "year", minimum: 60000, target: 75000, unpublished: "review" },
  exclusions: { keywords: ["Sales"], organizations: ["Acme Corp"], industries: ["Gambling"] },
}

const OPPORTUNITY: OpportunityRole = {
  title: "Senior Product Designer (Payments)",
  organization: "Northwind",
  industries: ["fintech"],
  seniority: "senior",
  employmentType: "full_time",
  compensation: { currency: "EUR", period: "year", minimum: 70000, maximum: 80000 },
}

function fit(overrides: Partial<OpportunityRole> = {}, objectives: Partial<CareerObjectivesContent> = {}) {
  return evaluateCareerFit({ ...OBJECTIVES, ...objectives }, { ...OPPORTUNITY, ...overrides })
}

describe("evaluateCareerFit", () => {
  it("is eligible when every known constraint is met", () => {
    expect(fit()).toEqual({
      ruleVersion: "career-fit.1",
      outcome: "eligible",
      reasons: ["title_match", "seniority_match", "employment_match", "industry_match", "compensation_meets_minimum"],
      reviewConditions: [],
      concerns: [],
      exclusions: [],
      matchedRoleIds: ["designer"],
      priority: "preferred",
    })
  })

  it("matches alternative titles regardless of case and accents", () => {
    expect(fit({ title: "ux désigner" }).matchedRoleIds).toEqual(["designer"])
    expect(fit({ title: "Lead UX designer" }).matchedRoleIds).toEqual(["designer"])
  })

  it.each([
    [{ organization: "ACME corp" }, "organization_excluded"],
    [{ title: "Sales Product Designer" }, "keyword_excluded"],
    [{ industries: ["gambling"] }, "industry_excluded"],
    [{ seniority: "junior" as const }, "seniority_mismatch"],
    [{ employmentType: "internship" as const }, "employment_mismatch"],
    [{ compensation: { currency: "EUR", period: "year" as const, minimum: 40000, maximum: 55000 } }, "compensation_below_minimum"],
  ])("excludes on a known incompatibility (%#)", (overrides, exclusion) => {
    const result = fit(overrides)
    expect(result.outcome).toBe("excluded")
    expect(result.exclusions).toContain(exclusion)
  })

  it("reviews an unmatched title instead of excluding it", () => {
    const result = fit({ title: "Brand Designer", seniority: "lead" })
    expect(result.outcome).toBe("review")
    expect(result.reviewConditions).toEqual(["title_unmatched"])
    expect(result.reasons).toContain("seniority_match")
  })

  it("treats unknown seniority and employment as concerns", () => {
    const result = fit({ seniority: null, employmentType: null })
    expect(result.outcome).toBe("eligible")
    expect(result.concerns).toEqual(["seniority_unknown", "employment_unknown"])
  })

  it("follows the unpublished pay rule", () => {
    expect(fit({ compensation: null }).reviewConditions).toEqual(["compensation_unpublished"])
    const excluded = fit(
      { compensation: { currency: "EUR", period: "year", minimum: null, maximum: null } },
      { compensation: { ...OBJECTIVES.compensation!, unpublished: "exclude" } },
    )
    expect(excluded.exclusions).toEqual(["compensation_unpublished"])
  })

  it("compares yearly and monthly pay but never converts currencies or hourly pay", () => {
    expect(fit({ compensation: { currency: "EUR", period: "month", minimum: null, maximum: 5500 } }).reasons).toContain(
      "compensation_meets_minimum",
    )
    expect(fit({ compensation: { currency: "EUR", period: "month", minimum: 4000, maximum: null } }).exclusions).toEqual([
      "compensation_below_minimum",
    ])
    expect(fit({ compensation: { currency: "USD", period: "year", minimum: 90000, maximum: null } }).reviewConditions).toEqual([
      "compensation_incomparable",
    ])
    expect(fit({ compensation: { currency: "EUR", period: "hour", minimum: 60, maximum: 80 } }).reviewConditions).toEqual([
      "compensation_incomparable",
    ])
  })

  it("flags pay under the target as a concern", () => {
    const result = fit({ compensation: { currency: "EUR", period: "year", minimum: 60000, maximum: 70000 } })
    expect(result.outcome).toBe("eligible")
    expect(result.concerns).toEqual(["compensation_below_target"])
  })

  it("ignores pay when no expectation is set", () => {
    const result = fit({ compensation: null }, { compensation: null })
    expect(result.outcome).toBe("eligible")
    expect(result.reasons).not.toContain("compensation_meets_minimum")
  })
})
