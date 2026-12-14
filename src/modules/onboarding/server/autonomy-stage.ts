import "server-only"
import type { ToolConnectionsStatus } from "@/modules/connections/@types"
import type { DelegationError, DelegationStatus, PolicyError, PolicyStatus } from "@/modules/delegation/@types"
import { ACTION_CONNECTIONS } from "@/modules/delegation/constants/delegation"
import type { EligibleConnections } from "@/modules/delegation/server/delegation-service"
import type { AutonomyStageError, AutonomyStageState, AutonomyStageView, PolicyView } from "@/modules/onboarding/@types"
import type { TemplatesError, TemplatesStatus } from "@/modules/templates/@types"

export const DELEGATION_TO_STAGE_ERRORS: Record<DelegationError, AutonomyStageError> = {
  invalid_input: "invalid_input",
  unauthenticated: "unauthenticated",
  delegation_store_unavailable: "store_unavailable",
  autopilot_required: "autopilot_required",
  connection_not_eligible: "connection_not_eligible",
}

export const POLICY_TO_STAGE_ERRORS: Record<PolicyError, AutonomyStageError> = {
  invalid_input: "invalid_input",
  unauthenticated: "unauthenticated",
  policy_store_unavailable: "store_unavailable",
  boundaries_incomplete: "boundaries_incomplete",
  policy_below_minimum: "policy_below_minimum",
  policy_not_found: "policy_not_found",
  policy_outdated: "policy_outdated",
  policy_hash_mismatch: "policy_hash_mismatch",
  acknowledgements_incomplete: "acknowledgements_incomplete",
}

export const TEMPLATES_TO_STAGE_ERRORS: Record<
  Exclude<TemplatesError, "invalid_input">,
  Exclude<AutonomyStageError, "invalid_input">
> = {
  unauthenticated: "unauthenticated",
  templates_store_unavailable: "store_unavailable",
}

export function eligibleActionConnectionsOf(status: ToolConnectionsStatus): EligibleConnections {
  return status.tools
    .filter(({ tool, latest }) => latest?.decision === "connected" && latest.access.includes("act") && (ACTION_CONNECTIONS as readonly string[]).includes(tool.toolkit))
    .map(({ tool, latest }) => ({ connection: tool.toolkit as (typeof ACTION_CONNECTIONS)[number], connectionRecordId: latest!.id }))
}

export function autonomyStateOf(delegation: DelegationStatus, templates: TemplatesStatus, policy: PolicyStatus): AutonomyStageState {
  const boundariesSet = delegation.state === "set" && templates.state === "reviewed"
  if (boundariesSet && policy.state === "approved") return "policy_approved"
  if (policy.previouslyApproved) return "policy_invalidated"
  if (boundariesSet) return "boundaries_set"
  if (delegation.state === "not_started" && templates.state === "not_reviewed") return "not_started"
  return "in_progress"
}

export function toPolicyView(policy: PolicyStatus): PolicyView {
  return {
    state: policy.state,
    previouslyApproved: policy.previouslyApproved,
    latest: policy.latest
      ? {
          id: policy.latest.id,
          version: policy.latest.version,
          language: policy.latest.language,
          contentHash: policy.latest.contentHash,
          pageCount: policy.latest.pageCount,
          wordCount: policy.latest.wordCount,
          generatedAt: policy.latest.createdAt,
          document: policy.latest.document,
        }
      : null,
    approval: policy.approval
      ? {
          version: policy.approval.policyVersion,
          approvedAt: policy.approval.createdAt,
          acknowledgedSections: policy.approval.acknowledgedSections,
        }
      : null,
  }
}

export function toAutonomyStageView(delegation: DelegationStatus, templates: TemplatesStatus, policy: PolicyStatus): AutonomyStageView {
  return {
    state: autonomyStateOf(delegation, templates, policy),
    policy: toPolicyView(policy),
    mode: delegation.mode ? { mode: delegation.mode.mode, selectedAt: delegation.mode.createdAt } : null,
    actionClasses: delegation.actionClasses.map((entry) => ({
      actionClass: entry.actionClass,
      connection: entry.connection,
      eligible: entry.eligible,
      effective: entry.effective,
      decision: entry.latest?.decision ?? null,
      dailyLimit: entry.latest?.dailyLimit ?? null,
      decidedAt: entry.latest?.createdAt ?? null,
      rules: entry.disclosure.rules,
    })),
    templates: templates.templates.map((template) => ({
      templateKey: template.templateKey,
      purpose: template.purpose,
      reviewed: template.reviewed,
      current: template.current
        ? {
            version: template.current.version,
            language: template.current.language,
            subject: template.current.subject,
            body: template.current.body,
            allowedModes: template.current.allowedModes,
            confirmedAt: template.current.createdAt,
          }
        : null,
    })),
  }
}
