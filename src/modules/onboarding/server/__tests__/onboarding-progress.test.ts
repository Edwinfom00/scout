import { describe, expect, it } from "vitest"
import type { OnboardingRecordStates } from "@/modules/onboarding/@types"
import { ONBOARDING_STAGE_KEYS } from "@/modules/onboarding/constants/journey"
import {
  deriveOnboardingProgress,
  isStageUnlocked,
  toAgreementState,
  toAiConsentState,
  toBaseNoticeState,
} from "@/modules/onboarding/server/onboarding-progress"

const FRESH: OnboardingRecordStates = {
  notice: "not_acknowledged",
  aiConsent: "not_decided",
  persona: "not_confirmed",
  profile: "not_confirmed",
  validatedCv: "not_approved",
  geography: "not_confirmed",
  careerObjectives: "not_confirmed",
  toolConnections: "not_decided",
  autonomyBoundaries: "not_started",
  agreement: "unavailable",
  activation: "not_activated",
}

const THROUGH_PROFILE = {
  ...FRESH,
  notice: "acknowledged",
  aiConsent: "granted",
  persona: "confirmed",
  profile: "confirmed",
} as const

describe("toBaseNoticeState", () => {
  it.each([
    ["accepted", "acknowledged"],
    ["reconsent_required", "reacknowledgement_required"],
    ["not_accepted", "not_acknowledged"],
    ["withdrawn", "not_acknowledged"],
    ["document_unavailable", "not_acknowledged"],
    ["record_mismatch", "not_acknowledged"],
  ] as const)("maps %s to %s", (consentState, expected) => {
    expect(toBaseNoticeState(consentState)).toBe(expected)
  })
})

describe("toAiConsentState", () => {
  it.each([
    ["granted", "granted"],
    ["declined", "declined"],
    ["redecision_required", "redecision_required"],
    ["not_decided", "not_decided"],
    ["notice_unavailable", "not_decided"],
    ["record_mismatch", "not_decided"],
  ] as const)("maps %s to %s", (consentState, expected) => {
    expect(toAiConsentState(consentState)).toBe(expected)
  })
})

describe("toAgreementState", () => {
  it.each([
    ["accepted", "accepted"],
    ["reconsent_required", "reconsent_required"],
    ["not_accepted", "not_accepted"],
    ["withdrawn", "not_accepted"],
    ["record_mismatch", "not_accepted"],
    ["document_unavailable", "unavailable"],
  ] as const)("maps %s to %s", (consentState, expected) => {
    expect(toAgreementState(consentState)).toBe(expected)
  })
})

describe("deriveOnboardingProgress", () => {
  it("lists every stage of the journey in order", () => {
    const progress = deriveOnboardingProgress(FRESH)
    expect(progress.stages.map((stage) => stage.key)).toEqual([...ONBOARDING_STAGE_KEYS])
    expect(progress.journeyVersion).toBe("1")
  })

  it("starts at the first stage until the notice is acknowledged", () => {
    const progress = deriveOnboardingProgress(FRESH)
    expect(progress.currentStage).toBe("account_and_notices")
    expect(progress.stages[0]).toEqual({
      key: "account_and_notices",
      state: "not_started",
      available: true,
    })
  })

  it("moves to AI consent once the notice is acknowledged", () => {
    const progress = deriveOnboardingProgress({ ...FRESH, notice: "acknowledged" })
    expect(progress.stages[0].state).toBe("completed")
    expect(progress.stages[1]).toEqual({ key: "ai_consent", state: "not_started", available: true })
    expect(progress.currentStage).toBe("ai_consent")
  })

  it("invalidates the first stage when a new notice version needs acknowledgement", () => {
    const progress = deriveOnboardingProgress({
      ...FRESH,
      notice: "reacknowledgement_required",
      aiConsent: "granted",
    })
    expect(progress.stages[0].state).toBe("invalidated")
    expect(progress.currentStage).toBe("account_and_notices")
  })

  it.each(["granted", "declined"] as const)("completes AI consent when %s", (aiConsent) => {
    const progress = deriveOnboardingProgress({ ...FRESH, notice: "acknowledged", aiConsent })
    expect(progress.stages[1].state).toBe("completed")
    expect(progress.currentStage).toBe("persona")
  })

  it("returns to AI consent when the notice requires a new decision", () => {
    const progress = deriveOnboardingProgress({
      ...FRESH,
      notice: "acknowledged",
      aiConsent: "redecision_required",
    })
    expect(progress.stages[1].state).toBe("invalidated")
    expect(progress.currentStage).toBe("ai_consent")
  })

  it("offers the persona stage once AI consent is decided", () => {
    const progress = deriveOnboardingProgress({ ...FRESH, notice: "acknowledged", aiConsent: "declined" })
    expect(progress.stages[2]).toEqual({ key: "persona", state: "not_started", available: true })
    expect(progress.currentStage).toBe("persona")
  })

  it("completes the persona stage once a persona version is confirmed", () => {
    const progress = deriveOnboardingProgress({
      ...FRESH,
      notice: "acknowledged",
      aiConsent: "granted",
      persona: "confirmed",
      profile: "not_confirmed",
    })
    expect(progress.stages[2].state).toBe("completed")
    expect(progress.currentStage).toBe("professional_knowledge")
  })

  it("keeps earlier invalidated stages current even with a confirmed persona", () => {
    const progress = deriveOnboardingProgress({
      ...FRESH,
      notice: "acknowledged",
      aiConsent: "redecision_required",
      persona: "confirmed",
      profile: "not_confirmed",
    })
    expect(progress.stages[2].state).toBe("completed")
    expect(progress.currentStage).toBe("ai_consent")
  })

  it("offers the professional profile stage once the persona is confirmed", () => {
    const progress = deriveOnboardingProgress({
      ...FRESH,
      notice: "acknowledged",
      aiConsent: "granted",
      persona: "confirmed",
      profile: "not_confirmed",
    })
    expect(progress.stages[3]).toEqual({ key: "professional_knowledge", state: "not_started", available: true })
  })

  it("completes the professional profile stage once a profile version is confirmed", () => {
    const progress = deriveOnboardingProgress({
      ...FRESH,
      notice: "acknowledged",
      aiConsent: "declined",
      persona: "confirmed",
      profile: "confirmed",
    })
    expect(progress.stages[3].state).toBe("completed")
    expect(progress.currentStage).toBe("validated_cv")
  })

  it("opens the validated CV stage and geography without making later stages complete or available", () => {
    const progress = deriveOnboardingProgress({
      ...FRESH,
      notice: "acknowledged",
      aiConsent: "granted",
      persona: "confirmed",
      profile: "confirmed",
    })
    expect(progress.stages[4]).toEqual({ key: "validated_cv", state: "not_started", available: true })
    expect(progress.stages[5]).toEqual({ key: "geography", state: "not_started", available: true })
    expect(progress.stages[6]).toMatchObject({ key: "career_objectives", state: "not_started", available: true })
    expect(progress.stages[7]).toMatchObject({ key: "tool_connections", state: "not_started", available: true })
    expect(progress.stages[8]).toMatchObject({ key: "autonomy_boundaries", state: "not_started", available: true })
    for (const stage of progress.stages.slice(9)) {
      expect(stage).toMatchObject({ state: "not_started", available: false })
    }
  })

  const PROFILE_DONE = {
    ...FRESH,
    notice: "acknowledged",
    aiConsent: "granted",
    persona: "confirmed",
    profile: "confirmed",
  } as const

  it("completes the validated CV stage once a master resume is approved for the current profile", () => {
    const progress = deriveOnboardingProgress({ ...PROFILE_DONE, validatedCv: "approved" })
    expect(progress.stages[4]).toMatchObject({ key: "validated_cv", state: "completed" })
    expect(progress.currentStage).toBe("geography")
  })

  it("completes the geography stage once a geographic target is confirmed and moves to career objectives", () => {
    const progress = deriveOnboardingProgress({ ...PROFILE_DONE, validatedCv: "approved", geography: "confirmed" })
    expect(progress.stages[5]).toEqual({ key: "geography", state: "completed", available: true })
    expect(progress.stages[6]).toEqual({ key: "career_objectives", state: "not_started", available: true })
    expect(progress.currentStage).toBe("career_objectives")
  })

  it("keeps an invalidated validated CV current even with a confirmed geographic target", () => {
    const progress = deriveOnboardingProgress({ ...PROFILE_DONE, validatedCv: "invalidated", geography: "confirmed" })
    expect(progress.stages[5].state).toBe("completed")
    expect(progress.currentStage).toBe("validated_cv")
  })

  it("invalidates the validated CV stage when the profile changed after approval", () => {
    const progress = deriveOnboardingProgress({ ...PROFILE_DONE, validatedCv: "invalidated" })
    expect(progress.stages[4]).toMatchObject({ key: "validated_cv", state: "invalidated" })
    expect(progress.currentStage).toBe("validated_cv")
  })
})

describe("isStageUnlocked", () => {
  it("completes career objectives once confirmed and opens tool connections", () => {
    const progress = deriveOnboardingProgress({
      ...THROUGH_PROFILE,
      validatedCv: "approved",
      geography: "confirmed",
      careerObjectives: "confirmed",
    })
    expect(progress.stages[6]).toEqual({ key: "career_objectives", state: "completed", available: true })
    expect(progress.stages[7]).toEqual({ key: "tool_connections", state: "not_started", available: true })
    expect(progress.currentStage).toBe("tool_connections")
  })

  it("keeps tool connections current while some tools are undecided", () => {
    const progress = deriveOnboardingProgress({
      ...THROUGH_PROFILE,
      validatedCv: "approved",
      geography: "confirmed",
      careerObjectives: "confirmed",
      toolConnections: "in_progress",
    })
    expect(progress.stages[7]).toEqual({ key: "tool_connections", state: "in_progress", available: true })
    expect(progress.currentStage).toBe("tool_connections")
  })

  it("completes tool connections once every tool is decided and keeps later stages unavailable", () => {
    const progress = deriveOnboardingProgress({
      ...THROUGH_PROFILE,
      validatedCv: "approved",
      geography: "confirmed",
      careerObjectives: "confirmed",
      toolConnections: "decided",
    })
    expect(progress.stages[7]).toEqual({ key: "tool_connections", state: "completed", available: true })
    expect(progress.stages[8]).toEqual({ key: "autonomy_boundaries", state: "not_started", available: true })
    expect(progress.stages[9]).toEqual({ key: "agreement", state: "not_started", available: false })
    expect(progress.currentStage).toBe("autonomy_boundaries")
  })

  it("keeps autonomy boundaries in progress until the policy is approved, even once boundaries are set", () => {
    const through = {
      ...THROUGH_PROFILE,
      validatedCv: "approved",
      geography: "confirmed",
      careerObjectives: "confirmed",
      toolConnections: "decided",
    } as const
    for (const autonomyBoundaries of ["in_progress", "boundaries_set"] as const) {
      const progress = deriveOnboardingProgress({ ...through, autonomyBoundaries })
      expect(progress.stages[8]).toEqual({ key: "autonomy_boundaries", state: "in_progress", available: true })
      expect(progress.currentStage).toBe("autonomy_boundaries")
      expect(isStageUnlocked(progress, "agreement")).toBe(false)
    }
  })

  it("completes autonomy boundaries once the current policy is approved and makes the agreement current", () => {
    const progress = deriveOnboardingProgress({
      ...THROUGH_PROFILE,
      validatedCv: "approved",
      geography: "confirmed",
      careerObjectives: "confirmed",
      toolConnections: "decided",
      autonomyBoundaries: "policy_approved",
    })
    expect(progress.stages[8]).toEqual({ key: "autonomy_boundaries", state: "completed", available: true })
    expect(progress.currentStage).toBe("agreement")
    expect(isStageUnlocked(progress, "agreement")).toBe(true)
    expect(progress.stages[9]).toEqual({ key: "agreement", state: "not_started", available: false })
  })

  it("invalidates autonomy boundaries when an approved policy no longer matches", () => {
    const progress = deriveOnboardingProgress({
      ...THROUGH_PROFILE,
      validatedCv: "approved",
      geography: "confirmed",
      careerObjectives: "confirmed",
      toolConnections: "decided",
      autonomyBoundaries: "policy_invalidated",
    })
    expect(progress.stages[8]).toEqual({ key: "autonomy_boundaries", state: "invalidated", available: true })
    expect(progress.currentStage).toBe("autonomy_boundaries")
    expect(isStageUnlocked(progress, "agreement")).toBe(false)
  })

  it("unlocks autonomy boundaries only once tool connections are decided", () => {
    const objectivesDone = {
      ...THROUGH_PROFILE,
      validatedCv: "approved",
      geography: "confirmed",
      careerObjectives: "confirmed",
    } as const
    expect(isStageUnlocked(deriveOnboardingProgress({ ...objectivesDone, toolConnections: "in_progress" }), "autonomy_boundaries")).toBe(false)
    expect(isStageUnlocked(deriveOnboardingProgress({ ...objectivesDone, toolConnections: "decided" }), "autonomy_boundaries")).toBe(true)
  })

  it("unlocks tool connections only once career objectives are confirmed", () => {
    const geographyDone = { ...THROUGH_PROFILE, validatedCv: "approved" as const, geography: "confirmed" as const }
    expect(isStageUnlocked(deriveOnboardingProgress(geographyDone), "tool_connections")).toBe(false)
    expect(
      isStageUnlocked(deriveOnboardingProgress({ ...geographyDone, careerObjectives: "confirmed" }), "tool_connections"),
    ).toBe(true)
  })

  it("unlocks career objectives only once geography is confirmed", () => {
    const cvDone = { ...THROUGH_PROFILE, validatedCv: "approved" as const }
    expect(isStageUnlocked(deriveOnboardingProgress(cvDone), "career_objectives")).toBe(false)
    expect(isStageUnlocked(deriveOnboardingProgress({ ...cvDone, geography: "confirmed" }), "career_objectives")).toBe(true)
    expect(
      isStageUnlocked(
        deriveOnboardingProgress({ ...cvDone, validatedCv: "invalidated", geography: "confirmed" }),
        "career_objectives",
      ),
    ).toBe(false)
  })

  it("unlocks the geography stage only once the validated CV is approved", () => {
    const profileDone = {
      ...FRESH,
      notice: "acknowledged",
      aiConsent: "granted",
      persona: "confirmed",
      profile: "confirmed",
    } as const
    expect(isStageUnlocked(deriveOnboardingProgress(FRESH), "geography")).toBe(false)
    expect(isStageUnlocked(deriveOnboardingProgress(profileDone), "geography")).toBe(false)
    expect(isStageUnlocked(deriveOnboardingProgress({ ...profileDone, validatedCv: "invalidated" }), "geography")).toBe(false)
    expect(isStageUnlocked(deriveOnboardingProgress({ ...profileDone, validatedCv: "approved" }), "geography")).toBe(true)
  })

  it("unlocks the validated CV stage only after every earlier stage is finished", () => {
    expect(isStageUnlocked(deriveOnboardingProgress(FRESH), "validated_cv")).toBe(false)
    expect(
      isStageUnlocked(
        deriveOnboardingProgress({ ...FRESH, notice: "acknowledged", aiConsent: "declined", persona: "confirmed" }),
        "validated_cv",
      ),
    ).toBe(false)
    expect(
      isStageUnlocked(
        deriveOnboardingProgress({
          ...FRESH,
          notice: "acknowledged",
          aiConsent: "declined",
          persona: "confirmed",
          profile: "confirmed",
        }),
        "validated_cv",
      ),
    ).toBe(true)
  })

  it("locks the stage again when an earlier stage is invalidated", () => {
    const progress = deriveOnboardingProgress({
      ...FRESH,
      notice: "reacknowledgement_required",
      aiConsent: "granted",
      persona: "confirmed",
      profile: "confirmed",
    })
    expect(isStageUnlocked(progress, "validated_cv")).toBe(false)
  })

  describe("agreement stage", () => {
    const THROUGH_POLICY = {
      ...THROUGH_PROFILE,
      validatedCv: "approved",
      geography: "confirmed",
      careerObjectives: "confirmed",
      toolConnections: "decided",
      autonomyBoundaries: "policy_approved",
    } as const

    it("is available only while an agreement version is offered", () => {
      expect(deriveOnboardingProgress({ ...THROUGH_POLICY, agreement: "unavailable" }).stages[9]).toEqual({
        key: "agreement",
        state: "not_started",
        available: false,
      })
      expect(deriveOnboardingProgress({ ...THROUGH_POLICY, agreement: "not_accepted" }).stages[9]).toEqual({
        key: "agreement",
        state: "not_started",
        available: true,
      })
    })

    it("stays current without an acceptance, even when the agreement is unavailable", () => {
      for (const agreement of ["unavailable", "not_accepted"] as const) {
        const progress = deriveOnboardingProgress({ ...THROUGH_POLICY, agreement })
        expect(progress.currentStage).toBe("agreement")
        expect(isStageUnlocked(progress, "activation")).toBe(false)
      }
    })

    it("completes on acceptance and makes activation current and available", () => {
      const progress = deriveOnboardingProgress({ ...THROUGH_POLICY, agreement: "accepted" })
      expect(progress.stages[9]).toEqual({ key: "agreement", state: "completed", available: true })
      expect(progress.stages[10]).toEqual({ key: "activation", state: "not_started", available: true })
      expect(progress.currentStage).toBe("activation")
      expect(isStageUnlocked(progress, "activation")).toBe(true)
    })

    it("invalidates the stage when a new version requires re-consent", () => {
      const progress = deriveOnboardingProgress({ ...THROUGH_POLICY, agreement: "reconsent_required" })
      expect(progress.stages[9]).toEqual({ key: "agreement", state: "invalidated", available: true })
      expect(progress.currentStage).toBe("agreement")
    })

    it("stays locked until the delegation policy is approved, even with an earlier acceptance", () => {
      const progress = deriveOnboardingProgress({
        ...THROUGH_POLICY,
        autonomyBoundaries: "policy_invalidated",
        agreement: "accepted",
      })
      expect(progress.currentStage).toBe("autonomy_boundaries")
      expect(isStageUnlocked(progress, "agreement")).toBe(false)
    })
  })

  describe("activation stage", () => {
    const THROUGH_AGREEMENT = {
      ...THROUGH_PROFILE,
      validatedCv: "approved",
      geography: "confirmed",
      careerObjectives: "confirmed",
      toolConnections: "decided",
      autonomyBoundaries: "policy_approved",
      agreement: "accepted",
    } as const

    it("follows the agreement's availability", () => {
      expect(deriveOnboardingProgress({ ...THROUGH_AGREEMENT, agreement: "unavailable" }).stages[10]).toMatchObject({
        key: "activation",
        available: false,
      })
      expect(deriveOnboardingProgress(THROUGH_AGREEMENT).stages[10]).toMatchObject({ key: "activation", available: true })
    })

    it("completes the journey once the agent is active", () => {
      const progress = deriveOnboardingProgress({ ...THROUGH_AGREEMENT, activation: "active" })
      expect(progress.stages[10]).toEqual({ key: "activation", state: "completed", available: true })
      expect(progress.currentStage).toBeNull()
    })

    it("returns to an earlier stage that changes after activation without undoing it", () => {
      const progress = deriveOnboardingProgress({
        ...THROUGH_AGREEMENT,
        agreement: "reconsent_required",
        activation: "active",
      })
      expect(progress.currentStage).toBe("agreement")
      expect(progress.stages[10].state).toBe("completed")
    })
  })
})
