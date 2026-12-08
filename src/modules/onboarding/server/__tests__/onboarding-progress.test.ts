import { describe, expect, it } from "vitest"
import { ONBOARDING_STAGE_KEYS } from "@/modules/onboarding/constants/journey"
import {
  deriveOnboardingProgress,
  toBaseNoticeState,
} from "@/modules/onboarding/server/onboarding-progress"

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

describe("deriveOnboardingProgress", () => {
  it("lists every stage of the journey in order", () => {
    const progress = deriveOnboardingProgress("not_acknowledged")
    expect(progress.stages.map((stage) => stage.key)).toEqual([...ONBOARDING_STAGE_KEYS])
    expect(progress.journeyVersion).toBe("1")
  })

  it("starts at the first stage until the notice is acknowledged", () => {
    const progress = deriveOnboardingProgress("not_acknowledged")
    expect(progress.currentStage).toBe("account_and_notices")
    expect(progress.stages[0]).toEqual({
      key: "account_and_notices",
      state: "not_started",
      available: true,
    })
  })

  it("moves to AI consent once the notice is acknowledged", () => {
    const progress = deriveOnboardingProgress("acknowledged")
    expect(progress.stages[0].state).toBe("completed")
    expect(progress.currentStage).toBe("ai_consent")
  })

  it("invalidates the first stage when a new notice version needs acknowledgement", () => {
    const progress = deriveOnboardingProgress("reacknowledgement_required")
    expect(progress.stages[0].state).toBe("invalidated")
    expect(progress.currentStage).toBe("account_and_notices")
  })

  it("never marks a later stage complete or available", () => {
    const progress = deriveOnboardingProgress("acknowledged")
    for (const stage of progress.stages.slice(1)) {
      expect(stage).toMatchObject({ state: "not_started", available: false })
    }
  })
})
