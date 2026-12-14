import "server-only"
import { createHash } from "node:crypto"
import type {
  DelegationStatus,
  PolicyActionGrant,
  PolicyContext,
  PolicyDocument,
  PolicyLanguage,
  PolicyStructure,
} from "@/modules/delegation/@types"
import { ACTION_CLASS_RULES, PLANNED_ACTION_CLASSES } from "@/modules/delegation/constants/delegation"
import {
  POLICY_GENERATOR_VERSION,
  POLICY_SCHEMA_VERSION,
  POLICY_WEEKLY_EXECUTION_HOURS,
} from "@/modules/delegation/constants/policy"

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize)
  if (value instanceof Date) return value.toISOString()
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalize((value as Record<string, unknown>)[key])]),
    )
  }
  return value
}

export function canonicalHash(value: unknown) {
  return createHash("sha256").update(JSON.stringify(canonicalize(value)), "utf8").digest("hex")
}

function actionGrantsOf(status: DelegationStatus): PolicyActionGrant[] {
  return status.actionClasses.map((entry) => {
    const state = entry.effective ? "granted" : entry.eligible ? "withheld" : "not_eligible"
    return {
      actionClass: entry.actionClass,
      connection: entry.connection,
      state,
      dailyLimit: state === "granted" ? entry.latest?.dailyLimit ?? null : null,
      connectionRecordId: state === "granted" ? entry.latest?.connectionRecordId ?? null : null,
      disclosureHash: entry.disclosure.hash,
    }
  })
}

export function buildPolicyStructure(
  context: PolicyContext,
  status: DelegationStatus,
  language: PolicyLanguage,
): PolicyStructure | null {
  if (status.state !== "set" || status.mode === null) return null
  return {
    schemaVersion: POLICY_SCHEMA_VERSION,
    generatorVersion: POLICY_GENERATOR_VERSION,
    language,
    context,
    authority: {
      mode: status.mode.mode,
      catalogVersion: status.catalogVersion,
      actions: actionGrantsOf(status),
      unavailableActions: PLANNED_ACTION_CLASSES,
      fixedRules: ACTION_CLASS_RULES,
    },
    budget: { weeklyExecutionHours: POLICY_WEEKLY_EXECUTION_HOURS },
  }
}

export function structureHashOf(structure: PolicyStructure) {
  return canonicalHash(structure)
}

export function contentHashOf(structure: PolicyStructure, document: PolicyDocument) {
  return canonicalHash({ structure, document })
}
