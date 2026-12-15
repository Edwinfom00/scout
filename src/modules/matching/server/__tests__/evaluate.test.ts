import { describe, expect, it } from "vitest"
import type { FeedbackRecord } from "@/modules/matching/@types"
import { evaluateOpportunity, needsSemanticReview } from "@/modules/matching/server/evaluate"
import { deriveFeedbackSignals, stateFromFeedback } from "@/modules/matching/server/feedback-signals"
import { groundAnalysis } from "@/modules/matching/server/match-assist"
import { experienceMonths, inputFingerprint } from "@/modules/matching/server/match-inputs"
import { provenanceLabel, toOpportunityCard } from "@/modules/matching/server/opportunity-card"
import { labelLocation } from "@/modules/opportunity-index/server/__tests__/fixtures"
import { NOW, matchProfile, objectivesRecord, profileRecord, geographyRecord, published } from "@/modules/matching/server/__tests__/fixtures"
import { buildMatchProfile } from "@/modules/matching/server/match-inputs"

const profile = matchProfile()

describe("evaluateOpportunity", () => {
  it("scores a strong match with explainable components and evidence", async () => {
    const opportunity = await published({ compensation: { minimum: 70000, maximum: 82000, currency: "EUR", period: "year", summary: null } })
    const evaluation = evaluateOpportunity(profile, opportunity, [], NOW)
    expect(evaluation.outcome).toBe("eligible")
    expect(evaluation.score).toBeGreaterThanOrEqual(80)
    expect(evaluation.components.role.score).toBeGreaterThanOrEqual(0.85)
    expect(evaluation.components.compensation).toMatchObject({ score: 1, basis: "meets_target" })
    expect(evaluation.positives.map((signal) => signal.code)).toEqual(expect.arrayContaining(["title_match", "matched_location", "work_authorized", "skill_match"]))
    expect(evaluation.evidence.find((item) => item.label === "Figma")?.excerpt).toContain("Figma")
    expect(evaluation.careerFit.ruleVersion).toBe("career-fit.1")
    expect(evaluation.locationFit.ruleVersion).toBe("geography-fit.1")
  })

  it("excludes a hard mismatch and says why", async () => {
    const opportunity = await published({ organization: "Acme Corp" })
    const evaluation = evaluateOpportunity(profile, opportunity, [], NOW)
    expect(evaluation.outcome).toBe("excluded")
    expect(evaluation.mismatches.map((signal) => signal.code)).toContain("organization_excluded")
  })

  it("excludes a location outside the target and a sponsorship refusal", async () => {
    const berlin = await published({ locations: [labelLocation("Berlin, Germany")] })
    const evaluation = evaluateOpportunity(profile, berlin, [], NOW)
    expect(evaluation.outcome).toBe("excluded")
    expect(evaluation.components.location.score).toBe(0)
  })

  it("puts a remote role in an eligible country through and flags unknown sponsorship for review", async () => {
    const remote = await published({
      workplaceText: null,
      locations: [labelLocation("Remote - Germany")],
      descriptionHtml: "<h3>Requirements</h3><ul><li>Figma</li><li>Prototyping</li></ul>",
    })
    const evaluation = evaluateOpportunity(profile, remote, [], NOW)
    expect(evaluation.locationFit.reasons).toContain("remote_country_eligible")
    expect(evaluation.outcome).toBe("review")
    expect(evaluation.reviewConditions.map((signal) => signal.code)).toContain("sponsorship_unknown")
  })

  it("lists missing required skills and keeps unknown components out of the score", async () => {
    const opportunity = await published({
      descriptionHtml: "<h3>Requirements</h3><ul><li>Figma</li><li>Kubernetes and Terraform</li></ul>",
      title: "Product Designer",
    })
    const evaluation = evaluateOpportunity(profile, opportunity, [], NOW)
    expect(evaluation.missingRequirements).toEqual(expect.arrayContaining(["Kubernetes", "Terraform"]))
    expect(evaluation.components.experience.score).toBeNull()
    expect(evaluation.confidence).toBeLessThan(1)
  })

  it("flags a language the profile does not confirm instead of excluding", async () => {
    const opportunity = await published({ descriptionHtml: "<h3>Requirements</h3><ul><li>Fluent German is required</li><li>Figma</li></ul>" })
    const evaluation = evaluateOpportunity(profile, opportunity, [], NOW)
    expect(evaluation.outcome).toBe("review")
    expect(evaluation.reviewConditions).toContainEqual({ code: "language_requirement_unconfirmed", detail: "German" })
  })

  it("is deterministic for the same inputs", async () => {
    const opportunity = await published()
    expect(evaluateOpportunity(profile, opportunity, [], NOW)).toEqual(evaluateOpportunity(profile, opportunity, [], NOW))
  })

  it("applies a learned organization signal visibly and reversibly", async () => {
    const opportunity = await published()
    const signal = { code: "feedback_organization_declined" as const, key: "northwind", adjustment: -10, feedbackIds: ["f1", "f2"] }
    const base = evaluateOpportunity(profile, opportunity, [], NOW)
    const adjusted = evaluateOpportunity(profile, opportunity, [signal], NOW)
    expect(adjusted.score).toBe(base.score - 10)
    expect(adjusted.concerns).toContainEqual({ code: "feedback_organization_declined", detail: "northwind" })
  })

  it("uses semantic analysis only to raise role relevance and shows its evidence", async () => {
    const opportunity = await published({ title: "Experience Architect" })
    const base = evaluateOpportunity(profile, opportunity, [], NOW)
    expect(base.careerFit.reviewConditions).toContain("title_unmatched")
    const semantic = { roleRelevance: 0.9, transferableSkills: ["Figma"], concerns: [], quotes: ["Own the end-to-end design of our merchant onboarding flows"], promptVersion: "match-analysis.1", modelKey: "m" }
    const enriched = evaluateOpportunity(profile, opportunity, [], NOW, semantic)
    expect(enriched.components.role).toMatchObject({ score: 0.81, basis: "semantic_role_relevance" })
    expect(enriched.outcome).toBe(base.outcome)
    expect(enriched.evidence.some((item) => item.kind === "semantic")).toBe(true)
  })
})

describe("needsSemanticReview", () => {
  it("selects only ambiguous, non-excluded candidates with skill overlap", async () => {
    const ambiguous = evaluateOpportunity(profile, await published({ title: "Experience Architect" }), [], NOW)
    const clear = evaluateOpportunity(profile, await published(), [], NOW)
    const excluded = evaluateOpportunity(profile, await published({ title: "Experience Architect", organization: "Acme Corp" }), [], NOW)
    expect(needsSemanticReview(ambiguous)).toBe(true)
    expect(needsSemanticReview(clear)).toBe(false)
    expect(needsSemanticReview(excluded)).toBe(false)
  })
})

describe("match inputs", () => {
  it("merges overlapping experience intervals", () => {
    expect(
      experienceMonths(
        [
          { startMonth: "2020-01", endMonth: "2020-12", current: false },
          { startMonth: "2020-06", endMonth: "2021-05", current: false },
        ] as never,
        NOW,
      ),
    ).toBe(17)
  })

  it("changes the fingerprint when preferences or learned signals change", () => {
    const base = inputFingerprint(profile, [])
    const changed = buildMatchProfile(profileRecord(), { ...objectivesRecord(), contentHash: "d".repeat(64) }, geographyRecord(), NOW)
    expect(inputFingerprint(changed, [])).not.toBe(base)
    expect(inputFingerprint(profile, [{ code: "feedback_organization_declined", key: "x", adjustment: -10, feedbackIds: [] }])).not.toBe(base)
    expect(inputFingerprint(matchProfile(), [])).toBe(base)
  })
})

function feedback(overrides: Partial<FeedbackRecord>): FeedbackRecord {
  return {
    id: "f",
    userId: "u",
    opportunityId: "o1",
    kind: "dismissed",
    opportunityVersion: 1,
    organizationKey: "northwind",
    countryCodes: ["FR"],
    evaluationVersion: null,
    score: null,
    createdAt: NOW,
    retractedAt: null,
    ...overrides,
  }
}

describe("feedback learning", () => {
  it("never learns from a single dismissal", () => {
    expect(deriveFeedbackSignals([feedback({})])).toEqual([])
  })

  it("learns an organization signal from consistent feedback on different opportunities", () => {
    const signals = deriveFeedbackSignals([feedback({ id: "f1" }), feedback({ id: "f2", opportunityId: "o2", kind: "not_relevant" })])
    expect(signals).toEqual([{ code: "feedback_organization_declined", key: "northwind", adjustment: -10, feedbackIds: ["f1", "f2"] }])
  })

  it("drops a signal when its feedback is retracted or contradicted", () => {
    expect(deriveFeedbackSignals([feedback({ id: "f1" }), feedback({ id: "f2", opportunityId: "o2", retractedAt: NOW })])).toEqual([])
    expect(
      deriveFeedbackSignals([feedback({ id: "f1" }), feedback({ id: "f2", opportunityId: "o2" }), feedback({ id: "f3", opportunityId: "o3", kind: "saved" })]),
    ).toEqual([])
  })

  it("learns a location signal from repeated wrong-location feedback", () => {
    const signals = deriveFeedbackSignals([
      feedback({ id: "f1", kind: "wrong_location", countryCodes: ["DE"] }),
      feedback({ id: "f2", opportunityId: "o2", kind: "wrong_location", countryCodes: ["DE"] }),
    ])
    expect(signals).toEqual([{ code: "feedback_location_declined", key: "DE", adjustment: -8, feedbackIds: ["f1", "f2"] }])
  })

  it("derives the opportunity state from the latest active feedback", () => {
    expect(stateFromFeedback([feedback({ kind: "saved" })]).state).toBe("saved")
    expect(stateFromFeedback([feedback({ kind: "saved" }), feedback({ kind: "dismissed", opportunityVersion: 3, createdAt: new Date(NOW.getTime() + 1) })])).toEqual({
      state: "dismissed",
      interested: false,
      dismissedVersion: 3,
    })
    expect(stateFromFeedback([feedback({ kind: "already_applied" }), feedback({ kind: "dismissed", createdAt: new Date(NOW.getTime() + 1) })]).state).toBe("applied")
    expect(stateFromFeedback([feedback({ kind: "dismissed", retractedAt: NOW })]).state).toBe("new")
  })
})

describe("semantic grounding", () => {
  const input = { targets: ["Product Designer"], skills: ["Figma", "User research"], title: "Experience Architect", posting: "You will run user research sessions with merchants every week." }

  it("keeps only own skills and exact quotes", () => {
    const analysis = groundAnalysis(
      { roleRelevance: 0.8, transferableSkills: ["figma", "Kubernetes"], concerns: ["Mostly research"], quotes: ["run user research sessions with merchants", "invented quote that is long"] },
      input,
      "m",
    )
    expect(analysis).toMatchObject({ roleRelevance: 0.8, transferableSkills: ["Figma"], quotes: ["run user research sessions with merchants"] })
  })

  it("caps relevance without supporting quotes and rejects invalid output", () => {
    expect(groundAnalysis({ roleRelevance: 0.95, transferableSkills: [], concerns: [], quotes: [] }, input, "m")?.roleRelevance).toBe(0.5)
    expect(groundAnalysis({ roleRelevance: 4 }, input, "m")).toBeNull()
  })
})

describe("opportunity card", () => {
  it("projects a feed card with provenance labels, reasons, and concerns", async () => {
    const opportunity = await published()
    const evaluation = evaluateOpportunity(profile, opportunity, [], NOW)
    const card = toOpportunityCard(
      opportunity,
      {
        userId: "u",
        opportunityId: opportunity.opportunityId,
        opportunityVersion: 1,
        facets: { title: "", organization: "", organizationKey: "", workplaceMode: "hybrid", countryCodes: [], publishedAt: null },
        inputFingerprint: "x",
        evaluation,
        outcome: evaluation.outcome,
        score: evaluation.score,
        runId: null,
        firstMatchedAt: NOW,
        evaluatedAt: NOW,
      },
      null,
    )
    expect(card).toMatchObject({ title: "Senior Product Designer", organization: "Northwind GmbH", state: "new", isNew: true, places: ["Paris, France"] })
    expect(card.provenance[0]).toMatchObject({ channel: "public_ats", provider: "greenhouse", label: "Northwind GmbH careers via Greenhouse" })
    expect(card.match.topReasons[0].code).toBe("title_match")
    expect(card.excerpt?.length).toBeLessThanOrEqual(281)
  })

  it("labels connector and user-supplied provenance distinctly", () => {
    expect(provenanceLabel({ channel: "user_connector", provider: "linkedin", boardToken: null, private: true }, "X")).toBe("From your LinkedIn connection")
    expect(provenanceLabel({ channel: "user_supplied", provider: "url", boardToken: null, private: true }, "X")).toBe("Added by you")
  })
})

describe("cross-language matching", () => {
  function frenchFullStackProfile() {
    const inputs = {
      profile: profileRecord(),
      objectives: objectivesRecord(undefined, {
        roles: [{ id: "fullstack", title: "Développeur full-stack", alternativeTitles: [], seniority: ["mid", "senior"], priority: "primary" }],
      }),
      geography: geographyRecord(),
    }
    return buildMatchProfile(inputs.profile, inputs.objectives, inputs.geography, NOW)
  }

  it("treats an English engineer title as covering a French developer role", async () => {
    const opportunity = await published({ title: "Full-Stack Engineer (Backend Leaning)" })
    const evaluation = evaluateOpportunity(frenchFullStackProfile(), opportunity, [], NOW)
    expect(evaluation.careerFit.reasons).toContain("title_match")
    expect(evaluation.careerFit.reviewConditions).not.toContain("title_unmatched")
    expect(evaluation.careerFit.matchedRoleIds).toEqual(["fullstack"])
  })

  it("keeps an unrelated title unmatched", async () => {
    const opportunity = await published({ title: "Enterprise Account Executive" })
    const evaluation = evaluateOpportunity(frenchFullStackProfile(), opportunity, [], NOW)
    expect(evaluation.careerFit.reviewConditions).toContain("title_unmatched")
  })

  it("recognizes profile languages written in another language", async () => {
    const opportunity = await published()
    const requiring = { ...opportunity, facts: { ...opportunity.facts, languages: ["English", "German"] } }
    const evaluation = evaluateOpportunity({ ...profile, languages: ["Englisch", "Deutsch"] }, requiring, [], NOW)
    expect(evaluation.reviewConditions.map((signal) => signal.code)).not.toContain("language_requirement_unconfirmed")
  })
})
