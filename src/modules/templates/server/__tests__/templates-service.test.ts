import { beforeEach, describe, expect, it, vi } from "vitest"
import type { NewTemplateVersion, TemplateVersionRecord } from "@/modules/templates/@types"
import { STARTER_TEMPLATES } from "@/modules/templates/constants/starter-templates"
import { TEMPLATE_KEYS } from "@/modules/templates/constants/templates"
import type { TemplateRepository } from "@/modules/templates/server/template-repository"
import { createTemplatesService, statusFromTemplateVersions } from "@/modules/templates/server/templates-service"

const subject = { userId: "user_1", sessionId: "session_1" }

function memoryRepository() {
  const versions: TemplateVersionRecord[] = []
  let failing = false
  const repository: TemplateRepository = {
    async listVersions(userId) {
      if (failing) throw new Error("store down")
      return versions.filter((version) => version.userId === userId)
    },
    async insertVersion(version: NewTemplateVersion) {
      if (failing) throw new Error("store down")
      const stored = { ...version, id: `tpl_${versions.length + 1}`, sequence: versions.length + 1, createdAt: new Date() }
      versions.push(stored)
      return stored
    },
  }
  return { repository, versions, fail: () => (failing = true) }
}

function starterInput(templateKey: (typeof TEMPLATE_KEYS)[number], overrides: Record<string, unknown> = {}) {
  return { templateKey, language: "en", ...STARTER_TEMPLATES[templateKey].en, allowedModes: ["copilot"], ...overrides }
}

let store: ReturnType<typeof memoryRepository>
const onChange = vi.fn()

function service() {
  return createTemplatesService({ repository: store.repository, onChange })
}

beforeEach(() => {
  store = memoryRepository()
  onChange.mockReset()
})

describe("starter templates", () => {
  it("are valid in both languages", async () => {
    for (const templateKey of TEMPLATE_KEYS) {
      for (const language of ["en", "fr"] as const) {
        const result = await service().confirm(subject, {
          templateKey,
          language,
          ...STARTER_TEMPLATES[templateKey][language],
          allowedModes: [],
        })
        expect(result.ok).toBe(true)
      }
    }
  })
})

describe("statusFromTemplateVersions", () => {
  it("lists the four templates and starts unreviewed", () => {
    const status = statusFromTemplateVersions([])
    expect(status.state).toBe("not_reviewed")
    expect(status.templates.map((template) => template.templateKey)).toEqual([...TEMPLATE_KEYS])
    expect(status.templates.map((template) => template.purpose)).toEqual(["outreach", "application", "follow_up", "thank_you"])
  })
})

describe("confirm", () => {
  it("records an immutable version with a hash and fixed purpose", async () => {
    const result = await service().confirm(subject, starterInput("follow_up", { allowedModes: ["autopilot", "copilot"] }))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value).toMatchObject({ version: 1, purpose: "follow_up", allowedModes: ["copilot", "autopilot"], catalogVersion: "1" })
    expect(result.value.contentHash).toMatch(/^[0-9a-f]{64}$/)
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ type: "templates.version_confirmed", templateKey: "follow_up" }))
  })

  it("does not create a version when nothing changed", async () => {
    await service().confirm(subject, starterInput("follow_up"))
    await service().confirm(subject, starterInput("follow_up", { body: `${STARTER_TEMPLATES.follow_up.en.body}  \r\n` }))
    expect(store.versions).toHaveLength(1)
  })

  it("adds a version on change", async () => {
    await service().confirm(subject, starterInput("follow_up"))
    const result = await service().confirm(subject, starterInput("follow_up", { allowedModes: [] }))
    expect(result.ok && result.value.version).toBe(2)
  })

  it("rejects unknown variables, empty text, multi-line subjects, and unknown modes", async () => {
    const cases = [
      [{ body: "Hello {{salary_expectation}}, this is long enough." }, "body", "unknown_variable"],
      [{ subject: "   " }, "subject", "required"],
      [{ subject: "Line one\nLine two" }, "subject", "invalid_value"],
      [{ body: "Too short" }, "body", "too_short"],
      [{ allowedModes: ["discovery"] }, "allowedModes", "invalid_value"],
    ] as const
    for (const [overrides, field, code] of cases) {
      const result = await service().confirm(subject, starterInput("follow_up", overrides))
      expect(result).toEqual({ ok: false, error: "invalid_input", issues: expect.objectContaining({ [field]: code }) })
    }
    expect(store.versions).toHaveLength(0)
  })

  it("rejects a purpose supplied by the client", async () => {
    const result = await service().confirm(subject, { ...starterInput("follow_up"), purpose: "outreach" })
    expect(result.ok).toBe(false)
  })

  it("marks the stage reviewed only when all four templates are confirmed", async () => {
    for (const templateKey of TEMPLATE_KEYS.slice(0, 3)) await service().confirm(subject, starterInput(templateKey))
    const partial = await service().getStatus(subject.userId)
    expect(partial.ok && partial.value.state).toBe("in_progress")
    await service().confirm(subject, starterInput("interview_thank_you"))
    const full = await service().getStatus(subject.userId)
    expect(full.ok && full.value.state).toBe("reviewed")
  })

  it("reports the store as unavailable", async () => {
    store.fail()
    expect(await service().confirm(subject, starterInput("follow_up"))).toEqual({ ok: false, error: "templates_store_unavailable" })
    expect(await service().getStatus(subject.userId)).toEqual({ ok: false, error: "templates_store_unavailable" })
  })
})
