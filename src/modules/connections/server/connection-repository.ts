import "server-only"
import { asc, eq } from "drizzle-orm"
import type { Database } from "@/db"
import { toolConnectionDecision } from "@/db/connections-schema"
import type { ComposioToolkit } from "@/lib/composio/toolkits"
import type {
  ConnectionAccess,
  NewToolConnectionRecord,
  ToolConnectionDecision,
  ToolConnectionRecord,
} from "@/modules/connections/@types"

export type ToolConnectionRepository = {
  listRecords(userId: string): Promise<ToolConnectionRecord[]>
  insertRecord(record: NewToolConnectionRecord): Promise<ToolConnectionRecord>
}

type ToolConnectionRow = typeof toolConnectionDecision.$inferSelect

function toRecord(row: ToolConnectionRow): ToolConnectionRecord {
  return {
    id: row.id,
    sequence: row.sequence,
    userId: row.userId,
    toolkit: row.toolkit as ComposioToolkit,
    decision: row.decision as ToolConnectionDecision,
    access: row.access as ConnectionAccess[],
    catalogVersion: row.catalogVersion,
    sessionId: row.sessionId,
    createdAt: row.createdAt,
  }
}

export function createDrizzleToolConnectionRepository(db: Database): ToolConnectionRepository {
  return {
    async listRecords(userId) {
      const rows = await db
        .select()
        .from(toolConnectionDecision)
        .where(eq(toolConnectionDecision.userId, userId))
        .orderBy(asc(toolConnectionDecision.sequence))
      return rows.map(toRecord)
    },

    async insertRecord(record) {
      const [row] = await db
        .insert(toolConnectionDecision)
        .values({ ...record, access: [...record.access] })
        .returning()
      return toRecord(row)
    },
  }
}
