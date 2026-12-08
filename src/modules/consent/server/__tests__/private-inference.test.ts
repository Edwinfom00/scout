import { describe, expect, it } from "vitest"
import type { AiProcessingConsentStatus, AiProcessingDecisionRecord } from "@/modules/consent/@types"
import { decidePrivateInference } from "@/modules/consent/server/private-inference"

const REQUEST = { purpose: "profile_extraction", providerKey: "deepseek", dataClasses: ["profile_facts"] } as const

function decision(overrides: Partial<AiProcessingDecisionRecord> = {}): AiProcessingDecisionRecord {
  return {
    id: "decision-1",
    sequence: 1,
    userId: "00000000-0000-4000-8000-000000000001",
    noticeVersion: "1.0.0",
    noticeStatus: "published",
    noticeLanguage: "en",
    noticeContentHash: "a".repeat(64),
    providersDisclosed: [{ providerKey: "deepseek", processingLocation: "China", dataClasses: ["profile_facts", "cv_text"] }],
    purposes: ["profile_extraction"],
    decision: "granted",
    captureMethod: "web_checkbox",
    sessionId: null,
    decidedAt: new Date("2026-12-08T00:00:00.000Z"),
    ...overrides,
  } as AiProcessingDecisionRecord
}

function status(state: AiProcessingConsentStatus["state"], record: AiProcessingDecisionRecord | null = decision()) {
  return { state, currentVersion: "1.0.0", currentContentHash: "a".repeat(64), decision: record }
}

describe("decidePrivateInference", () => {
  it("allows inference covered by a current granted decision", () => {
    expect(decidePrivateInference(status("granted"), REQUEST)).toEqual({ allowed: true, noticeVersion: "1.0.0" })
  })

  it.each(["declined", "not_decided", "redecision_required", "notice_unavailable", "record_mismatch"] as const)(
    "denies when the consent state is %s",
    (state) => {
      expect(decidePrivateInference(status(state), REQUEST)).toEqual({
        allowed: false,
        reason: "ai_consent_not_granted",
      })
    },
  )

  it("denies when no decision is recorded", () => {
    expect(decidePrivateInference(status("granted", null), REQUEST)).toEqual({
      allowed: false,
      reason: "ai_consent_not_granted",
    })
  })

  it("denies a purpose the notice did not disclose", () => {
    expect(decidePrivateInference(status("granted", decision({ purposes: ["agent_conversation"] })), REQUEST)).toEqual({
      allowed: false,
      reason: "purpose_not_disclosed",
    })
  })

  it("denies a provider or data class the notice did not disclose", () => {
    expect(decidePrivateInference(status("granted"), { ...REQUEST, providerKey: "other" })).toEqual({
      allowed: false,
      reason: "provider_not_disclosed",
    })
    expect(decidePrivateInference(status("granted"), { ...REQUEST, dataClasses: ["conversation_messages"] })).toEqual({
      allowed: false,
      reason: "provider_not_disclosed",
    })
  })
})
