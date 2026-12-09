import "server-only"
import { and, asc, count, desc, eq, gte, inArray, lt } from "drizzle-orm"
import type { Database } from "@/db"
import { resumeApproval, resumeGeneration, resumeRender, resumeVersion } from "@/db/resume-schema"
import type {
  CompletedResumeRender,
  NewResumeApproval,
  NewResumeGeneration,
  NewResumeRender,
  NewResumeVersion,
  ResumeApprovalRecord,
  ResumeAssistance,
  ResumeGenerationFailure,
  ResumeGenerationRecord,
  ResumeGenerationStatus,
  ResumeKind,
  ResumeRenderFailure,
  ResumeRenderRecord,
  ResumeRenderStatus,
  ResumeStage,
  ResumeVersionRecord,
} from "@/modules/resume/@types"
import { RESUME_GENERATION_ACTIVE_STATUSES } from "@/modules/resume/constants/resume"

export type GenerationPatch = {
  status?: ResumeGenerationStatus
  stage?: ResumeStage
  resumeVersionId?: string
  runId?: string
  failure?: ResumeGenerationFailure
}

export type RenderPatch = {
  status: ResumeRenderStatus
  runId?: string
  failure?: ResumeRenderFailure | null
  file?: CompletedResumeRender
}

export type ResumeRepository = {
  listVersions(userId: string, kind: ResumeKind): Promise<ResumeVersionRecord[]>
  findVersion(userId: string, id: string): Promise<ResumeVersionRecord | null>
  findVersionByFingerprint(userId: string, fingerprint: string): Promise<ResumeVersionRecord | null>
  insertVersion(version: NewResumeVersion): Promise<ResumeVersionRecord | null>

  findGeneration(id: string): Promise<ResumeGenerationRecord | null>
  findActiveGeneration(userId: string, kind: ResumeKind): Promise<ResumeGenerationRecord | null>
  latestGeneration(userId: string, kind: ResumeKind): Promise<ResumeGenerationRecord | null>
  countGenerationsSince(userId: string, since: Date, assistance: ResumeAssistance): Promise<number>
  insertGeneration(generation: NewResumeGeneration): Promise<ResumeGenerationRecord | null>
  updateGeneration(id: string, from: readonly ResumeGenerationStatus[], patch: GenerationPatch): Promise<boolean>
  failStaleGenerations(userId: string, kind: ResumeKind, before: Date): Promise<number>

  findRender(id: string): Promise<ResumeRenderRecord | null>
  findRenderForVersion(userId: string, resumeVersionId: string): Promise<ResumeRenderRecord | null>
  findReadyRenderByFingerprint(userId: string, renderFingerprint: string): Promise<ResumeRenderRecord | null>
  ensureRender(render: NewResumeRender): Promise<ResumeRenderRecord>
  updateRender(id: string, from: readonly ResumeRenderStatus[], patch: RenderPatch): Promise<boolean>

  listApprovals(userId: string, kind: ResumeKind): Promise<ResumeApprovalRecord[]>
  insertApproval(approval: NewResumeApproval): Promise<ResumeApprovalRecord | null>
}

type VersionRow = typeof resumeVersion.$inferSelect
type GenerationRow = typeof resumeGeneration.$inferSelect
type RenderRow = typeof resumeRender.$inferSelect
type ApprovalRow = typeof resumeApproval.$inferSelect

const UNIQUE_VIOLATION = "23505"

export function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error
  for (let depth = 0; depth < 4 && current !== null && typeof current === "object"; depth += 1) {
    if ((current as { code?: unknown }).code === UNIQUE_VIOLATION) return true
    current = (current as { cause?: unknown }).cause
  }
  return false
}

function toVersion(row: VersionRow): ResumeVersionRecord {
  return { ...row }
}

function toGeneration(row: GenerationRow): ResumeGenerationRecord {
  return { ...row }
}

function toRender(row: RenderRow): ResumeRenderRecord {
  return { ...row }
}

function toApproval(row: ApprovalRow): ResumeApprovalRecord {
  return { ...row }
}

export function createDrizzleResumeRepository(db: Database): ResumeRepository {
  async function firstVersion(where: ReturnType<typeof and>) {
    const [row] = await db.select().from(resumeVersion).where(where).limit(1)
    return row ? toVersion(row) : null
  }

  return {
    async listVersions(userId, kind) {
      const rows = await db
        .select()
        .from(resumeVersion)
        .where(and(eq(resumeVersion.userId, userId), eq(resumeVersion.kind, kind)))
        .orderBy(asc(resumeVersion.sequence))
      return rows.map(toVersion)
    },

    findVersion: (userId, id) => firstVersion(and(eq(resumeVersion.userId, userId), eq(resumeVersion.id, id))),

    findVersionByFingerprint: (userId, fingerprint) =>
      firstVersion(and(eq(resumeVersion.userId, userId), eq(resumeVersion.fingerprint, fingerprint))),

    async insertVersion(version) {
      try {
        const [row] = await db.insert(resumeVersion).values(version).returning()
        return toVersion(row)
      } catch (error) {
        if (isUniqueViolation(error)) return null
        throw error
      }
    },

    async findGeneration(id) {
      const [row] = await db.select().from(resumeGeneration).where(eq(resumeGeneration.id, id)).limit(1)
      return row ? toGeneration(row) : null
    },

    async findActiveGeneration(userId, kind) {
      const [row] = await db
        .select()
        .from(resumeGeneration)
        .where(
          and(
            eq(resumeGeneration.userId, userId),
            eq(resumeGeneration.kind, kind),
            inArray(resumeGeneration.status, [...RESUME_GENERATION_ACTIVE_STATUSES]),
          ),
        )
        .limit(1)
      return row ? toGeneration(row) : null
    },

    async latestGeneration(userId, kind) {
      const [row] = await db
        .select()
        .from(resumeGeneration)
        .where(and(eq(resumeGeneration.userId, userId), eq(resumeGeneration.kind, kind)))
        .orderBy(desc(resumeGeneration.createdAt))
        .limit(1)
      return row ? toGeneration(row) : null
    },

    async countGenerationsSince(userId, since, assistance) {
      const [row] = await db
        .select({ value: count() })
        .from(resumeGeneration)
        .where(
          and(
            eq(resumeGeneration.userId, userId),
            eq(resumeGeneration.assistance, assistance),
            gte(resumeGeneration.createdAt, since),
          ),
        )
      return row?.value ?? 0
    },

    async insertGeneration(generation) {
      try {
        const [row] = await db
          .insert(resumeGeneration)
          .values({ ...generation, status: "queued", stage: "queued" })
          .returning()
        return toGeneration(row)
      } catch (error) {
        if (isUniqueViolation(error)) return null
        throw error
      }
    },

    async updateGeneration(id, from, patch) {
      const rows = await db
        .update(resumeGeneration)
        .set({ ...patch, updatedAt: new Date() })
        .where(and(eq(resumeGeneration.id, id), inArray(resumeGeneration.status, [...from])))
        .returning({ id: resumeGeneration.id })
      return rows.length > 0
    },

    async failStaleGenerations(userId, kind, before) {
      const rows = await db
        .update(resumeGeneration)
        .set({ status: "failed", stage: "failed", failure: "interrupted", updatedAt: new Date() })
        .where(
          and(
            eq(resumeGeneration.userId, userId),
            eq(resumeGeneration.kind, kind),
            inArray(resumeGeneration.status, [...RESUME_GENERATION_ACTIVE_STATUSES]),
            lt(resumeGeneration.updatedAt, before),
          ),
        )
        .returning({ id: resumeGeneration.id })
      return rows.length
    },

    async findRender(id) {
      const [row] = await db.select().from(resumeRender).where(eq(resumeRender.id, id)).limit(1)
      return row ? toRender(row) : null
    },

    async findRenderForVersion(userId, resumeVersionId) {
      const [row] = await db
        .select()
        .from(resumeRender)
        .where(and(eq(resumeRender.userId, userId), eq(resumeRender.resumeVersionId, resumeVersionId)))
        .limit(1)
      return row ? toRender(row) : null
    },

    async findReadyRenderByFingerprint(userId, renderFingerprint) {
      const [row] = await db
        .select()
        .from(resumeRender)
        .where(
          and(
            eq(resumeRender.userId, userId),
            eq(resumeRender.renderFingerprint, renderFingerprint),
            eq(resumeRender.status, "ready"),
          ),
        )
        .limit(1)
      return row ? toRender(row) : null
    },

    async ensureRender(render) {
      await db
        .insert(resumeRender)
        .values({ ...render, status: "queued" })
        .onConflictDoNothing({ target: resumeRender.resumeVersionId })
      const [row] = await db
        .select()
        .from(resumeRender)
        .where(and(eq(resumeRender.userId, render.userId), eq(resumeRender.resumeVersionId, render.resumeVersionId)))
        .limit(1)
      return toRender(row)
    },

    async updateRender(id, from, patch) {
      const rows = await db
        .update(resumeRender)
        .set({
          status: patch.status,
          runId: patch.runId,
          failure: patch.failure,
          fileKey: patch.file?.fileKey,
          fileHash: patch.file?.fileHash,
          byteSize: patch.file?.byteSize,
          pageCount: patch.file?.pageCount,
          updatedAt: new Date(),
        })
        .where(and(eq(resumeRender.id, id), inArray(resumeRender.status, [...from])))
        .returning({ id: resumeRender.id })
      return rows.length > 0
    },

    async listApprovals(userId, kind) {
      const rows = await db
        .select()
        .from(resumeApproval)
        .where(and(eq(resumeApproval.userId, userId), eq(resumeApproval.kind, kind)))
        .orderBy(asc(resumeApproval.sequence))
      return rows.map(toApproval)
    },

    async insertApproval(approval) {
      try {
        const [row] = await db.insert(resumeApproval).values(approval).returning()
        return toApproval(row)
      } catch (error) {
        if (isUniqueViolation(error)) return null
        throw error
      }
    },
  }
}
