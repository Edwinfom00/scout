import "server-only"
import { asc, eq } from "drizzle-orm"
import type { Database } from "@/db"
import { actionClassDecision, delegationModeSelection } from "@/db/delegation-schema"
import type {
  ActionClassDecisionKind,
  ActionClassDecisionRecord,
  ActionClassKey,
  ActionConnection,
  DelegationMode,
  ModeSelectionRecord,
  NewActionClassDecision,
  NewModeSelection,
} from "@/modules/delegation/@types"

export type DelegationRecords = {
  modes: ModeSelectionRecord[]
  decisions: ActionClassDecisionRecord[]
}

export type DelegationRepository = {
  listRecords(userId: string): Promise<DelegationRecords>
  insertModeSelection(record: NewModeSelection): Promise<ModeSelectionRecord>
  insertActionClassDecision(record: NewActionClassDecision): Promise<ActionClassDecisionRecord>
}

type ModeRow = typeof delegationModeSelection.$inferSelect

type DecisionRow = typeof actionClassDecision.$inferSelect

function toModeSelection(row: ModeRow): ModeSelectionRecord {
  return {
    id: row.id,
    sequence: row.sequence,
    userId: row.userId,
    mode: row.mode as DelegationMode,
    catalogVersion: row.catalogVersion,
    sessionId: row.sessionId,
    createdAt: row.createdAt,
  }
}

function toDecision(row: DecisionRow): ActionClassDecisionRecord {
  return {
    id: row.id,
    sequence: row.sequence,
    userId: row.userId,
    actionClass: row.actionClass as ActionClassKey,
    connection: row.connection as ActionConnection,
    connectionRecordId: row.connectionRecordId,
    decision: row.decision as ActionClassDecisionKind,
    dailyLimit: row.dailyLimit,
    disclosureVersion: row.disclosureVersion,
    disclosureHash: row.disclosureHash,
    sessionId: row.sessionId,
    createdAt: row.createdAt,
  }
}

export function createDrizzleDelegationRepository(db: Database): DelegationRepository {
  return {
    async listRecords(userId) {
      const [modes, decisions] = await Promise.all([
        db
          .select()
          .from(delegationModeSelection)
          .where(eq(delegationModeSelection.userId, userId))
          .orderBy(asc(delegationModeSelection.sequence)),
        db
          .select()
          .from(actionClassDecision)
          .where(eq(actionClassDecision.userId, userId))
          .orderBy(asc(actionClassDecision.sequence)),
      ])
      return { modes: modes.map(toModeSelection), decisions: decisions.map(toDecision) }
    },

    async insertModeSelection(record) {
      const [row] = await db.insert(delegationModeSelection).values(record).returning()
      return toModeSelection(row)
    },

    async insertActionClassDecision(record) {
      const [row] = await db.insert(actionClassDecision).values(record).returning()
      return toDecision(row)
    },
  }
}
