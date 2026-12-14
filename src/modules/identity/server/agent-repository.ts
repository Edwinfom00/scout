import "server-only"
import { asc, eq } from "drizzle-orm"
import type { Database } from "@/db"
import { agent, agentStateTransition } from "@/db/identity-schema"
import type {
  AgentRecord,
  AgentState,
  AgentTransitionReason,
  AgentTransitionRecord,
  NewAgentTransition,
} from "@/modules/identity/@types"

export type AgentRepository = {
  findAgent(userId: string): Promise<AgentRecord | null>
  insertAgent(userId: string): Promise<AgentRecord | null>
  listTransitions(agentId: string): Promise<AgentTransitionRecord[]>
  insertTransition(transition: NewAgentTransition): Promise<AgentTransitionRecord | null>
}

type AgentRow = typeof agent.$inferSelect

type TransitionRow = typeof agentStateTransition.$inferSelect

function toAgent(row: AgentRow): AgentRecord {
  return { id: row.id, userId: row.userId, createdAt: row.createdAt }
}

function toTransition(row: TransitionRow): AgentTransitionRecord {
  return {
    id: row.id,
    agentId: row.agentId,
    userId: row.userId,
    position: row.position,
    fromState: row.fromState as AgentState | null,
    toState: row.toState as AgentState,
    reason: row.reason as AgentTransitionReason,
    evidence: row.evidence ?? null,
    sessionId: row.sessionId,
    createdAt: row.createdAt,
  }
}

export function createDrizzleAgentRepository(db: Database): AgentRepository {
  return {
    async findAgent(userId) {
      const [row] = await db.select().from(agent).where(eq(agent.userId, userId)).limit(1)
      return row ? toAgent(row) : null
    },

    async insertAgent(userId) {
      const [row] = await db.insert(agent).values({ userId }).onConflictDoNothing().returning()
      return row ? toAgent(row) : null
    },

    async listTransitions(agentId) {
      const rows = await db
        .select()
        .from(agentStateTransition)
        .where(eq(agentStateTransition.agentId, agentId))
        .orderBy(asc(agentStateTransition.position))
      return rows.map(toTransition)
    },

    async insertTransition(transition) {
      const [row] = await db
        .insert(agentStateTransition)
        .values({ ...transition, readinessFingerprint: transition.evidence?.fingerprint ?? null })
        .onConflictDoNothing()
        .returning()
      return row ? toTransition(row) : null
    },
  }
}
