import "server-only"
import type {
  DelegationResult,
  DelegationStatus,
  DelegationSubject,
  PolicyApprovalRecord,
  PolicyChange,
  PolicyChangeSink,
  PolicyContext,
  PolicyLanguage,
  PolicyResult,
  PolicyStatus,
  PolicyVersionRecord,
} from "@/modules/delegation/@types"
import { POLICY_DEFAULT_LANGUAGE, POLICY_MATERIAL_SECTIONS, POLICY_MIN_PAGES } from "@/modules/delegation/constants/policy"
import type { EligibleConnections } from "@/modules/delegation/server/delegation-service"
import { composePolicyDocument, policyWordCount } from "@/modules/delegation/server/policy-document"
import { renderPolicyPdf, type PolicyRenderInfo, type RenderedPolicy } from "@/modules/delegation/server/policy-pdf"
import type { PolicyRecords, PolicyRepository } from "@/modules/delegation/server/policy-repository"
import { buildPolicyStructure, contentHashOf, structureHashOf } from "@/modules/delegation/server/policy-structure"
import { approvePolicySchema, policyVersionIdSchema } from "@/modules/delegation/validators/delegation"

export type PolicyRenderer = (version: PolicyVersionRecord, info: PolicyRenderInfo) => RenderedPolicy

export type PolicyServiceOptions = {
  repository: PolicyRepository
  loadDelegationStatus: (userId: string, eligible: EligibleConnections) => Promise<DelegationResult<DelegationStatus>>
  render?: PolicyRenderer
  now?: () => Date
  onChange?: PolicyChangeSink
  onChangeFailure?: (change: PolicyChange, error: unknown) => void
  onStoreFailure?: (operation: PolicyStoreOperation, error: unknown) => void
}

export type PolicyStoreOperation = "list_records" | "find_version" | "insert_version" | "insert_approval"

export type PolicyFile = { bytes: Uint8Array; fileName: string; version: number }

const defaultRender: PolicyRenderer = (version, info) => renderPolicyPdf(version.document, version.structure, info)

function renderInfoOf(version: PolicyVersionRecord): PolicyRenderInfo {
  return { version: version.version, contentHash: version.contentHash, structureHash: version.structureHash, createdAt: version.createdAt }
}

function approvalOf(records: PolicyRecords, latest: PolicyVersionRecord | null): PolicyApprovalRecord | null {
  if (latest === null) return null
  return (
    records.approvals.findLast(
      (approval) => approval.policyVersionId === latest.id && approval.contentHash === latest.contentHash,
    ) ?? null
  )
}

export function policyStatusFromRecords(records: PolicyRecords, currentStructureHash: string | null): PolicyStatus {
  const latest = records.versions.at(-1) ?? null
  const approval = approvalOf(records, latest)
  const current = latest !== null && currentStructureHash !== null && latest.structureHash === currentStructureHash
  const previouslyApproved = records.approvals.length > 0
  const state =
    currentStructureHash === null
      ? "unavailable"
      : latest === null
        ? "not_generated"
        : !current
          ? "outdated"
          : approval !== null
            ? "approved"
            : "generated"
  return { state, latest, approval: current ? approval : null, current, previouslyApproved }
}

function hasEveryMaterialSection(sections: readonly string[]) {
  return POLICY_MATERIAL_SECTIONS.every((section) => sections.includes(section))
}

export function createPolicyService({
  repository,
  loadDelegationStatus,
  render = defaultRender,
  now = () => new Date(),
  onChange = () => undefined,
  onChangeFailure = () => undefined,
  onStoreFailure = () => undefined,
}: PolicyServiceOptions) {
  async function loadRecords(userId: string): Promise<PolicyRecords | null> {
    try {
      const records = await repository.listRecords(userId)
      return {
        versions: [...records.versions].sort((a, b) => a.sequence - b.sequence),
        approvals: [...records.approvals].sort((a, b) => a.sequence - b.sequence),
      }
    } catch (error) {
      onStoreFailure("list_records", error)
      return null
    }
  }

  async function publish(change: PolicyChange) {
    try {
      await onChange(change)
    } catch (error) {
      onChangeFailure(change, error)
    }
  }

  function languageOf(records: PolicyRecords): PolicyLanguage {
    return records.versions.at(-1)?.language ?? POLICY_DEFAULT_LANGUAGE
  }

  async function currentStructure(
    userId: string,
    context: PolicyContext | null,
    eligible: EligibleConnections,
    language: PolicyLanguage,
  ) {
    const delegation = await loadDelegationStatus(userId, eligible)
    if (!delegation.ok) return { ok: false as const }
    const structure = context === null ? null : buildPolicyStructure(context, delegation.value, language)
    return { ok: true as const, structure, hash: structure === null ? null : structureHashOf(structure) }
  }

  async function getStatus(
    userId: string,
    context: PolicyContext | null,
    eligible: EligibleConnections,
  ): Promise<PolicyResult<PolicyStatus>> {
    const records = await loadRecords(userId)
    if (records === null) return { ok: false, error: "policy_store_unavailable" }
    const current = await currentStructure(userId, context, eligible, languageOf(records))
    if (!current.ok) return { ok: false, error: "policy_store_unavailable" }
    return { ok: true, value: policyStatusFromRecords(records, current.hash) }
  }

  async function generate(
    subject: DelegationSubject,
    context: PolicyContext | null,
    eligible: EligibleConnections,
    language: PolicyLanguage,
  ): Promise<PolicyResult<PolicyStatus>> {
    const [records, current] = await Promise.all([
      loadRecords(subject.userId),
      currentStructure(subject.userId, context, eligible, language),
    ])
    if (records === null || !current.ok) return { ok: false, error: "policy_store_unavailable" }
    if (current.structure === null || current.hash === null) return { ok: false, error: "boundaries_incomplete" }

    const latest = records.versions.at(-1) ?? null
    if (latest?.structureHash === current.hash) return { ok: true, value: policyStatusFromRecords(records, current.hash) }

    const document = composePolicyDocument(current.structure)
    const contentHash = contentHashOf(current.structure, document)
    const version = (latest?.version ?? 0) + 1
    const draft = {
      userId: subject.userId,
      version,
      schemaVersion: current.structure.schemaVersion,
      generatorVersion: current.structure.generatorVersion,
      language: current.structure.language,
      structure: current.structure,
      document,
      structureHash: current.hash,
      contentHash,
      wordCount: policyWordCount(document),
      sessionId: subject.sessionId,
    }
    const { pageCount } = render(
      { ...draft, id: "", sequence: 0, pageCount: 0, createdAt: now() },
      { version, contentHash, structureHash: current.hash, createdAt: now() },
    )
    if (pageCount < POLICY_MIN_PAGES) return { ok: false, error: "policy_below_minimum" }

    let recorded: PolicyVersionRecord
    try {
      recorded = await repository.insertVersion({ ...draft, pageCount })
    } catch (error) {
      onStoreFailure("insert_version", error)
      return { ok: false, error: "policy_store_unavailable" }
    }
    records.versions.push(recorded)
    await publish({
      type: "delegation.policy_generated",
      userId: subject.userId,
      recordId: recorded.id,
      version: recorded.version,
      pageCount: recorded.pageCount,
      wordCount: recorded.wordCount,
    })
    return { ok: true, value: policyStatusFromRecords(records, current.hash) }
  }

  async function approve(
    subject: DelegationSubject,
    input: unknown,
    context: PolicyContext | null,
    eligible: EligibleConnections,
  ): Promise<PolicyResult<PolicyStatus>> {
    const parsed = approvePolicySchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input" }
    const { policyVersionId, contentHash, acknowledgedSections } = parsed.data

    const records = await loadRecords(subject.userId)
    if (records === null) return { ok: false, error: "policy_store_unavailable" }
    const current = await currentStructure(subject.userId, context, eligible, languageOf(records))
    if (!current.ok) return { ok: false, error: "policy_store_unavailable" }
    if (current.hash === null) return { ok: false, error: "boundaries_incomplete" }

    const status = policyStatusFromRecords(records, current.hash)
    const target = records.versions.find((version) => version.id === policyVersionId)
    if (target === undefined || status.latest === null) return { ok: false, error: "policy_not_found" }
    if (target.id !== status.latest.id || !status.current) return { ok: false, error: "policy_outdated" }
    if (target.contentHash !== contentHash) return { ok: false, error: "policy_hash_mismatch" }
    if (!hasEveryMaterialSection(acknowledgedSections)) return { ok: false, error: "acknowledgements_incomplete" }
    if (status.state === "approved") return { ok: true, value: status }

    let recorded: PolicyApprovalRecord
    try {
      recorded = await repository.insertApproval({
        userId: subject.userId,
        policyVersionId: target.id,
        policyVersion: target.version,
        contentHash: target.contentHash,
        acknowledgedSections: POLICY_MATERIAL_SECTIONS.filter((section) => acknowledgedSections.includes(section)),
        sessionId: subject.sessionId,
      })
    } catch (error) {
      onStoreFailure("insert_approval", error)
      return { ok: false, error: "policy_store_unavailable" }
    }
    records.approvals.push(recorded)
    await publish({
      type: "delegation.policy_approved",
      userId: subject.userId,
      recordId: recorded.id,
      policyVersionId: target.id,
      version: target.version,
    })
    return { ok: true, value: policyStatusFromRecords(records, current.hash) }
  }

  async function getFile(userId: string, versionId: string): Promise<PolicyResult<PolicyFile>> {
    if (!policyVersionIdSchema.safeParse(versionId).success) return { ok: false, error: "policy_not_found" }
    let version: PolicyVersionRecord | null
    try {
      version = await repository.findVersion(userId, versionId)
    } catch (error) {
      onStoreFailure("find_version", error)
      return { ok: false, error: "policy_store_unavailable" }
    }
    if (version === null) return { ok: false, error: "policy_not_found" }
    const { bytes } = render(version, renderInfoOf(version))
    return { ok: true, value: { bytes, fileName: `scout-delegation-policy-v${version.version}.pdf`, version: version.version } }
  }

  return { getStatus, generate, approve, getFile }
}

export type PolicyService = ReturnType<typeof createPolicyService>
