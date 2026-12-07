import { describe, expect, it } from "vitest"
import { escapeHtml } from "@/lib/email/templates"

describe("escapeHtml", () => {
  it("escapes every special character", () => {
    expect(escapeHtml(`&<>"'`)).toBe("&amp;&lt;&gt;&quot;&#39;")
  })
})
