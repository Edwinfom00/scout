import { describe, expect, it } from "vitest"
import {
  profileLinksFrom,
  redactCvText,
  resolveUrlPlaceholder,
} from "@/modules/professional-profile/server/cv-redaction"

describe("redactCvText", () => {
  it("removes emails and phone numbers but keeps dates, years, and figures", () => {
    const { text } = redactCvText(
      [
        "Jane Doe · jane.doe@example.com · +33 6 12 34 56 78 · 06 12 34 56 78",
        "Coordinator, March 2021 - June 2024, 2018 - 2020",
        "Cut late deliveries by 30% across 12 carriers, 1,200 shipments",
      ].join("\n"),
    )
    expect(text).not.toMatch(/jane\.doe|example\.com|12 34 56 78/)
    expect(text.match(/\[phone\]/g)).toHaveLength(2)
    expect(text).toContain("[email]")
    expect(text).toContain("March 2021 - June 2024, 2018 - 2020")
    expect(text).toContain("30% across 12 carriers, 1,200 shipments")
  })

  it("replaces each distinct URL with one numbered placeholder and resolves it back", () => {
    const redacted = redactCvText(
      "Portfolio: https://jane.design/work\nAgain https://jane.design/work/\nCode: github.com/janedoe",
    )
    expect(redacted.text).toBe("Portfolio: [link-1]\nAgain [link-1]\nCode: [link-2]")
    expect(resolveUrlPlaceholder("[link-2]", redacted.urls)).toBe("https://github.com/janedoe")
    expect(resolveUrlPlaceholder("https://evil.example", redacted.urls)).toBe("")
    expect(resolveUrlPlaceholder("[link-9]", redacted.urls)).toBe("")
    expect(resolveUrlPlaceholder(null, redacted.urls)).toBe("")
  })
})

describe("profileLinksFrom", () => {
  it("keeps profile links from anywhere and plain websites only from the header", () => {
    const header = "Jane Doe https://jane.dev linkedin.com/in/janedoe"
    const body = `${"x".repeat(900)} Worked at https://acme-freight.com and https://github.com/janedoe/tool`
    const redacted = redactCvText(`${header}\n${body}`)
    const links = profileLinksFrom(["mailto:jane@example.com", "https://www.linkedin.com/in/janedoe/"], redacted)
    expect(links.map((link) => link.kind)).toEqual(["linkedin", "github", "website"])
    expect(links.map((link) => link.url)).not.toContain("https://acme-freight.com")
    expect(links.filter((link) => link.kind === "linkedin")).toHaveLength(1)
  })
})
