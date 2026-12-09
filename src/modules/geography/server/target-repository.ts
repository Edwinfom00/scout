import "server-only"
import { asc, eq } from "drizzle-orm"
import type { Database } from "@/db"
import { geographicTargetVersion } from "@/db/geography-schema"
import type { GeographicTargetVersionRecord, NewGeographicTargetVersion } from "@/modules/geography/@types"

export type GeographicTargetRepository = {
  listVersions(userId: string): Promise<GeographicTargetVersionRecord[]>
  insertVersion(version: NewGeographicTargetVersion): Promise<GeographicTargetVersionRecord>
}

type GeographicTargetRow = typeof geographicTargetVersion.$inferSelect

function toTargetVersion(row: GeographicTargetRow): GeographicTargetVersionRecord {
  return {
    id: row.id,
    sequence: row.sequence,
    userId: row.userId,
    version: row.version,
    schemaVersion: row.schemaVersion,
    target: row.target,
    placeDataVersion: row.placeDataVersion,
    contentHash: row.contentHash,
    sessionId: row.sessionId,
    createdAt: row.createdAt,
  }
}

export function createDrizzleGeographicTargetRepository(db: Database): GeographicTargetRepository {
  return {
    async listVersions(userId) {
      const rows = await db
        .select()
        .from(geographicTargetVersion)
        .where(eq(geographicTargetVersion.userId, userId))
        .orderBy(asc(geographicTargetVersion.sequence))
      return rows.map(toTargetVersion)
    },

    async insertVersion(version) {
      const [row] = await db.insert(geographicTargetVersion).values(version).returning()
      return toTargetVersion(row)
    },
  }
}
