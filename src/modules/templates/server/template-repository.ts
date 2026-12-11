import "server-only"
import { asc, eq } from "drizzle-orm"
import type { Database } from "@/db"
import { communicationTemplateVersion } from "@/db/templates-schema"
import type {
  NewTemplateVersion,
  TemplateKey,
  TemplateLanguage,
  TemplateMode,
  TemplatePurpose,
  TemplateVersionRecord,
} from "@/modules/templates/@types"

export type TemplateRepository = {
  listVersions(userId: string): Promise<TemplateVersionRecord[]>
  insertVersion(version: NewTemplateVersion): Promise<TemplateVersionRecord>
}

type TemplateRow = typeof communicationTemplateVersion.$inferSelect

function toVersion(row: TemplateRow): TemplateVersionRecord {
  return {
    id: row.id,
    sequence: row.sequence,
    userId: row.userId,
    templateKey: row.templateKey as TemplateKey,
    purpose: row.purpose as TemplatePurpose,
    version: row.version,
    catalogVersion: row.catalogVersion,
    language: row.language as TemplateLanguage,
    subject: row.subject,
    body: row.body,
    allowedModes: row.allowedModes as TemplateMode[],
    contentHash: row.contentHash,
    sessionId: row.sessionId,
    createdAt: row.createdAt,
  }
}

export function createDrizzleTemplateRepository(db: Database): TemplateRepository {
  return {
    async listVersions(userId) {
      const rows = await db
        .select()
        .from(communicationTemplateVersion)
        .where(eq(communicationTemplateVersion.userId, userId))
        .orderBy(asc(communicationTemplateVersion.sequence))
      return rows.map(toVersion)
    },

    async insertVersion(version) {
      const [row] = await db
        .insert(communicationTemplateVersion)
        .values({ ...version, allowedModes: [...version.allowedModes] })
        .returning()
      return toVersion(row)
    },
  }
}
