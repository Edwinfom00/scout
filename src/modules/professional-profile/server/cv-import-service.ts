import "server-only"
import type {
  CvImportFailure,
  CvImportProposal,
  CvImportSection,
  CvImportStartResult,
  CvImportView,
  CvModel,
  CvSectionProgress,
  CvSectionsProgress,
} from "@/modules/professional-profile/@types"
import {
  CV_IMPORT_ACTIVE_STATUSES,
  CV_IMPORT_LIMITS,
  CV_IMPORT_SECTIONS,
} from "@/modules/professional-profile/constants/profile"
import {
  createCvSource,
  groundCvCertifications,
  groundCvEducation,
  groundCvExperiences,
  groundCvLanguages,
  groundCvProfile,
  groundCvProjects,
  groundCvSkills,
  type CvSource,
} from "@/modules/professional-profile/server/cv-grounding"
import type { CvImportRecord, CvImportRepository } from "@/modules/professional-profile/server/cv-import-repository"
import { hasPdfSignature, type CvPdfReader } from "@/modules/professional-profile/server/cv-pdf"
import { profileLinksFrom, redactCvText } from "@/modules/professional-profile/server/cv-redaction"
import { CV_MODEL_SCHEMAS, type CvModelSection } from "@/modules/professional-profile/validators/cv-import"

export type CvUpload = {
  name: string
  bytes: Uint8Array
}

export type CvImportEvent =
  | { type: "professional_profile.cv_import.started"; jobId: string; bytes: number }
  | { type: "professional_profile.cv_import.ready"; jobId: string; pageCount: number; itemCount: number; failedSections: number }
  | { type: "professional_profile.cv_import.failed"; jobId: string; failure: CvImportFailure }
  | { type: "professional_profile.cv_import.section_failed"; jobId: string; section: CvModelSection; error: string }

export type CvImportServiceOptions = {
  repository: CvImportRepository
  readPdf: CvPdfReader
  model: CvModel | null
  limiter: (userId: string) => boolean
  schedule: (task: () => Promise<void>) => void
  clock?: () => Date
  onEvent?: (event: CvImportEvent) => void
}

export type CvImportReadResult = { ok: true; value: CvImportView | null } | { ok: false; error: "store_unavailable" }

type SectionGrounder = (source: CvSource, output: never) => unknown[] | { headline: string; summary: string }

const MODEL_SECTIONS = Object.keys(CV_MODEL_SCHEMAS) as CvModelSection[]

const GROUNDERS: Record<CvModelSection, SectionGrounder> = {
  profile: groundCvProfile,
  experiences: groundCvExperiences,
  education: groundCvEducation,
  skills: groundCvSkills,
  projects: groundCvProjects,
  languages: groundCvLanguages,
  certifications: groundCvCertifications,
}

const DEFAULT_FILE_NAME = "cv.pdf"

export function pendingSections(): CvSectionsProgress {
  return Object.fromEntries(
    CV_IMPORT_SECTIONS.map((section) => [section, { state: "pending", count: 0 }]),
  ) as CvSectionsProgress
}

export function cleanFileName(name: string) {
  const base = name.split(/[\\/]/u).at(-1) ?? ""
  const clean = base
    .normalize("NFC")
    .replace(/[\u0000-\u001F\u007F]/gu, "")
    .replace(/\s+/gu, " ")
    .trim()
  return clean === "" ? DEFAULT_FILE_NAME : clean.slice(0, CV_IMPORT_LIMITS.fileName)
}

function countOf(section: CvModelSection, grounded: ReturnType<SectionGrounder>) {
  if (Array.isArray(grounded)) return grounded.length
  return section === "profile" ? [grounded.headline, grounded.summary].filter(Boolean).length : 0
}

function isActive(record: CvImportRecord) {
  return (CV_IMPORT_ACTIVE_STATUSES as readonly string[]).includes(record.status)
}

async function eachWithConcurrency<T>(items: readonly T[], limit: number, task: (item: T) => Promise<void>) {
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const item = items[next]
      next += 1
      await task(item)
    }
  })
  await Promise.all(workers)
}

export function assembleProposal(results: Partial<Record<CvModelSection, unknown>>, links: CvImportProposal["links"]) {
  const profile = (results.profile ?? { headline: "", summary: "" }) as { headline: string; summary: string }
  return {
    headline: profile.headline,
    summary: profile.summary,
    experiences: (results.experiences ?? []) as CvImportProposal["experiences"],
    education: (results.education ?? []) as CvImportProposal["education"],
    skills: (results.skills ?? []) as CvImportProposal["skills"],
    projects: (results.projects ?? []) as CvImportProposal["projects"],
    languages: (results.languages ?? []) as CvImportProposal["languages"],
    certifications: (results.certifications ?? []) as CvImportProposal["certifications"],
    links,
  } satisfies CvImportProposal
}

export function proposalItemCount(proposal: CvImportProposal) {
  return (
    [proposal.headline, proposal.summary].filter(Boolean).length +
    proposal.experiences.length +
    proposal.education.length +
    proposal.skills.length +
    proposal.projects.length +
    proposal.languages.length +
    proposal.certifications.length +
    proposal.links.length
  )
}

export function createCvImportService({
  repository,
  readPdf,
  model,
  limiter,
  schedule,
  clock = () => new Date(),
  onEvent = () => undefined,
}: CvImportServiceOptions) {
  function emit(event: CvImportEvent) {
    try {
      onEvent(event)
    } catch {
      return
    }
  }

  function staleBefore() {
    return new Date(clock().getTime() - CV_IMPORT_LIMITS.staleAfterMs)
  }

  function toView(record: CvImportRecord): CvImportView {
    const interrupted = isActive(record) && record.updatedAt < staleBefore()
    return {
      id: record.id,
      status: interrupted ? "failed" : record.status,
      fileName: record.fileName,
      pageCount: record.pageCount,
      sections: record.sections,
      proposal: record.proposal,
      failure: interrupted ? "interrupted" : record.failure,
      startedAt: record.createdAt,
    }
  }

  async function fail(jobId: string, failure: CvImportFailure) {
    await repository.fail(jobId, failure).catch(() => false)
    emit({ type: "professional_profile.cv_import.failed", jobId, failure })
  }

  async function extractSection(
    jobId: string,
    section: CvModelSection,
    text: string,
    source: CvSource,
    extractor: CvModel,
  ): Promise<{ progress: CvSectionProgress; grounded: unknown }> {
    try {
      const output = await extractor.extract(section, text)
      const parsed = CV_MODEL_SCHEMAS[section].safeParse(output)
      if (!parsed.success) throw new TypeError("Model output did not match the section schema")
      const grounded = GROUNDERS[section](source, parsed.data as never)
      const count = countOf(section, grounded)
      return { progress: { state: count > 0 ? "done" : "empty", count }, grounded }
    } catch (error) {
      emit({
        type: "professional_profile.cv_import.section_failed",
        jobId,
        section,
        error: error instanceof Error ? error.name : "unknown",
      })
      return { progress: { state: "failed", count: 0 }, grounded: undefined }
    }
  }

  async function run(jobId: string, bytes: Uint8Array, extractor: CvModel) {
    const read = await readPdf(bytes).catch(() => ({ ok: false as const, error: "unreadable_pdf" as const }))
    if (!read.ok) return fail(jobId, read.error)
    if (!(await repository.markExtracting(jobId, read.value.pageCount))) return

    const redacted = redactCvText(read.value.text)
    const source = createCvSource(redacted.text, redacted.urls, clock())
    const links = profileLinksFrom(read.value.linkTargets, redacted)
    let alive = await repository.markSection(jobId, "links", {
      state: links.length > 0 ? "done" : "empty",
      count: links.length,
    })

    const results: Partial<Record<CvModelSection, unknown>> = {}
    let failedSections = 0
    await eachWithConcurrency(MODEL_SECTIONS, CV_IMPORT_LIMITS.concurrency, async (section) => {
      if (!alive) return
      const { progress, grounded } = await extractSection(jobId, section, redacted.text, source, extractor)
      if (progress.state === "failed") failedSections += 1
      else results[section] = grounded
      alive = (await repository.markSection(jobId, section as CvImportSection, progress)) && alive
    })
    if (!alive) return

    if (failedSections === MODEL_SECTIONS.length) return fail(jobId, "extraction_failed")
    const proposal = assembleProposal(results, links)
    const itemCount = proposalItemCount(proposal)
    if (itemCount === 0) return fail(jobId, "nothing_found")
    if (await repository.complete(jobId, proposal)) {
      emit({
        type: "professional_profile.cv_import.ready",
        jobId,
        pageCount: read.value.pageCount,
        itemCount,
        failedSections,
      })
    }
  }

  async function start(userId: string, upload: CvUpload): Promise<CvImportStartResult> {
    if (model === null) return { ok: false, error: "assist_not_configured" }
    if (upload.bytes.byteLength === 0) return { ok: false, error: "invalid_file" }
    if (upload.bytes.byteLength > CV_IMPORT_LIMITS.maxBytes) return { ok: false, error: "file_too_large" }
    if (!hasPdfSignature(upload.bytes)) return { ok: false, error: "not_a_pdf" }

    let existing: CvImportRecord | null
    try {
      existing = await repository.find(userId)
    } catch {
      return { ok: false, error: "store_unavailable" }
    }
    if (existing !== null && toView(existing).status !== "failed" && isActive(existing)) {
      return { ok: false, error: "import_in_progress" }
    }
    if (!limiter(userId)) return { ok: false, error: "rate_limited" }

    let job: CvImportRecord | null
    try {
      job = await repository.claim(
        { userId, fileName: cleanFileName(upload.name), sections: pendingSections() },
        staleBefore(),
      )
    } catch {
      return { ok: false, error: "store_unavailable" }
    }
    if (job === null) return { ok: false, error: "import_in_progress" }

    const jobId = job.id
    emit({ type: "professional_profile.cv_import.started", jobId, bytes: upload.bytes.byteLength })
    schedule(async () => {
      try {
        await run(jobId, upload.bytes, model)
      } catch {
        await fail(jobId, "extraction_failed")
      }
    })
    return { ok: true, value: toView(job) }
  }

  async function get(userId: string): Promise<CvImportReadResult> {
    try {
      const record = await repository.find(userId)
      if (record === null) return { ok: true, value: null }
      const expired = !isActive(record) && clock().getTime() - record.createdAt.getTime() > CV_IMPORT_LIMITS.retentionMs
      if (expired) {
        await repository.remove(userId)
        return { ok: true, value: null }
      }
      return { ok: true, value: toView(record) }
    } catch {
      return { ok: false, error: "store_unavailable" }
    }
  }

  async function dismiss(userId: string): Promise<{ ok: true } | { ok: false; error: "store_unavailable" }> {
    try {
      await repository.remove(userId)
      return { ok: true }
    } catch {
      return { ok: false, error: "store_unavailable" }
    }
  }

  return { start, get, dismiss }
}

export type CvImportService = ReturnType<typeof createCvImportService>
