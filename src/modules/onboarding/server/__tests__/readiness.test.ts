import { describe, expect, it } from "vitest"
import type { ReadinessInput } from "@/modules/onboarding/@types"
import { READINESS_GATES } from "@/modules/onboarding/constants/readiness"
import { evaluateReadiness, readinessFingerprint } from "@/modules/onboarding/server/readiness"

const READY: ReadinessInput = {
  journeyVersion: "1",
  records: {
    notice: "acknowledged",
    aiConsent: "granted",
    persona: "confirmed",
    profile: "confirmed",
    validatedCv: "approved",
    geography: "confirmed",
    careerObjectives: "confirmed",
    toolConnections: "decided",
    autonomyBoundaries: "policy_approved",
    agreement: "accepted",
  },
  modeSelected: true,
  agentState: "provisioned",
  references: {
    base_notice: "0.1.0-draft:notice-hash",
    ai_consent: "ai-decision-1",
    persona: "persona-version-1",
    professional_profile: "profile-version-1",
    validated_cv: "resume-version-1:resume-hash",
    geography: "geography-version-1",
    career_objectives: "objectives-version-1",
    delegation_mode: "mode-1:discovery",
    delegation_policy: "policy-version-1:policy-hash",
    agreement: "0.1.0-draft:agreement-hash",
  },
}

function withRecords(records: Partial<ReadinessInput["records"]>): ReadinessInput {
  return { ...READY, records: { ...READY.records, ...records } }
}

describe("evaluateReadiness", () => {
  it("is ready when every gate is proven, with a fingerprint over the evidence", () => {
    const decision = evaluateReadiness(READY)
    expect(decision.status).toBe("ready")
    expect(decision.reasons).toEqual([])
    expect(decision.fingerprint).toMatch(/^[0-9a-f]{64}$/)
    expect(decision.gates.map((gate) => gate.gate)).toEqual([...READINESS_GATES])
    expect(decision.gates.every((gate) => gate.passed)).toBe(true)
    expect(decision.references.map((reference) => reference.gate)).toEqual([
      "base_notice",
      "ai_consent",
      "persona",
      "professional_profile",
      "validated_cv",
      "geography",
      "career_objectives",
      "delegation_mode",
      "delegation_policy",
      "agreement",
    ])
  })

  it("gives the same decision and fingerprint for the same inputs", () => {
    expect(evaluateReadiness(structuredClone(READY))).toEqual(evaluateReadiness(READY))
  })

  it("changes the fingerprint when any proof changes", () => {
    const changed = evaluateReadiness({ ...READY, references: { ...READY.references, agreement: "0.2.0:other" } })
    expect(changed.status).toBe("ready")
    expect(changed.fingerprint).not.toBe(evaluateReadiness(READY).fingerprint)
  })

  it.each([
    [{ notice: "not_acknowledged" }, "notice_not_acknowledged", "account_and_notices"],
    [{ notice: "reacknowledgement_required" }, "notice_not_acknowledged", "account_and_notices"],
    [{ aiConsent: "not_decided" }, "ai_consent_not_decided", "ai_consent"],
    [{ aiConsent: "redecision_required" }, "ai_consent_not_decided", "ai_consent"],
    [{ aiConsent: "declined" }, "ai_consent_declined", "ai_consent"],
    [{ persona: "not_confirmed" }, "persona_not_confirmed", "persona"],
    [{ profile: "not_confirmed" }, "profile_not_confirmed", "professional_knowledge"],
    [{ validatedCv: "not_approved" }, "cv_not_approved", "validated_cv"],
    [{ validatedCv: "invalidated" }, "cv_invalidated", "validated_cv"],
    [{ geography: "not_confirmed" }, "geography_not_confirmed", "geography"],
    [{ careerObjectives: "not_confirmed" }, "objectives_not_confirmed", "career_objectives"],
    [{ toolConnections: "in_progress" }, "connections_not_decided", "tool_connections"],
    [{ autonomyBoundaries: "boundaries_set" }, "policy_not_approved", "autonomy_boundaries"],
    [{ autonomyBoundaries: "policy_invalidated" }, "policy_outdated", "autonomy_boundaries"],
    [{ agreement: "not_accepted" }, "agreement_not_accepted", "agreement"],
    [{ agreement: "unavailable" }, "agreement_unavailable", "agreement"],
    [{ agreement: "reconsent_required" }, "agreement_reconsent_required", "agreement"],
  ] as const)("denies %o with %s and points to %s", (records, reason, stage) => {
    const decision = evaluateReadiness(withRecords(records))
    expect(decision.status).toBe("not_ready")
    expect(decision.fingerprint).toBeNull()
    expect(decision.reasons).toEqual([reason])
    expect(decision.gates.find((gate) => gate.reason === reason)?.stage).toBe(stage)
  })

  it("denies a declined AI processing consent although its stage is complete", () => {
    const decision = evaluateReadiness(withRecords({ aiConsent: "declined" }))
    expect(decision.status).toBe("not_ready")
    expect(decision.gates.find((gate) => gate.gate === "ai_consent")).toEqual({
      gate: "ai_consent",
      passed: false,
      reason: "ai_consent_declined",
      stage: "ai_consent",
    })
  })

  it("denies without a selected mode", () => {
    expect(evaluateReadiness({ ...READY, modeSelected: false }).reasons).toEqual(["mode_not_selected"])
  })

  it("denies a gate whose state passes but whose proof is missing", () => {
    const references = { ...READY.references, agreement: undefined }
    expect(evaluateReadiness({ ...READY, references }).reasons).toEqual(["agreement_not_accepted"])
  })

  it("needs no proof for tool connections, which are optional", () => {
    expect(evaluateReadiness(READY).gates.find((gate) => gate.gate === "tool_connections")?.passed).toBe(true)
  })

  it.each(["not_provisioned", "provisioned", "ready"] as const)("accepts an agent that is %s", (agentState) => {
    expect(evaluateReadiness({ ...READY, agentState }).status).toBe("ready")
  })

  it.each(["paused", "suspended", "deleting", "deleted"] as const)("denies an agent that is %s", (agentState) => {
    expect(evaluateReadiness({ ...READY, agentState }).reasons).toEqual(["agent_unavailable"])
  })

  it("reports every missing gate, in journey order", () => {
    const decision = evaluateReadiness({
      ...READY,
      records: { ...READY.records, notice: "not_acknowledged", agreement: "not_accepted" },
      modeSelected: false,
    })
    expect(decision.reasons).toEqual(["notice_not_acknowledged", "mode_not_selected", "agreement_not_accepted"])
  })
})

describe("readinessFingerprint", () => {
  it("depends on the journey version", () => {
    const references = [{ gate: "agreement", reference: "v1:hash" }]
    expect(readinessFingerprint("1", references)).not.toBe(readinessFingerprint("2", references))
  })
})
