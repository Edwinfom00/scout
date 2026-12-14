import "server-only"
import { and, asc, eq } from "drizzle-orm"
import type { Database } from "@/db"
import { delegationPolicyApproval, delegationPolicyVersion } from "@/db/delegation-schema"
import type {
  NewPolicyApproval,
  NewPolicyVersion,
  PolicyApprovalRecord,
  PolicyDocument,
  PolicyLanguage,
  PolicyMaterialSection,
  PolicyStructure,
  PolicyVersionRecord,
} from "@/modules/delegation/@types"

export type PolicyRecords = {
  versions: PolicyVersionRecord[]
  approvals: PolicyApprovalRecord[]
}

export type PolicyRepository = {
  listRecords(userId: string): Promise<PolicyRecords>
  findVersion(userId: string, versionId: string): Promise<PolicyVersionRecord | null>
  insertVersion(record: NewPolicyVersion): Promise<PolicyVersionRecord>
  insertApproval(record: NewPolicyApproval): Promise<PolicyApprovalRecord>
}

type VersionRow = typeof delegationPolicyVersion.$inferSelect

type ApprovalRow = typeof delegationPolicyApproval.$inferSelect

function toVersion(row: VersionRow): PolicyVersionRecord {
  return {
    id: row.id,
    sequence: row.sequence,
    userId: row.userId,
    version: row.version,
    schemaVersion: row.schemaVersion,
    generatorVersion: row.generatorVersion,
    language: row.language as PolicyLanguage,
    structure: row.structure as PolicyStructure,
    document: row.document as PolicyDocument,
    structureHash: row.structureHash,
    contentHash: row.contentHash,
    pageCount: row.pageCount,
    wordCount: row.wordCount,
    sessionId: row.sessionId,
    createdAt: row.createdAt,
  }
}

function toApproval(row: ApprovalRow): PolicyApprovalRecord {
  return {
    id: row.id,
    sequence: row.sequence,
    userId: row.userId,
    policyVersionId: row.policyVersionId,
    policyVersion: row.policyVersion,
    contentHash: row.contentHash,
    acknowledgedSections: row.acknowledgedSections as PolicyMaterialSection[],
    sessionId: row.sessionId,
    createdAt: row.createdAt,
  }
}

export function createDrizzlePolicyRepository(db: Database): PolicyRepository {
  return {
    async listRecords(userId) {
      const [versions, approvals] = await Promise.all([
        db
          .select()
          .from(delegationPolicyVersion)
          .where(eq(delegationPolicyVersion.userId, userId))
          .orderBy(asc(delegationPolicyVersion.sequence)),
        db
          .select()
          .from(delegationPolicyApproval)
          .where(eq(delegationPolicyApproval.userId, userId))
          .orderBy(asc(delegationPolicyApproval.sequence)),
      ])
      return { versions: versions.map(toVersion), approvals: approvals.map(toApproval) }
    },

    async findVersion(userId, versionId) {
      const [row] = await db
        .select()
        .from(delegationPolicyVersion)
        .where(and(eq(delegationPolicyVersion.userId, userId), eq(delegationPolicyVersion.id, versionId)))
        .limit(1)
      return row ? toVersion(row) : null
    },

    async insertVersion(record) {
      const [row] = await db.insert(delegationPolicyVersion).values(record).returning()
      return toVersion(row)
    },

    async insertApproval(record) {
      const [row] = await db.insert(delegationPolicyApproval).values(record).returning()
      return toApproval(row)
    },
  }
}
