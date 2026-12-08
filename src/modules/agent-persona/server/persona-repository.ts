import "server-only"
import { asc, eq } from "drizzle-orm"
import type { Database } from "@/db"
import { agentPersonaVersion } from "@/db/agent-persona-schema"
import type { NewPersonaVersion, PersonaVersionRecord } from "@/modules/agent-persona/@types"

export type PersonaRepository = {
  listVersions(userId: string): Promise<PersonaVersionRecord[]>
  insertVersion(version: NewPersonaVersion): Promise<PersonaVersionRecord>
}

type PersonaVersionRow = typeof agentPersonaVersion.$inferSelect

function toPersonaVersion(row: PersonaVersionRow): PersonaVersionRecord {
  return {
    id: row.id,
    sequence: row.sequence,
    userId: row.userId,
    version: row.version,
    displayName: row.displayName,
    avatarKey: row.avatarKey,
    accentColorKey: row.accentColorKey,
    personalityPresetKey: row.personalityPresetKey,
    personalityPresetVersion: row.personalityPresetVersion,
    conversationLanguage: row.conversationLanguage,
    introductionTemplateKey: row.introductionTemplateKey,
    introductionTemplateVersion: row.introductionTemplateVersion,
    createdBy: row.createdBy,
    sessionId: row.sessionId,
    createdAt: row.createdAt,
  }
}

export function createDrizzlePersonaRepository(db: Database): PersonaRepository {
  return {
    async listVersions(userId) {
      const rows = await db
        .select()
        .from(agentPersonaVersion)
        .where(eq(agentPersonaVersion.userId, userId))
        .orderBy(asc(agentPersonaVersion.sequence))

      return rows.map(toPersonaVersion)
    },

    async insertVersion(version) {
      const [row] = await db.insert(agentPersonaVersion).values(version).returning()
      return toPersonaVersion(row)
    },
  }
}
