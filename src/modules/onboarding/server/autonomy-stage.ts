import "server-only"
import type { ToolConnectionsStatus } from "@/modules/connections/@types"
import type { DelegationError, DelegationStatus } from "@/modules/delegation/@types"
import { ACTION_CONNECTIONS } from "@/modules/delegation/constants/delegation"
import type { EligibleConnections } from "@/modules/delegation/server/delegation-service"
import type { AutonomyStageError, AutonomyStageState, AutonomyStageView } from "@/modules/onboarding/@types"
import type { TemplatesError, TemplatesStatus } from "@/modules/templates/@types"

export const DELEGATION_TO_STAGE_ERRORS: Record<DelegationError, AutonomyStageError> = {
  invalid_input: "invalid_input",
  unauthenticated: "unauthenticated",
  delegation_store_unavailable: "store_unavailable",
  autopilot_required: "autopilot_required",
  connection_not_eligible: "connection_not_eligible",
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

export function autonomyStateOf(delegation: DelegationStatus, templates: TemplatesStatus): AutonomyStageState {
  if (delegation.state === "set" && templates.state === "reviewed") return "boundaries_set"
  if (delegation.state === "not_started" && templates.state === "not_reviewed") return "not_started"
  return "in_progress"
}

export function toAutonomyStageView(delegation: DelegationStatus, templates: TemplatesStatus): AutonomyStageView {
  return {
    state: autonomyStateOf(delegation, templates),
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
