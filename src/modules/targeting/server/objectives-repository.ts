import "server-only"
import { asc, eq } from "drizzle-orm"
import type { Database } from "@/db"
import { careerObjectivesVersion } from "@/db/targeting-schema"
import type { CareerObjectivesVersionRecord, NewCareerObjectivesVersion } from "@/modules/targeting/@types"

export type CareerObjectivesRepository = {
  listVersions(userId: string): Promise<CareerObjectivesVersionRecord[]>
  insertVersion(version: NewCareerObjectivesVersion): Promise<CareerObjectivesVersionRecord>
}

type CareerObjectivesRow = typeof careerObjectivesVersion.$inferSelect

function toObjectivesVersion(row: CareerObjectivesRow): CareerObjectivesVersionRecord {
  return {
    id: row.id,
    sequence: row.sequence,
    userId: row.userId,
    version: row.version,
    schemaVersion: row.schemaVersion,
    objectives: row.objectives,
    contentHash: row.contentHash,
    sessionId: row.sessionId,
    createdAt: row.createdAt,
  }
}

export function createDrizzleCareerObjectivesRepository(db: Database): CareerObjectivesRepository {
  return {
    async listVersions(userId) {
      const rows = await db
        .select()
        .from(careerObjectivesVersion)
        .where(eq(careerObjectivesVersion.userId, userId))
        .orderBy(asc(careerObjectivesVersion.sequence))
      return rows.map(toObjectivesVersion)
    },

    async insertVersion(version) {
      const [row] = await db.insert(careerObjectivesVersion).values(version).returning()
      return toObjectivesVersion(row)
    },
  }
}
