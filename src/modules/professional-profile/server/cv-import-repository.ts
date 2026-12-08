import "server-only"
import { and, eq, sql } from "drizzle-orm"
import type { Database } from "@/db"
import { profileCvImport } from "@/db/professional-profile-schema"
import type {
  CvImportFailure,
  CvImportProposal,
  CvImportSection,
  CvImportStatus,
  CvSectionProgress,
  CvSectionsProgress,
} from "@/modules/professional-profile/@types"

export type CvImportRecord = {
  id: string
  userId: string
  status: CvImportStatus
  fileName: string
  pageCount: number | null
  sections: CvSectionsProgress
  proposal: CvImportProposal | null
  failure: CvImportFailure | null
  createdAt: Date
  updatedAt: Date
}

export type NewCvImport = {
  userId: string
  fileName: string
  sections: CvSectionsProgress
}

export type CvImportRepository = {
  find(userId: string): Promise<CvImportRecord | null>
  claim(job: NewCvImport, staleBefore: Date): Promise<CvImportRecord | null>
  markExtracting(id: string, pageCount: number): Promise<boolean>
  markSection(id: string, section: CvImportSection, progress: CvSectionProgress): Promise<boolean>
  complete(id: string, proposal: CvImportProposal): Promise<boolean>
  fail(id: string, failure: CvImportFailure): Promise<boolean>
  remove(userId: string): Promise<void>
}

type CvImportRow = typeof profileCvImport.$inferSelect

function toRecord(row: CvImportRow): CvImportRecord {
  return {
    id: row.id,
    userId: row.userId,
    status: row.status,
    fileName: row.fileName,
    pageCount: row.pageCount,
    sections: row.sections,
    proposal: row.proposal,
    failure: row.failure,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function createDrizzleCvImportRepository(db: Database): CvImportRepository {
  async function changed(rows: Promise<{ id: string }[]>) {
    return (await rows).length > 0
  }

  return {
    async find(userId) {
      const [row] = await db.select().from(profileCvImport).where(eq(profileCvImport.userId, userId)).limit(1)
      return row ? toRecord(row) : null
    },

    async claim(job, staleBefore) {
      const rows = await db
        .insert(profileCvImport)
        .values({ ...job, status: "reading" })
        .onConflictDoUpdate({
          target: profileCvImport.userId,
          set: {
            id: sql`gen_random_uuid()`,
            status: "reading",
            fileName: job.fileName,
            pageCount: null,
            sections: job.sections,
            proposal: null,
            failure: null,
            createdAt: sql`now()`,
            updatedAt: sql`now()`,
          },
          setWhere: sql`${profileCvImport.status} in ('ready', 'failed') or ${profileCvImport.updatedAt} < ${staleBefore.toISOString()}::timestamptz`,
        })
        .returning()
      return rows[0] ? toRecord(rows[0]) : null
    },

    markExtracting(id, pageCount) {
      return changed(
        db
          .update(profileCvImport)
          .set({ status: "extracting", pageCount, updatedAt: sql`now()` })
          .where(and(eq(profileCvImport.id, id), eq(profileCvImport.status, "reading")))
          .returning({ id: profileCvImport.id }),
      )
    },

    markSection(id, section, progress) {
      return changed(
        db
          .update(profileCvImport)
          .set({
            sections: sql`${profileCvImport.sections} || ${JSON.stringify({ [section]: progress })}::jsonb`,
            updatedAt: sql`now()`,
          })
          .where(and(eq(profileCvImport.id, id), eq(profileCvImport.status, "extracting")))
          .returning({ id: profileCvImport.id }),
      )
    },

    complete(id, proposal) {
      return changed(
        db
          .update(profileCvImport)
          .set({ status: "ready", proposal, updatedAt: sql`now()` })
          .where(and(eq(profileCvImport.id, id), eq(profileCvImport.status, "extracting")))
          .returning({ id: profileCvImport.id }),
      )
    },

    fail(id, failure) {
      return changed(
        db
          .update(profileCvImport)
          .set({ status: "failed", failure, updatedAt: sql`now()` })
          .where(and(eq(profileCvImport.id, id), sql`${profileCvImport.status} in ('reading', 'extracting')`))
          .returning({ id: profileCvImport.id }),
      )
    },

    async remove(userId) {
      await db.delete(profileCvImport).where(eq(profileCvImport.userId, userId))
    },
  }
}
