import "server-only"
import type {
  ActionClassDecisionRecord,
  ActionClassKey,
  ActionClassState,
  ActionConnection,
  DelegationChange,
  DelegationChangeSink,
  DelegationResult,
  DelegationStatus,
  DelegationSubject,
  ModeSelectionRecord,
} from "@/modules/delegation/@types"
import { ACTION_CLASSES, DELEGATION_CATALOG_VERSION } from "@/modules/delegation/constants/delegation"
import { disclosureFor } from "@/modules/delegation/server/action-class-disclosure"
import type { DelegationRecords, DelegationRepository } from "@/modules/delegation/server/delegation-repository"
import { decideActionClassSchema, isActionConnection, selectModeSchema } from "@/modules/delegation/validators/delegation"

export type DelegationServiceOptions = {
  repository: DelegationRepository
  onChange?: DelegationChangeSink
  onChangeFailure?: (change: DelegationChange, error: unknown) => void
}

export type EligibleConnection = {
  connection: ActionConnection
  connectionRecordId: string
}

export type EligibleConnections = readonly EligibleConnection[]

function latestDecision(
  decisions: readonly ActionClassDecisionRecord[],
  actionClass: ActionClassKey,
  connection: ActionConnection,
) {
  return decisions.findLast((record) => record.actionClass === actionClass && record.connection === connection) ?? null
}

export function statusFromDelegationRecords(
  records: DelegationRecords,
  eligibleConnections: EligibleConnections,
): DelegationStatus {
  const mode = records.modes.at(-1) ?? null
  const eligible = new Map(
    eligibleConnections
      .filter((entry) => isActionConnection(entry.connection))
      .map((entry) => [entry.connection, entry.connectionRecordId] as const),
  )
  const actionClasses: ActionClassState[] = ACTION_CLASSES.flatMap(({ actionClass, connections }) =>
    connections.map((connection) => {
      const historical = latestDecision(records.decisions, actionClass, connection)
      const connectionRecordId = eligible.get(connection) ?? null
      const latest =
        connectionRecordId === null ||
        historical?.decision === "withheld" ||
        historical?.connectionRecordId === connectionRecordId
          ? historical
          : null
      return {
        actionClass,
        connection,
        eligible: connectionRecordId !== null,
        latest,
        effective: mode?.mode === "autopilot" && connectionRecordId !== null && latest?.decision === "granted",
        disclosure: disclosureFor(actionClass, connection),
      }
    }),
  )
  const undecided = actionClasses.some((entry) => entry.eligible && entry.latest === null)
  const state = mode === null ? "not_started" : mode.mode === "autopilot" && undecided ? "incomplete" : "set"
  return { state, catalogVersion: DELEGATION_CATALOG_VERSION, mode, actionClasses }
}

export function createDelegationService({
  repository,
  onChange = () => undefined,
  onChangeFailure = () => undefined,
}: DelegationServiceOptions) {
  async function loadRecords(userId: string): Promise<DelegationRecords | null> {
    try {
      const records = await repository.listRecords(userId)
      return {
        modes: [...records.modes].sort((a, b) => a.sequence - b.sequence),
        decisions: [...records.decisions].sort((a, b) => a.sequence - b.sequence),
      }
    } catch {
      return null
    }
  }

  async function publish(change: DelegationChange) {
    try {
      await onChange(change)
    } catch (error) {
      onChangeFailure(change, error)
    }
  }

  async function getStatus(
    userId: string,
    eligibleConnections: EligibleConnections,
  ): Promise<DelegationResult<DelegationStatus>> {
    const records = await loadRecords(userId)
    if (records === null) return { ok: false, error: "delegation_store_unavailable" }
    return { ok: true, value: statusFromDelegationRecords(records, eligibleConnections) }
  }

  async function withdrawGrants(subject: DelegationSubject, records: DelegationRecords): Promise<boolean> {
    for (const { actionClass, connections } of ACTION_CLASSES) {
      for (const connection of connections) {
        if (latestDecision(records.decisions, actionClass, connection)?.decision !== "granted") continue
        const disclosure = disclosureFor(actionClass, connection)
        let recorded: ActionClassDecisionRecord
        try {
          recorded = await repository.insertActionClassDecision({
            userId: subject.userId,
            actionClass,
            connection,
            connectionRecordId: null,
            decision: "withheld",
            dailyLimit: null,
            disclosureVersion: disclosure.version,
            disclosureHash: disclosure.hash,
            sessionId: subject.sessionId,
          })
        } catch {
          return false
        }
        records.decisions.push(recorded)
        await publish({
          type: "delegation.action_class_decided",
          userId: subject.userId,
          recordId: recorded.id,
          actionClass,
          connection,
          connectionRecordId: null,
          decision: "withheld",
          dailyLimit: null,
          reason: "mode_lowered",
        })
      }
    }
    return true
  }

  async function selectMode(
    subject: DelegationSubject,
    input: unknown,
    eligibleConnections: EligibleConnections,
  ): Promise<DelegationResult<DelegationStatus>> {
    const parsed = selectModeSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input" }
    const { mode } = parsed.data
    const records = await loadRecords(subject.userId)
    if (records === null) return { ok: false, error: "delegation_store_unavailable" }

    if (mode !== "autopilot" && !(await withdrawGrants(subject, records))) {
      return { ok: false, error: "delegation_store_unavailable" }
    }

    const previous = records.modes.at(-1) ?? null
    if (previous?.mode !== mode) {
      let recorded: ModeSelectionRecord
      try {
        recorded = await repository.insertModeSelection({
          userId: subject.userId,
          mode,
          catalogVersion: DELEGATION_CATALOG_VERSION,
          sessionId: subject.sessionId,
        })
      } catch {
        return { ok: false, error: "delegation_store_unavailable" }
      }
      records.modes.push(recorded)
      await publish({
        type: "delegation.mode_selected",
        userId: subject.userId,
        recordId: recorded.id,
        mode,
        previousMode: previous?.mode ?? null,
      })
    }
    return { ok: true, value: statusFromDelegationRecords(records, eligibleConnections) }
  }

  async function decideActionClass(
    subject: DelegationSubject,
    input: unknown,
    eligibleConnections: EligibleConnections,
  ): Promise<DelegationResult<DelegationStatus>> {
    const parsed = decideActionClassSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input" }
    const { actionClass, connection, decision } = parsed.data
    const dailyLimit = decision === "granted" ? (parsed.data.dailyLimit ?? null) : null
    const records = await loadRecords(subject.userId)
    if (records === null) return { ok: false, error: "delegation_store_unavailable" }

    if (decision === "granted") {
      if (records.modes.at(-1)?.mode !== "autopilot") return { ok: false, error: "autopilot_required" }
      if (!eligibleConnections.some((entry) => entry.connection === connection)) {
        return { ok: false, error: "connection_not_eligible" }
      }
    }

    const latest = latestDecision(records.decisions, actionClass, connection)
    const connectionRecordId =
      decision === "granted"
        ? (eligibleConnections.find((entry) => entry.connection === connection)?.connectionRecordId ?? null)
        : null
    if (decision === "granted" && connectionRecordId === null) {
      return { ok: false, error: "connection_not_eligible" }
    }
    if (
      latest?.decision === decision &&
      latest.dailyLimit === dailyLimit &&
      latest.connectionRecordId === connectionRecordId
    ) {
      return { ok: true, value: statusFromDelegationRecords(records, eligibleConnections) }
    }

    const disclosure = disclosureFor(actionClass, connection)
    let recorded: ActionClassDecisionRecord
    try {
      recorded = await repository.insertActionClassDecision({
        userId: subject.userId,
        actionClass,
        connection,
        connectionRecordId,
        decision,
        dailyLimit,
        disclosureVersion: disclosure.version,
        disclosureHash: disclosure.hash,
        sessionId: subject.sessionId,
      })
    } catch {
      return { ok: false, error: "delegation_store_unavailable" }
    }
    records.decisions.push(recorded)
    await publish({
      type: "delegation.action_class_decided",
      userId: subject.userId,
      recordId: recorded.id,
      actionClass,
      connection,
      connectionRecordId,
      decision,
      dailyLimit,
      reason: "user_decision",
    })
    return { ok: true, value: statusFromDelegationRecords(records, eligibleConnections) }
  }

  return { getStatus, selectMode, decideActionClass }
}

export type DelegationService = ReturnType<typeof createDelegationService>
