import "server-only"
import { asc, eq } from "drizzle-orm"
import type { Database } from "@/db"
import { professionalProfileVersion } from "@/db/professional-profile-schema"
import type { NewProfileVersion, ProfileVersionRecord } from "@/modules/professional-profile/@types"
import { withProfileSections } from "@/modules/professional-profile/server/profile-content"

export type ProfileRepository = {
  listVersions(userId: string): Promise<ProfileVersionRecord[]>
  insertVersion(version: NewProfileVersion): Promise<ProfileVersionRecord>
}

type ProfileVersionRow = typeof professionalProfileVersion.$inferSelect

function toProfileVersion(row: ProfileVersionRow): ProfileVersionRecord {
  return {
    id: row.id,
    sequence: row.sequence,
    userId: row.userId,
    version: row.version,
    facts: withProfileSections(row.facts),
    verification: row.verification,
    contentHash: row.contentHash,
    sessionId: row.sessionId,
    createdAt: row.createdAt,
  }
}

export function createDrizzleProfileRepository(db: Database): ProfileRepository {
  return {
    async listVersions(userId) {
      const rows = await db
        .select()
        .from(professionalProfileVersion)
        .where(eq(professionalProfileVersion.userId, userId))
        .orderBy(asc(professionalProfileVersion.sequence))

      return rows.map(toProfileVersion)
    },

    async insertVersion(version) {
      const [row] = await db.insert(professionalProfileVersion).values(version).returning()
      return toProfileVersion(row)
    },
  }
}
