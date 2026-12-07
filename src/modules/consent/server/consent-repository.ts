import "server-only"
import { asc, eq } from "drizzle-orm"
import type { Database } from "@/db"
import { legalAcceptance, legalAcceptanceRevocation } from "@/db/consent-schema"
import type {
  AcceptanceRevocation,
  LegalAcceptanceRecord,
  NewAcceptanceRevocation,
  NewLegalAcceptance,
} from "@/modules/consent/@types"

export type ConsentRepository = {
  listAcceptances(userId: string): Promise<LegalAcceptanceRecord[]>
  insertAcceptance(acceptance: NewLegalAcceptance): Promise<LegalAcceptanceRecord>
  insertRevocation(revocation: NewAcceptanceRevocation): Promise<AcceptanceRevocation | null>
}

type AcceptanceRow = typeof legalAcceptance.$inferSelect

type RevocationRow = typeof legalAcceptanceRevocation.$inferSelect

function toRevocation(row: RevocationRow): AcceptanceRevocation {
  return { id: row.id, actor: row.actor, reason: row.reason, revokedAt: row.revokedAt }
}

function toAcceptance(row: AcceptanceRow, revocation: RevocationRow | null): LegalAcceptanceRecord {
  return {
    id: row.id,
    sequence: row.sequence,
    userId: row.userId,
    documentKind: row.documentKind,
    documentVersion: row.documentVersion,
    documentStatus: row.documentStatus,
    documentLanguage: row.documentLanguage,
    contentHash: row.contentHash,
    acknowledgedSectionIds: row.acknowledgedSectionIds,
    captureMethod: row.captureMethod,
    sessionId: row.sessionId,
    acceptedAt: row.acceptedAt,
    revocation: revocation ? toRevocation(revocation) : null,
  }
}

export function createDrizzleConsentRepository(db: Database): ConsentRepository {
  return {
    async listAcceptances(userId) {
      const rows = await db
        .select({ acceptance: legalAcceptance, revocation: legalAcceptanceRevocation })
        .from(legalAcceptance)
        .leftJoin(
          legalAcceptanceRevocation,
          eq(legalAcceptanceRevocation.acceptanceId, legalAcceptance.id),
        )
        .where(eq(legalAcceptance.userId, userId))
        .orderBy(asc(legalAcceptance.sequence))

      return rows.map((row) => toAcceptance(row.acceptance, row.revocation))
    },

    async insertAcceptance(acceptance) {
      const [row] = await db
        .insert(legalAcceptance)
        .values({ ...acceptance, acknowledgedSectionIds: [...acceptance.acknowledgedSectionIds] })
        .returning()

      return toAcceptance(row, null)
    },

    async insertRevocation(revocation) {
      const [row] = await db
        .insert(legalAcceptanceRevocation)
        .values(revocation)
        .onConflictDoNothing({ target: legalAcceptanceRevocation.acceptanceId })
        .returning()

      return row ? toRevocation(row) : null
    },
  }
}
