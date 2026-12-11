import "server-only"
import type {
  TemplatesChange,
  TemplatesChangeSink,
  TemplatesResult,
  TemplatesStatus,
  TemplatesSubject,
  TemplateState,
  TemplateVersionRecord,
} from "@/modules/templates/@types"
import { TEMPLATE_CATALOG_VERSION, TEMPLATE_KEYS, TEMPLATE_PURPOSES } from "@/modules/templates/constants/templates"
import { computeTemplateHash, toTemplateContent } from "@/modules/templates/server/template-content"
import type { TemplateRepository } from "@/modules/templates/server/template-repository"
import { templateInputSchema, toTemplateIssues } from "@/modules/templates/validators/template"

export type TemplatesServiceOptions = {
  repository: TemplateRepository
  onChange?: TemplatesChangeSink
  onChangeFailure?: (change: TemplatesChange, error: unknown) => void
}

export function statusFromTemplateVersions(versions: readonly TemplateVersionRecord[]): TemplatesStatus {
  const templates: TemplateState[] = TEMPLATE_KEYS.map((templateKey) => {
    const current = versions.findLast((version) => version.templateKey === templateKey) ?? null
    return {
      templateKey,
      purpose: TEMPLATE_PURPOSES[templateKey],
      current,
      reviewed: current !== null && current.catalogVersion === TEMPLATE_CATALOG_VERSION,
    }
  })
  const state = templates.every((template) => template.reviewed)
    ? "reviewed"
    : templates.some((template) => template.current !== null)
      ? "in_progress"
      : "not_reviewed"
  return { state, catalogVersion: TEMPLATE_CATALOG_VERSION, templates }
}

export function createTemplatesService({
  repository,
  onChange = () => undefined,
  onChangeFailure = () => undefined,
}: TemplatesServiceOptions) {
  async function loadVersions(userId: string): Promise<TemplateVersionRecord[] | null> {
    try {
      const versions = await repository.listVersions(userId)
      return [...versions].sort((a, b) => a.sequence - b.sequence)
    } catch {
      return null
    }
  }

  async function publish(change: TemplatesChange) {
    try {
      await onChange(change)
    } catch (error) {
      onChangeFailure(change, error)
    }
  }

  async function getStatus(userId: string): Promise<TemplatesResult<TemplatesStatus>> {
    const versions = await loadVersions(userId)
    if (versions === null) return { ok: false, error: "templates_store_unavailable" }
    return { ok: true, value: statusFromTemplateVersions(versions) }
  }

  async function confirm(subject: TemplatesSubject, input: unknown): Promise<TemplatesResult<TemplateVersionRecord>> {
    const parsed = templateInputSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input", issues: toTemplateIssues(parsed.error) }

    const content = toTemplateContent(parsed.data)
    const contentHash = computeTemplateHash(content)
    const versions = await loadVersions(subject.userId)
    if (versions === null) return { ok: false, error: "templates_store_unavailable" }

    const latest = versions.findLast((version) => version.templateKey === content.templateKey)
    if (latest !== undefined && latest.contentHash === contentHash) return { ok: true, value: latest }

    let recorded: TemplateVersionRecord
    try {
      recorded = await repository.insertVersion({
        ...content,
        userId: subject.userId,
        version: (latest?.version ?? 0) + 1,
        catalogVersion: TEMPLATE_CATALOG_VERSION,
        contentHash,
        sessionId: subject.sessionId,
      })
    } catch {
      return { ok: false, error: "templates_store_unavailable" }
    }

    await publish({
      type: "templates.version_confirmed",
      userId: subject.userId,
      templateVersionId: recorded.id,
      templateKey: recorded.templateKey,
      version: recorded.version,
      language: recorded.language,
      allowedModes: recorded.allowedModes,
    })
    return { ok: true, value: recorded }
  }

  return { getStatus, confirm }
}

export type TemplatesService = ReturnType<typeof createTemplatesService>
