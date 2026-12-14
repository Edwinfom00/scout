import { beforeEach, describe, expect, it, vi } from "vitest"
import type {
  DelegationMode,
  DelegationStatus,
  NewPolicyApproval,
  NewPolicyVersion,
  PolicyApprovalRecord,
  PolicyContext,
  PolicyVersionRecord,
} from "@/modules/delegation/@types"
import { POLICY_MATERIAL_SECTIONS, POLICY_MIN_PAGES, POLICY_SECTION_KEYS } from "@/modules/delegation/constants/policy"
import { statusFromDelegationRecords } from "@/modules/delegation/server/delegation-service"
import { composePolicyDocument, policyWordCount } from "@/modules/delegation/server/policy-document"
import { renderPolicyPdf } from "@/modules/delegation/server/policy-pdf"
import type { PolicyRepository } from "@/modules/delegation/server/policy-repository"
import { createPolicyService, policyStatusFromRecords } from "@/modules/delegation/server/policy-service"
import { buildPolicyStructure, structureHashOf } from "@/modules/delegation/server/policy-structure"
import { generatePolicySchema } from "@/modules/delegation/validators/delegation"

const subject = { userId: "user_1", sessionId: "session_1" }

const CONTEXT: PolicyContext = {
  holder: { name: "Ada Lovelace" },
  aiProcessing: "granted",
  evidence: {
    profileVersion: 3,
    headline: "Senior product designer",
    experienceCount: 4,
    educationCount: 2,
    certificationCount: 1,
    languageCount: 2,
    skills: ["Figma", "Design systems", "User research"],
    resume: { contentHash: "a".repeat(64) },
  },
  career: {
    version: 1,
    roles: [{ title: "Product Designer", alternativeTitles: ["UX Designer"], seniority: ["senior", "lead"], priority: "primary" }],
    employmentTypes: ["full_time"],
    industries: ["Software"],
    skills: ["Prototyping"],
    compensation: { currency: "EUR", period: "year", minimum: 65000, target: 80000, unpublished: "review" },
    exclusions: { keywords: ["intern"], organizations: ["Acme"], industries: ["Gambling"] },
  },
  geography: {
    version: 2,
    workArrangements: ["hybrid", "remote"],
    destinations: [{ name: "Lyon", countryCode: "FR", radiusKm: 30, priority: "primary", arrangements: ["hybrid"] }],
    avoided: [{ name: "Paris", radiusKm: null }],
    remoteCountries: ["FR", "DE"],
    relocation: { stance: "discuss", countries: ["DE"] },
    workAuthorizations: [{ countryCode: "FR", status: "authorized" }],
    unknownSponsorship: "review",
  },
  tools: [{ toolkit: "gmail", name: "Gmail", decision: "connected", access: ["read", "act"] }],
  templates: [
    {
      templateKey: "recruiter_outreach",
      name: "Recruiter outreach",
      purpose: "outreach",
      version: 1,
      language: "en",
      allowedModes: ["copilot", "autopilot"],
      contentHash: "b".repeat(64),
    },
  ],
}

const GMAIL = [{ connection: "gmail", connectionRecordId: "connection_1" }] as const

function delegationStatus(mode: DelegationMode | null, grant = false): DelegationStatus {
  const createdAt = new Date("2026-12-01T00:00:00Z")
  return statusFromDelegationRecords(
    {
      modes: mode ? [{ id: "mode_1", sequence: 1, userId: "user_1", mode, catalogVersion: "1", sessionId: null, createdAt }] : [],
      decisions:
        mode === "autopilot"
          ? [
              {
                id: "dec_1",
                sequence: 2,
                userId: "user_1",
                actionClass: "email.send",
                connection: "gmail",
                connectionRecordId: grant ? "connection_1" : null,
                decision: grant ? "granted" : "withheld",
                dailyLimit: grant ? 3 : null,
                disclosureVersion: "1",
                disclosureHash: "c".repeat(64),
                sessionId: null,
                createdAt,
              },
            ]
          : [],
    },
    GMAIL,
  )
}

function memoryRepository() {
  const versions: PolicyVersionRecord[] = []
  const approvals: PolicyApprovalRecord[] = []
  let sequence = 0
  let failing = false
  const repository: PolicyRepository = {
    async listRecords(userId) {
      if (failing) throw new Error("store down")
      return { versions: versions.filter((row) => row.userId === userId), approvals: approvals.filter((row) => row.userId === userId) }
    },
    async findVersion(userId, versionId) {
      return versions.find((row) => row.userId === userId && row.id === versionId) ?? null
    },
    async insertVersion(record: NewPolicyVersion) {
      if (failing) throw new Error("store down")
      sequence += 1
      const stored = { ...record, id: `00000000-0000-4000-8000-00000000000${sequence}`, sequence, createdAt: new Date() }
      versions.push(stored)
      return stored
    },
    async insertApproval(record: NewPolicyApproval) {
      if (failing) throw new Error("store down")
      sequence += 1
      const stored = { ...record, id: `approval_${sequence}`, sequence, createdAt: new Date() }
      approvals.push(stored)
      return stored
    },
  }
  return { repository, versions, approvals, fail: () => (failing = true) }
}

let store: ReturnType<typeof memoryRepository>
let status: DelegationStatus
const onChange = vi.fn()

function service() {
  return createPolicyService({
    repository: store.repository,
    loadDelegationStatus: async () => ({ ok: true, value: status }),
    onChange,
  })
}

function approvalInput(version: PolicyVersionRecord, sections: readonly string[] = POLICY_MATERIAL_SECTIONS) {
  return { policyVersionId: version.id, contentHash: version.contentHash, acknowledgedSections: [...sections] }
}

beforeEach(() => {
  store = memoryRepository()
  status = delegationStatus("autopilot", true)
  onChange.mockReset()
})

describe("policy document", () => {
  it("contains all sixteen required sections in order with numbered rules", () => {
    const structure = buildPolicyStructure(CONTEXT, status, "en")!
    const document = composePolicyDocument(structure)
    expect(document.sections.map((section) => section.key)).toEqual([...POLICY_SECTION_KEYS])
    expect(document.sections.map((section) => section.number)).toEqual(POLICY_SECTION_KEYS.map((_, index) => index + 1))
    const authority = document.sections.find((section) => section.key === "authority_matrix")!
    const ruleIds = authority.blocks.flatMap((block) => (block.kind === "rules" ? block.items.map((item) => item.id) : []))
    expect(ruleIds[0]).toBe("10.1")
  })

  it("renders at least the ten-page minimum with more than four thousand words", () => {
    const structure = buildPolicyStructure(CONTEXT, status, "en")!
    const document = composePolicyDocument(structure)
    const rendered = renderPolicyPdf(document, structure, {
      version: 1,
      contentHash: "d".repeat(64),
      structureHash: structureHashOf(structure),
      createdAt: new Date("2026-12-14T00:00:00Z"),
    })
    expect(rendered.pageCount).toBeGreaterThanOrEqual(POLICY_MIN_PAGES)
    expect(policyWordCount(document)).toBeGreaterThan(4000)
    expect(Buffer.from(rendered.bytes.slice(0, 8)).toString("latin1")).toBe("%PDF-1.4")
  })

  it("reflects the granted action and its ceiling", () => {
    const structure = buildPolicyStructure(CONTEXT, status, "en")!
    expect(structure.authority.actions.find((action) => action.connection === "gmail")).toMatchObject({ state: "granted", dailyLimit: 3 })
    const text = JSON.stringify(composePolicyDocument(structure))
    expect(text).toContain("Send email via Gmail up to 3 per day")
  })

  it("is deterministic for the same inputs and changes when an input changes", () => {
    const first = structureHashOf(buildPolicyStructure(CONTEXT, status, "en")!)
    expect(structureHashOf(buildPolicyStructure(CONTEXT, status, "en")!)).toBe(first)
    const changed = { ...CONTEXT, career: { ...CONTEXT.career, version: 2 } }
    expect(structureHashOf(buildPolicyStructure(changed, status, "en")!)).not.toBe(first)
    expect(structureHashOf(buildPolicyStructure(CONTEXT, delegationStatus("copilot"), "en")!)).not.toBe(first)
  })

  it("cannot be built before the boundaries are set", () => {
    expect(buildPolicyStructure(CONTEXT, delegationStatus(null), "en")).toBeNull()
    const undecided = statusFromDelegationRecords({ modes: [delegationStatus("autopilot").mode!], decisions: [] }, GMAIL)
    expect(undecided.state).toBe("incomplete")
    expect(buildPolicyStructure(CONTEXT, undecided, "en")).toBeNull()
  })
})

describe("generatePolicySchema", () => {
  it("accepts only supported languages", () => {
    expect(generatePolicySchema.safeParse({ language: "fr" }).success).toBe(true)
    expect(generatePolicySchema.safeParse({ language: "de" }).success).toBe(false)
    expect(generatePolicySchema.safeParse({}).success).toBe(false)
  })
})

describe("french policy", () => {
  it("writes every section in French and still meets the page minimum", () => {
    const structure = buildPolicyStructure(CONTEXT, status, "fr")!
    const document = composePolicyDocument(structure)
    expect(document.title).toBe("Politique de délégation à l’IA")
    expect(document.sections).toHaveLength(POLICY_SECTION_KEYS.length)
    expect(JSON.stringify(document)).toContain("Envoyer des e-mails via Gmail jusqu’à 3 par jour")
    const rendered = renderPolicyPdf(document, structure, {
      version: 1,
      contentHash: "d".repeat(64),
      structureHash: structureHashOf(structure),
      createdAt: new Date("2026-12-14T00:00:00Z"),
    })
    expect(rendered.pageCount).toBeGreaterThanOrEqual(POLICY_MIN_PAGES)
    expect(policyWordCount(document)).toBeGreaterThan(4000)
  })

  it("keeps the same rules in both languages", () => {
    const english = composePolicyDocument(buildPolicyStructure(CONTEXT, status, "en")!)
    const french = composePolicyDocument(buildPolicyStructure(CONTEXT, status, "fr")!)
    const ruleIds = (document: typeof english) =>
      document.sections.flatMap((section) => section.blocks.flatMap((block) => (block.kind === "rules" ? block.items.map((item) => item.id) : [])))
    expect(ruleIds(french)).toEqual(ruleIds(english))
  })

  it("creates a new version when written in another language and keeps the approval otherwise", async () => {
    await service().generate(subject, CONTEXT, GMAIL, "en")
    await service().approve(subject, approvalInput(store.versions[0]), CONTEXT, GMAIL)
    const before = await service().getStatus(subject.userId, CONTEXT, GMAIL)
    expect(before.ok && before.value.state).toBe("approved")
    await service().generate(subject, CONTEXT, GMAIL, "fr")
    expect(store.versions.map((version) => version.language)).toEqual(["en", "fr"])
    const after = await service().getStatus(subject.userId, CONTEXT, GMAIL)
    expect(after.ok && after.value).toMatchObject({ state: "generated", previouslyApproved: true })
  })
})

describe("generate", () => {
  it("records a version with hashes, page count, and word count", async () => {
    const result = await service().generate(subject, CONTEXT, GMAIL, "en")
    expect(result.ok && result.value.state).toBe("generated")
    const [version] = store.versions
    expect(version.version).toBe(1)
    expect(version.contentHash).toMatch(/^[0-9a-f]{64}$/)
    expect(version.pageCount).toBeGreaterThanOrEqual(POLICY_MIN_PAGES)
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ type: "delegation.policy_generated", version: 1 }))
  })

  it("reuses the latest version when nothing changed", async () => {
    await service().generate(subject, CONTEXT, GMAIL, "en")
    await service().generate(subject, CONTEXT, GMAIL, "en")
    expect(store.versions).toHaveLength(1)
  })

  it("creates a new version after an input changes", async () => {
    await service().generate(subject, CONTEXT, GMAIL, "en")
    status = delegationStatus("copilot")
    await service().generate(subject, CONTEXT, GMAIL, "en")
    expect(store.versions.map((version) => version.version)).toEqual([1, 2])
  })

  it("refuses when boundaries or context are missing", async () => {
    status = delegationStatus(null)
    expect(await service().generate(subject, CONTEXT, GMAIL, "en")).toEqual({ ok: false, error: "boundaries_incomplete" })
    status = delegationStatus("copilot")
    expect(await service().generate(subject, null, GMAIL, "en")).toEqual({ ok: false, error: "boundaries_incomplete" })
  })

  it("refuses a rendering below the page minimum", async () => {
    const short = createPolicyService({
      repository: store.repository,
      loadDelegationStatus: async () => ({ ok: true, value: status }),
      render: () => ({ bytes: new Uint8Array(), pageCount: POLICY_MIN_PAGES - 1 }),
    })
    expect(await short.generate(subject, CONTEXT, GMAIL, "en")).toEqual({ ok: false, error: "policy_below_minimum" })
    expect(store.versions).toHaveLength(0)
  })

  it("reports an unavailable store", async () => {
    store.fail()
    expect(await service().generate(subject, CONTEXT, GMAIL, "en")).toEqual({ ok: false, error: "policy_store_unavailable" })
  })
})

describe("approve", () => {
  it("approves the exact current version after every material acknowledgement", async () => {
    await service().generate(subject, CONTEXT, GMAIL, "en")
    const result = await service().approve(subject, approvalInput(store.versions[0]), CONTEXT, GMAIL)
    expect(result.ok && result.value.state).toBe("approved")
    expect(store.approvals[0]).toMatchObject({ policyVersion: 1, contentHash: store.versions[0].contentHash })
  })

  it("requires every material section", async () => {
    await service().generate(subject, CONTEXT, GMAIL, "en")
    const result = await service().approve(subject, approvalInput(store.versions[0], ["communication"]), CONTEXT, GMAIL)
    expect(result).toEqual({ ok: false, error: "acknowledgements_incomplete" })
    expect(store.approvals).toHaveLength(0)
  })

  it("rejects a hash that does not match", async () => {
    await service().generate(subject, CONTEXT, GMAIL, "en")
    const input = { ...approvalInput(store.versions[0]), contentHash: "e".repeat(64) }
    expect(await service().approve(subject, input, CONTEXT, GMAIL)).toEqual({ ok: false, error: "policy_hash_mismatch" })
  })

  it("rejects an outdated version", async () => {
    await service().generate(subject, CONTEXT, GMAIL, "en")
    status = delegationStatus("copilot")
    expect(await service().approve(subject, approvalInput(store.versions[0]), CONTEXT, GMAIL)).toEqual({
      ok: false,
      error: "policy_outdated",
    })
  })

  it("rejects an unknown version and malformed input", async () => {
    await service().generate(subject, CONTEXT, GMAIL, "en")
    const input = { ...approvalInput(store.versions[0]), policyVersionId: "00000000-0000-4000-8000-000000000999" }
    expect(await service().approve(subject, input, CONTEXT, GMAIL)).toEqual({ ok: false, error: "policy_not_found" })
    expect(await service().approve(subject, { policyVersionId: "x" }, CONTEXT, GMAIL)).toEqual({ ok: false, error: "invalid_input" })
  })

  it("invalidates an approval when inputs change", async () => {
    await service().generate(subject, CONTEXT, GMAIL, "en")
    await service().approve(subject, approvalInput(store.versions[0]), CONTEXT, GMAIL)
    status = delegationStatus("copilot")
    const result = await service().getStatus(subject.userId, CONTEXT, GMAIL)
    expect(result.ok && result.value).toMatchObject({ state: "outdated", approval: null, previouslyApproved: true })
  })
})

describe("policyStatusFromRecords", () => {
  it("is unavailable without a current structure", () => {
    expect(policyStatusFromRecords({ versions: [], approvals: [] }, null).state).toBe("unavailable")
    expect(policyStatusFromRecords({ versions: [], approvals: [] }, "f".repeat(64)).state).toBe("not_generated")
  })
})

describe("getFile", () => {
  it("renders the stored version as a PDF for its owner only", async () => {
    await service().generate(subject, CONTEXT, GMAIL, "en")
    const file = await service().getFile(subject.userId, store.versions[0].id)
    expect(file.ok && file.value.fileName).toBe("scout-delegation-policy-v1.pdf")
    expect(await service().getFile("someone_else", store.versions[0].id)).toEqual({ ok: false, error: "policy_not_found" })
  })
})
