import { describe, expect, it } from "vitest"
import {
  EMAIL_TEMPLATE,
  EMAIL_TEMPLATE_DEFINITIONS,
  escapeHtml,
  renderEmailTemplate,
  type EmailTemplate,
  type EmailTemplateName,
} from "@/lib/email/templates"

describe("escapeHtml", () => {
  it("escapes every special character", () => {
    expect(escapeHtml(`&<>"'`)).toBe("&amp;&lt;&gt;&quot;&#39;")
  })
})

function previewTemplate(name: EmailTemplateName): EmailTemplate {
  const { component } = EMAIL_TEMPLATE_DEFINITIONS[name]
  const { PreviewProps } = component as typeof component & { PreviewProps: unknown }
  return { name, props: PreviewProps } as EmailTemplate
}

const templateNames = Object.keys(EMAIL_TEMPLATE_DEFINITIONS) as EmailTemplateName[]

describe("EMAIL_TEMPLATE", () => {
  it("registers every template in the enum", () => {
    expect(Object.values(EMAIL_TEMPLATE).sort()).toEqual([...templateNames].sort())
  })

  it.each([
    [EMAIL_TEMPLATE.Welcome, "welcome", "transactional"],
    [EMAIL_TEMPLATE.SignInCode, "verify", "transactional"],
    [EMAIL_TEMPLATE.PasswordResetCode, "security", "transactional"],
    [EMAIL_TEMPLATE.PasswordChanged, "security", "transactional"],
    [EMAIL_TEMPLATE.NewSignIn, "security", "transactional"],
    [EMAIL_TEMPLATE.AgentUpdate, "notifications", "notification"],
    [EMAIL_TEMPLATE.WeeklyDigest, "digest", "notification"],
    [EMAIL_TEMPLATE.SupportReply, "support", "transactional"],
    [EMAIL_TEMPLATE.PaymentReceipt, "billing", "transactional"],
  ] as const)("sends %s from the %s sender as %s", (name, sender, type) => {
    expect(EMAIL_TEMPLATE_DEFINITIONS[name]).toMatchObject({ sender, type })
  })
})

describe("renderEmailTemplate", () => {
  it.each(templateNames)("renders %s from its preview props", async (name) => {
    const rendered = await renderEmailTemplate(previewTemplate(name))

    expect(rendered.subject.length).toBeGreaterThan(0)
    expect(rendered.subject).not.toContain("undefined")
    expect(rendered.html).toMatch(/^<!DOCTYPE html/)
    expect(rendered.html).toContain("Scout")
    expect(rendered.text.length).toBeGreaterThan(0)
    expect(rendered.text).not.toContain("<")
  })

  it.each(["sign-in-code", "password-reset-code"] as const)(
    "puts the %s code in the HTML and plain text",
    async (name) => {
      const rendered = await renderEmailTemplate({
        name,
        props: { code: "482193", email: "alex@example.com", expiresInMinutes: 5 },
      })

      expect(rendered.html).toContain("482193")
      expect(rendered.html).toContain("5 minutes")
      expect(rendered.text).toContain("482193")
    },
  )

  it("builds dynamic subjects from props", async () => {
    const rendered = await renderEmailTemplate(previewTemplate("support-reply"))

    expect(rendered.subject).toBe("Re: Connecting my calendar [SUP-1042]")
  })

  it("escapes recipient addresses in the HTML", async () => {
    const rendered = await renderEmailTemplate({
      name: "sign-in-code",
      props: { code: "123456", email: `<script>"x"</script>@example.com`, expiresInMinutes: 5 },
    })

    expect(rendered.html).not.toContain("<script>")
    expect(rendered.html).toContain("&lt;script&gt;")
  })
})
