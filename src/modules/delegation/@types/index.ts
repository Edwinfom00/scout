import type {
  ACTION_CLASS_DECISIONS,
  ACTION_CLASS_KEYS,
  ACTION_CLASS_RULES,
  ACTION_CONNECTIONS,
  DELEGATION_ERRORS,
  DELEGATION_MODES,
  PLANNED_ACTION_CLASSES,
} from "@/modules/delegation/constants/delegation"

type Member<T extends readonly unknown[]> = T[number]

export type DelegationMode = Member<typeof DELEGATION_MODES>

export type ActionClassKey = Member<typeof ACTION_CLASS_KEYS>

export type PlannedActionClass = Member<typeof PLANNED_ACTION_CLASSES>

export type ActionConnection = Member<typeof ACTION_CONNECTIONS>

export type ActionClassDecisionKind = Member<typeof ACTION_CLASS_DECISIONS>

export type ActionClassRule = Member<typeof ACTION_CLASS_RULES>

export type DelegationError = Member<typeof DELEGATION_ERRORS>

export type DelegationResult<T> = { ok: true; value: T } | { ok: false; error: DelegationError }

export type DelegationSubject = {
  userId: string
  sessionId: string | null
}

export type ModeSelectionRecord = {
  id: string
  sequence: number
  userId: string
  mode: DelegationMode
  catalogVersion: string
  sessionId: string | null
  createdAt: Date
}

export type NewModeSelection = Omit<ModeSelectionRecord, "id" | "sequence" | "createdAt">

export type ActionClassDecisionRecord = {
  id: string
  sequence: number
  userId: string
  actionClass: ActionClassKey
  connection: ActionConnection
  connectionRecordId: string | null
  decision: ActionClassDecisionKind
  dailyLimit: number | null
  disclosureVersion: string
  disclosureHash: string
  sessionId: string | null
  createdAt: Date
}

export type NewActionClassDecision = Omit<ActionClassDecisionRecord, "id" | "sequence" | "createdAt">

export type ActionClassDisclosure = {
  version: string
  actionClass: ActionClassKey
  connection: ActionConnection
  rules: readonly ActionClassRule[]
  hash: string
}

export type ActionClassState = {
  actionClass: ActionClassKey
  connection: ActionConnection
  eligible: boolean
  latest: ActionClassDecisionRecord | null
  effective: boolean
  disclosure: ActionClassDisclosure
}

export type DelegationBoundariesState = "not_started" | "incomplete" | "set"

export type DelegationStatus = {
  state: DelegationBoundariesState
  catalogVersion: string
  mode: ModeSelectionRecord | null
  actionClasses: readonly ActionClassState[]
}

export type DelegationChange =
  | {
      type: "delegation.mode_selected"
      userId: string
      recordId: string
      mode: DelegationMode
      previousMode: DelegationMode | null
    }
  | {
      type: "delegation.action_class_decided"
      userId: string
      recordId: string
      actionClass: ActionClassKey
      connection: ActionConnection
      connectionRecordId: string | null
      decision: ActionClassDecisionKind
      dailyLimit: number | null
      reason: "user_decision" | "mode_lowered"
    }

export type DelegationChangeSink = (change: DelegationChange) => void | Promise<void>
