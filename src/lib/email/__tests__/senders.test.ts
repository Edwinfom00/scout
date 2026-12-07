import { describe, expect, it } from "vitest"
import { EMAIL_SENDERS, formatSenderAddress, type EmailSender } from "@/lib/email/senders"

describe("formatSenderAddress", () => {
  it("builds the verify address on the email domain", () => {
    expect(formatSenderAddress("verify", "scout.dev")).toBe("Scout <verify@scout.dev>")
  })

  it("lowercases the domain", () => {
    expect(formatSenderAddress("security", "Scout.DEV")).toBe("Scout Security <security@scout.dev>")
  })

  it("gives every sender a distinct local part", () => {
    const localParts = Object.values(EMAIL_SENDERS).map(({ localPart }) => localPart)

    expect(new Set(localParts).size).toBe(localParts.length)
  })

  it.each(Object.keys(EMAIL_SENDERS) as EmailSender[])("formats the %s sender", (sender) => {
    expect(formatSenderAddress(sender, "scout.dev")).toMatch(/^[\w ]+ <[a-z-]+@scout\.dev>$/)
  })
})
