import { describe, expect, it } from "vitest"
import { aiConsentDecisionSchema } from "@/modules/onboarding/validators/ai-consent-decision"

const valid = { version: "0.1.0-draft", contentHash: "a".repeat(64), decision: "granted" }

describe("aiConsentDecisionSchema", () => {
  it.each(["granted", "declined"])("accepts a %s decision on a specific version", (decision) => {
    expect(aiConsentDecisionSchema.safeParse({ ...valid, decision }).success).toBe(true)
  })

  it.each([
    ["no decision", { decision: undefined }],
    ["an unknown decision", { decision: "later" }],
    ["a malformed hash", { contentHash: "abc" }],
    ["an empty version", { version: " " }],
    ["a client-supplied user", { userId: "someone-else" }],
  ])("rejects %s", (_label, overrides) => {
    expect(aiConsentDecisionSchema.safeParse({ ...valid, ...overrides }).success).toBe(false)
  })
})
