import { describe, expect, it } from "vitest"
import {
  insertToken,
  limitTone,
  nextUnreviewed,
  sameDraft,
  templateSegments,
} from "@/modules/onboarding/ui/components/template-draft"

describe("templateSegments", () => {
  it("splits text into literal, known variable, and unknown variable parts", () => {
    expect(templateSegments("Hi {{recipient_name}}, see {{ bogus }}!")).toEqual([
      { kind: "text", value: "Hi " },
      { kind: "variable", name: "recipient_name", raw: "{{recipient_name}}" },
      { kind: "text", value: ", see " },
      { kind: "unknown", raw: "{{ bogus }}" },
      { kind: "text", value: "!" },
    ])
  })

  it("returns nothing for empty text", () => {
    expect(templateSegments("")).toEqual([])
  })
})

describe("insertToken", () => {
  it("replaces the selection and places the caret after the token", () => {
    expect(insertToken("Hello there", 6, 11, "{{my_name}}")).toEqual({ text: "Hello {{my_name}}", caret: 17 })
  })

  it("appends when no selection is known and clamps out-of-range positions", () => {
    expect(insertToken("Hi", null, null, "!")).toEqual({ text: "Hi!", caret: 3 })
    expect(insertToken("Hi", 9, 2, "!")).toEqual({ text: "Hi!", caret: 3 })
  })
})

describe("sameDraft", () => {
  it("ignores mode order but not text changes", () => {
    const draft = { subject: "S", body: "B", allowedModes: ["autopilot", "copilot"] as ("copilot" | "autopilot")[] }
    expect(sameDraft(draft, { subject: "S", body: "B", allowedModes: ["copilot", "autopilot"] })).toBe(true)
    expect(sameDraft(draft, { subject: "S", body: "B!", allowedModes: ["copilot", "autopilot"] })).toBe(false)
    expect(sameDraft(draft, { subject: "S", body: "B", allowedModes: ["copilot"] })).toBe(false)
  })
})

describe("limitTone", () => {
  it("warns near the limit and flags text over it", () => {
    expect(limitTone(10, 160)).toBe("ok")
    expect(limitTone(144, 160)).toBe("near")
    expect(limitTone(161, 160)).toBe("over")
  })
})

describe("nextUnreviewed", () => {
  const templates = [
    { templateKey: "recruiter_outreach" as const, reviewed: true },
    { templateKey: "application_cover_note" as const, reviewed: false },
    { templateKey: "follow_up" as const, reviewed: true },
    { templateKey: "interview_thank_you" as const, reviewed: false },
  ]

  it("finds the next unreviewed template after the given one, wrapping around", () => {
    expect(nextUnreviewed(templates, "follow_up")).toBe("interview_thank_you")
    expect(nextUnreviewed(templates, "interview_thank_you")).toBe("application_cover_note")
  })

  it("returns null when every other template is reviewed", () => {
    expect(nextUnreviewed(templates.map((template) => ({ ...template, reviewed: true })), "follow_up")).toBeNull()
  })
})
