import { describe, expect, it } from "vitest"
import { acknowledgeNoticeSchema } from "@/modules/onboarding/validators/acknowledge-notice"

const valid = { version: "0.1.0-draft", contentHash: "a".repeat(64), affirmed: true }

describe("acknowledgeNoticeSchema", () => {
  it("accepts an affirmed acknowledgement of a specific version", () => {
    expect(acknowledgeNoticeSchema.safeParse(valid).success).toBe(true)
  })

  it.each([
    ["an unticked acknowledgement", { affirmed: false }],
    ["a malformed hash", { contentHash: "abc" }],
    ["an empty version", { version: " " }],
    ["a client-supplied user", { userId: "someone-else" }],
  ])("rejects %s", (_label, overrides) => {
    expect(acknowledgeNoticeSchema.safeParse({ ...valid, ...overrides }).success).toBe(false)
  })
})
