import { describe, expect, it } from "vitest"
import type { CvImportSection, CvModel, CvSectionProgress } from "@/modules/professional-profile/@types"
import { CV_IMPORT_LIMITS } from "@/modules/professional-profile/constants/profile"
import type { CvImportRecord, CvImportRepository } from "@/modules/professional-profile/server/cv-import-repository"
import {
  cleanFileName,
  createCvImportService,
  type CvImportEvent,
} from "@/modules/professional-profile/server/cv-import-service"
import type { CvPdfReader, CvReadResult } from "@/modules/professional-profile/server/cv-pdf"

const USER_ID = "00000000-0000-4000-8000-000000000001"
const NOW = new Date("2026-12-08T12:00:00.000Z")
const PDF = new TextEncoder().encode("%PDF-1.7 fake")

const CV_TEXT = [
  "Senior Logistics Coordinator · jane@example.com · +33 6 12 34 56 78 · https://www.linkedin.com/in/janedoe",
  "Logistics Coordinator - Acme Freight, Lyon, March 2021 - June 2024",
  "Skills: SAP, Excel",
].join("\n")

const MODEL_OUTPUT: Record<string, unknown> = {
  profile: { headline: "Senior Logistics Coordinator", summary: null },
  experiences: {
    experiences: [
      {
        title: "Logistics Coordinator",
        organization: "Acme Freight",
        location: "Lyon",
        employmentType: null,
        startMonth: "2021-03",
        endMonth: "2024-06",
        current: false,
        summary: null,
      },
    ],
  },
  education: { education: [] },
  skills: { skills: ["SAP", "Excel", "Kubernetes"] },
  projects: { projects: [] },
  languages: { languages: [] },
  certifications: { certifications: [] },
}

function createMemoryRepository(clock: () => Date) {
  let record: CvImportRecord | null = null
  let sequence = 0
  const repository: CvImportRepository & { current: () => CvImportRecord | null; age: (ms: number) => void } = {
    current: () => record,
    age(ms) {
      if (record) record = { ...record, updatedAt: new Date(record.updatedAt.getTime() - ms), createdAt: new Date(record.createdAt.getTime() - ms) }
    },
    async find(userId) {
      return record?.userId === userId ? record : null
    },
    async claim(job, staleBefore) {
      if (record && ["reading", "extracting"].includes(record.status) && record.updatedAt >= staleBefore) return null
      sequence += 1
      record = {
        id: `job-${sequence}`,
        userId: job.userId,
        status: "reading",
        fileName: job.fileName,
        pageCount: null,
        sections: job.sections,
        proposal: null,
        failure: null,
        createdAt: clock(),
        updatedAt: clock(),
      }
      return record
    },
    async markExtracting(id, pageCount) {
      if (record?.id !== id || record.status !== "reading") return false
      record = { ...record, status: "extracting", pageCount }
      return true
    },
    async markSection(id, section: CvImportSection, progress: CvSectionProgress) {
      if (record?.id !== id || record.status !== "extracting") return false
      record = { ...record, sections: { ...record.sections, [section]: progress } }
      return true
    },
    async complete(id, proposal) {
      if (record?.id !== id || record.status !== "extracting") return false
      record = { ...record, status: "ready", proposal }
      return true
    },
    async fail(id, failure) {
      if (record?.id !== id || !["reading", "extracting"].includes(record.status)) return false
      record = { ...record, status: "failed", failure }
      return true
    },
    async remove(userId) {
      if (record?.userId === userId) record = null
    },
  }
  return repository
}

type SetupOptions = {
  read?: CvReadResult
  outputs?: Record<string, unknown>
  failSections?: readonly string[]
  limiter?: () => boolean
  model?: CvModel | null
}

function setup(options: SetupOptions = {}) {
  const clock = () => NOW
  const repository = createMemoryRepository(clock)
  const tasks: (() => Promise<void>)[] = []
  const events: CvImportEvent[] = []
  const prompts: string[] = []
  const outputs = options.outputs ?? MODEL_OUTPUT
  const readPdf: CvPdfReader = async () =>
    options.read ?? { ok: true, value: { text: CV_TEXT, pageCount: 2, linkTargets: ["https://github.com/janedoe"] } }
  const model: CvModel = {
    async extract(section, text) {
      prompts.push(text)
      if (options.failSections?.includes(section)) throw new Error("provider down")
      return outputs[section]
    },
  }
  const service = createCvImportService({
    repository,
    readPdf,
    model: options.model === undefined ? model : options.model,
    limiter: options.limiter ?? (() => true),
    schedule: (task) => tasks.push(task),
    clock,
    onEvent: (event) => events.push(event),
  })
  const runScheduled = async () => {
    while (tasks.length > 0) await tasks.shift()?.()
  }
  return { service, repository, tasks, events, prompts, runScheduled }
}

describe("CV import service", () => {
  it("validates the upload before claiming a job", async () => {
    const { service, tasks } = setup()
    expect(await service.start(USER_ID, { name: "cv.pdf", bytes: new Uint8Array() })).toEqual({
      ok: false,
      error: "invalid_file",
    })
    expect(await service.start(USER_ID, { name: "cv.docx", bytes: new TextEncoder().encode("PK zip") })).toEqual({
      ok: false,
      error: "not_a_pdf",
    })
    const large = new Uint8Array(CV_IMPORT_LIMITS.maxBytes + 1)
    large.set(PDF)
    expect(await service.start(USER_ID, { name: "cv.pdf", bytes: large })).toEqual({ ok: false, error: "file_too_large" })
    expect(tasks).toHaveLength(0)
  })

  it("refuses to start without a model, over the hourly limit, or while another import runs", async () => {
    expect(await setup({ model: null }).service.start(USER_ID, { name: "cv.pdf", bytes: PDF })).toEqual({
      ok: false,
      error: "assist_not_configured",
    })
    expect(await setup({ limiter: () => false }).service.start(USER_ID, { name: "cv.pdf", bytes: PDF })).toEqual({
      ok: false,
      error: "rate_limited",
    })
    const { service } = setup()
    expect((await service.start(USER_ID, { name: "cv.pdf", bytes: PDF })).ok).toBe(true)
    expect(await service.start(USER_ID, { name: "cv.pdf", bytes: PDF })).toEqual({
      ok: false,
      error: "import_in_progress",
    })
  })

  it("runs in the background, redacts contacts before the model, and grounds every section", async () => {
    const { service, repository, prompts, events, runScheduled } = setup()
    const started = await service.start(USER_ID, { name: "C:\\Users\\jane\\Jane CV.pdf", bytes: PDF })
    expect(started).toMatchObject({ ok: true, value: { status: "reading", fileName: "Jane CV.pdf" } })
    expect(repository.current()?.status).toBe("reading")

    await runScheduled()

    const record = repository.current()
    expect(record?.status).toBe("ready")
    expect(record?.pageCount).toBe(2)
    expect(record?.proposal).toMatchObject({
      headline: "Senior Logistics Coordinator",
      skills: ["SAP", "Excel"],
      experiences: [{ title: "Logistics Coordinator", organization: "Acme Freight", startMonth: "2021-03" }],
      links: [
        { kind: "linkedin", url: "https://www.linkedin.com/in/janedoe" },
        { kind: "github", url: "https://github.com/janedoe" },
      ],
    })
    expect(record?.sections.skills).toEqual({ state: "done", count: 2 })
    expect(record?.sections.education).toEqual({ state: "empty", count: 0 })
    expect(prompts).toHaveLength(7)
    for (const prompt of prompts) {
      expect(prompt).not.toMatch(/jane@example\.com|12 34 56 78|linkedin\.com/)
      expect(prompt).toContain("[link-1]")
    }
    expect(JSON.stringify(events)).not.toMatch(/Acme|SAP|Logistics|jane/i)
    expect(events.at(-1)).toMatchObject({ type: "professional_profile.cv_import.ready", itemCount: 6, failedSections: 0 })

    const read = await service.get(USER_ID)
    expect(read).toMatchObject({ ok: true, value: { status: "ready", fileName: "Jane CV.pdf" } })
  })

  it("marks failed sections and still completes with the rest", async () => {
    const { service, repository, runScheduled } = setup({ failSections: ["experiences", "skills"] })
    await service.start(USER_ID, { name: "cv.pdf", bytes: PDF })
    await runScheduled()
    expect(repository.current()?.status).toBe("ready")
    expect(repository.current()?.sections.experiences).toEqual({ state: "failed", count: 0 })
  })

  it("fails when every model section fails, or when nothing is found", async () => {
    const failing = setup({
      failSections: ["profile", "experiences", "education", "skills", "projects", "languages", "certifications"],
    })
    await failing.service.start(USER_ID, { name: "cv.pdf", bytes: PDF })
    await failing.runScheduled()
    expect(failing.repository.current()).toMatchObject({ status: "failed", failure: "extraction_failed" })

    const empty = setup({
      read: { ok: true, value: { text: "Nothing useful here at all.", pageCount: 1, linkTargets: [] } },
      outputs: { ...MODEL_OUTPUT, profile: { headline: null, summary: null }, experiences: { experiences: [] }, skills: { skills: [] } },
    })
    await empty.service.start(USER_ID, { name: "cv.pdf", bytes: PDF })
    await empty.runScheduled()
    expect(empty.repository.current()).toMatchObject({ status: "failed", failure: "nothing_found" })
  })

  it("records PDF read failures and treats malformed model output as a failed section", async () => {
    const scanned = setup({ read: { ok: false, error: "no_text_layer" } })
    await scanned.service.start(USER_ID, { name: "cv.pdf", bytes: PDF })
    await scanned.runScheduled()
    expect(scanned.repository.current()).toMatchObject({ status: "failed", failure: "no_text_layer" })

    const malformed = setup({ outputs: { ...MODEL_OUTPUT, skills: { skills: "SAP" } } })
    await malformed.service.start(USER_ID, { name: "cv.pdf", bytes: PDF })
    await malformed.runScheduled()
    expect(malformed.repository.current()?.sections.skills).toEqual({ state: "failed", count: 0 })
  })

  it("stops quietly when the import is dismissed while it runs", async () => {
    const { service, repository, runScheduled } = setup()
    await service.start(USER_ID, { name: "cv.pdf", bytes: PDF })
    expect(await service.dismiss(USER_ID)).toEqual({ ok: true })
    await runScheduled()
    expect(repository.current()).toBeNull()
  })

  it("reports a stalled import as interrupted and lets a new one replace it", async () => {
    const { service, repository } = setup()
    await service.start(USER_ID, { name: "cv.pdf", bytes: PDF })
    repository.age(CV_IMPORT_LIMITS.staleAfterMs + 1000)
    expect(await service.get(USER_ID)).toMatchObject({ ok: true, value: { status: "failed", failure: "interrupted" } })
    const again = await service.start(USER_ID, { name: "new.pdf", bytes: PDF })
    expect(again).toMatchObject({ ok: true, value: { status: "reading", fileName: "new.pdf" } })
  })

  it("deletes a finished import after the retention period", async () => {
    const { service, repository, runScheduled } = setup()
    await service.start(USER_ID, { name: "cv.pdf", bytes: PDF })
    await runScheduled()
    repository.age(CV_IMPORT_LIMITS.retentionMs + 1000)
    expect(await service.get(USER_ID)).toEqual({ ok: true, value: null })
    expect(repository.current()).toBeNull()
  })

  it("cleans file names", () => {
    expect(cleanFileName("/tmp/a/b/My\u0000 CV .pdf")).toBe("My CV .pdf")
    expect(cleanFileName("   ")).toBe("cv.pdf")
    expect(cleanFileName("x".repeat(400))).toHaveLength(CV_IMPORT_LIMITS.fileName)
  })
})
