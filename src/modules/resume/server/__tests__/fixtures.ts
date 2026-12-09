import { createInMemoryDispatcher } from "@/lib/trigger/in-memory-dispatcher"
import { createInMemoryRunAccess } from "@/lib/trigger/run-access"
import { createInMemoryFileStorage } from "@/lib/uploadthing/in-memory-storage"
import type {
  ResumeApprovalRecord,
  ResumeEvent,
  ResumeGenerationRecord,
  ResumeProfileSnapshot,
  ResumeRenderRecord,
  ResumeVersionRecord,
  ResumeWordingModel,
} from "@/modules/resume/@types"
import { RESUME_GENERATION_ACTIVE_STATUSES } from "@/modules/resume/constants/resume"
import type { ResumeRepository } from "@/modules/resume/server/resume-repository"
import { createResumeService } from "@/modules/resume/server/resume-service"

export const USER_ID = "00000000-0000-4000-8000-000000000001"
export const OTHER_USER_ID = "00000000-0000-4000-8000-000000000002"
export const SESSION_ID = "00000000-0000-4000-8000-0000000000aa"
export const SUBJECT = { userId: USER_ID, sessionId: SESSION_ID, holderName: "Ada Lovelace" }
export const OTHER_SUBJECT = { userId: OTHER_USER_ID, sessionId: SESSION_ID, holderName: "Mallory" }

export const PROFILE_FACTS: ResumeProfileSnapshot["facts"] = {
  headline: "Backend engineer",
  summary: "Backend engineer focused on payment systems and reliable APIs.",
  experiences: [
    {
      id: "exp-1",
      title: "Backend Engineer",
      organization: "Acme Logistics",
      location: "Berlin",
      employmentType: "full_time",
      startMonth: "2019-03",
      endMonth: "2022-06",
      current: false,
      summary:
        "Built the order pipeline services.\n\n• Migrated the order pipeline to Kafka.\n• Cut processing time by 40%.",
    },
    {
      id: "exp-2",
      title: "Développeur web",
      organization: "Softonic",
      location: null,
      employmentType: null,
      startMonth: "2022-09",
      endMonth: null,
      current: true,
      summary: "Gère les équipes et communique avec les clients.",
    },
  ],
  education: [
    {
      id: "edu-1",
      institution: "TU Berlin",
      qualification: "MSc Computer Science",
      fieldOfStudy: "computing",
      startYear: 2016,
      endYear: 2018,
    },
  ],
  skills: [{ name: "Kafka" }, { name: "TypeScript" }, { name: "Kubernetes" }],
  projects: [
    {
      id: "proj-1",
      name: "Ledger",
      role: "Maintainer",
      url: "https://example.com/ledger",
      startMonth: "2021-01",
      endMonth: null,
      summary: "Open source ledger library.",
      skills: ["TypeScript"],
    },
  ],
  languages: [{ name: "French", level: "fluent" }],
  certifications: [
    {
      id: "cert-1",
      name: "CKA",
      issuer: "CNCF",
      issueMonth: "2023-05",
      expiryMonth: null,
      credentialUrl: null,
    },
  ],
  links: [{ kind: "github", url: "https://github.com/ada" }],
}

export const PROFILE: ResumeProfileSnapshot = {
  id: "00000000-0000-4000-8000-0000000000p1",
  version: 1,
  contentHash: "a".repeat(64),
  facts: PROFILE_FACTS,
}

export const UPDATED_PROFILE: ResumeProfileSnapshot = {
  id: "00000000-0000-4000-8000-0000000000p2",
  version: 2,
  contentHash: "b".repeat(64),
  facts: { ...PROFILE_FACTS, headline: "Senior backend engineer" },
}

let counter = 0

function nextId(prefix: string) {
  counter += 1
  return `00000000-0000-4000-8000-${prefix}${counter.toString().padStart(12 - prefix.length, "0")}`
}

export function createMemoryResumeRepository(clock: () => Date) {
  const versions: ResumeVersionRecord[] = []
  const generations: ResumeGenerationRecord[] = []
  const renders: ResumeRenderRecord[] = []
  const approvals: ResumeApprovalRecord[] = []

  const repository: ResumeRepository = {
    async listVersions(userId, kind) {
      return versions.filter((version) => version.userId === userId && version.kind === kind)
    },
    async findVersion(userId, id) {
      return versions.find((version) => version.userId === userId && version.id === id) ?? null
    },
    async findVersionByFingerprint(userId, fingerprint) {
      return versions.find((version) => version.userId === userId && version.fingerprint === fingerprint) ?? null
    },
    async insertVersion(version) {
      const conflict = versions.some(
        (existing) =>
          existing.userId === version.userId &&
          ((existing.kind === version.kind && existing.version === version.version) ||
            (version.fingerprint !== null && existing.fingerprint === version.fingerprint)),
      )
      if (conflict) return null
      const record = { ...version, id: nextId("a"), sequence: versions.length + 1, createdAt: clock() }
      versions.push(record)
      return record
    },
    async findGeneration(id) {
      return generations.find((generation) => generation.id === id) ?? null
    },
    async findActiveGeneration(userId, kind) {
      return (
        generations.find(
          (generation) =>
            generation.userId === userId &&
            generation.kind === kind &&
            (RESUME_GENERATION_ACTIVE_STATUSES as readonly string[]).includes(generation.status),
        ) ?? null
      )
    },
    async latestGeneration(userId, kind) {
      return generations.filter((generation) => generation.userId === userId && generation.kind === kind).at(-1) ?? null
    },
    async countGenerationsSince(userId, since, assistance) {
      return generations.filter(
        (generation) => generation.userId === userId && generation.assistance === assistance && generation.createdAt >= since,
      ).length
    },
    async insertGeneration(generation) {
      if (await repository.findActiveGeneration(generation.userId, generation.kind)) return null
      const record: ResumeGenerationRecord = {
        ...generation,
        id: nextId("b"),
        status: "queued",
        stage: "queued",
        resumeVersionId: null,
        runId: null,
        failure: null,
        createdAt: clock(),
        updatedAt: clock(),
      }
      generations.push(record)
      return record
    },
    async updateGeneration(id, from, patch) {
      const record = generations.find((generation) => generation.id === id)
      if (record === undefined || !from.includes(record.status)) return false
      Object.assign(record, patch, { updatedAt: clock() })
      return true
    },
    async failStaleGenerations(userId, kind, before) {
      let changed = 0
      for (const record of generations) {
        if (
          record.userId === userId &&
          record.kind === kind &&
          (RESUME_GENERATION_ACTIVE_STATUSES as readonly string[]).includes(record.status) &&
          record.updatedAt < before
        ) {
          Object.assign(record, { status: "failed", stage: "failed", failure: "interrupted", updatedAt: clock() })
          changed += 1
        }
      }
      return changed
    },
    async findRender(id) {
      return renders.find((render) => render.id === id) ?? null
    },
    async findRenderForVersion(userId, resumeVersionId) {
      return renders.find((render) => render.userId === userId && render.resumeVersionId === resumeVersionId) ?? null
    },
    async findReadyRenderByFingerprint(userId, renderFingerprint) {
      return (
        renders.find(
          (render) => render.userId === userId && render.renderFingerprint === renderFingerprint && render.status === "ready",
        ) ?? null
      )
    },
    async ensureRender(render) {
      const existing = renders.find((candidate) => candidate.resumeVersionId === render.resumeVersionId)
      if (existing) return existing
      const record: ResumeRenderRecord = {
        ...render,
        id: nextId("c"),
        status: "queued",
        fileKey: null,
        fileHash: null,
        byteSize: null,
        pageCount: null,
        runId: null,
        failure: null,
        createdAt: clock(),
        updatedAt: clock(),
      }
      renders.push(record)
      return record
    },
    async updateRender(id, from, patch) {
      const record = renders.find((render) => render.id === id)
      if (record === undefined || !from.includes(record.status)) return false
      record.status = patch.status
      if (patch.runId !== undefined) record.runId = patch.runId
      if (patch.failure !== undefined) record.failure = patch.failure
      if (patch.file) Object.assign(record, patch.file)
      record.updatedAt = clock()
      return true
    },
    async listApprovals(userId, kind) {
      return approvals.filter((approval) => approval.userId === userId && approval.kind === kind)
    },
    async insertApproval(approval) {
      if (approvals.some((existing) => existing.resumeVersionId === approval.resumeVersionId)) return null
      const record = { ...approval, id: nextId("d"), sequence: approvals.length + 1, approvedAt: clock() }
      approvals.push(record)
      return record
    },
  }

  return { repository, versions, generations, renders, approvals }
}

export type SetupOptions = {
  wording?: ResumeWordingModel | null
  inferenceAllowed?: boolean
  downloadUrlSeconds?: number | null
  storageConfigured?: boolean
}

export function setupResume(options: SetupOptions = {}) {
  let now = new Date("2026-12-09T10:00:00.000Z")
  const clock = () => now
  const store = createMemoryResumeRepository(clock)
  const profiles = new Map<string, ResumeProfileSnapshot>([[USER_ID, PROFILE]])
  const versions = new Map<string, ResumeProfileSnapshot>([
    [PROFILE.id, PROFILE],
    [UPDATED_PROFILE.id, UPDATED_PROFILE],
  ])
  const owners = new Map<string, string>([
    [PROFILE.id, USER_ID],
    [UPDATED_PROFILE.id, USER_ID],
  ])
  const dispatcher = createInMemoryDispatcher()
  const storage = createInMemoryFileStorage(clock)
  const runAccess = createInMemoryRunAccess(clock)
  const events: ResumeEvent[] = []
  let inferenceAllowed = options.inferenceAllowed ?? true

  const service = createResumeService({
    repository: store.repository,
    profiles: {
      current: async (userId) => profiles.get(userId) ?? null,
      version: async (userId, id) => (owners.get(id) === userId ? (versions.get(id) ?? null) : null),
    },
    inference: { allowed: async () => inferenceAllowed },
    wording:
      options.wording === undefined || options.wording === null
        ? null
        : { model: options.wording, modelKey: "test-model" },
    dispatcher,
    storage:
      options.storageConfigured === false
        ? { ...storage, uploadPrivateFile: async () => ({ ok: false, reason: "unconfigured" }) }
        : storage,
    runAccess,
    downloadUrlSeconds: options.downloadUrlSeconds === undefined ? 300 : options.downloadUrlSeconds,
    clock,
    onEvent: (event) => events.push(event),
  })

  return {
    service,
    store,
    dispatcher,
    storage,
    runAccess,
    events,
    setProfile: (profile: ResumeProfileSnapshot | null) => {
      if (profile === null) profiles.delete(USER_ID)
      else profiles.set(USER_ID, profile)
    },
    setInferenceAllowed: (value: boolean) => {
      inferenceAllowed = value
    },
    advance: (ms: number) => {
      now = new Date(now.getTime() + ms)
    },
  }
}
