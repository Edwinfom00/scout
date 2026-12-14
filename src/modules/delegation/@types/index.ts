import type {
  ACTION_CLASS_DECISIONS,
  ACTION_CLASS_KEYS,
  ACTION_CLASS_RULES,
  ACTION_CONNECTIONS,
  DELEGATION_ERRORS,
  DELEGATION_MODES,
  PLANNED_ACTION_CLASSES,
} from "@/modules/delegation/constants/delegation"
import type {
  POLICY_ACTION_STATES,
  POLICY_LANGUAGES,
  POLICY_ERRORS,
  POLICY_MATERIAL_SECTIONS,
  POLICY_SECTION_KEYS,
} from "@/modules/delegation/constants/policy"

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

export type PolicySectionKey = Member<typeof POLICY_SECTION_KEYS>

export type PolicyLanguage = Member<typeof POLICY_LANGUAGES>

export type PolicyMaterialSection = Member<typeof POLICY_MATERIAL_SECTIONS>

export type PolicyActionState = Member<typeof POLICY_ACTION_STATES>

export type PolicyError = Member<typeof POLICY_ERRORS>

export type PolicyResult<T> = { ok: true; value: T } | { ok: false; error: PolicyError }

export type PolicyRoleTarget = {
  title: string
  alternativeTitles: readonly string[]
  seniority: readonly string[]
  priority: string
}

export type PolicyCompensation = {
  currency: string
  period: string
  minimum: number
  target: number | null
  unpublished: string
}

export type PolicyDestination = {
  name: string
  countryCode: string | null
  radiusKm: number | null
  priority: string
  arrangements: readonly string[]
}

export type PolicyContext = {
  holder: { name: string | null }
  aiProcessing: "granted" | "declined"
  evidence: {
    profileVersion: number
    headline: string | null
    experienceCount: number
    educationCount: number
    certificationCount: number
    languageCount: number
    skills: readonly string[]
    resume: { contentHash: string } | null
  }
  career: {
    version: number
    roles: readonly PolicyRoleTarget[]
    employmentTypes: readonly string[]
    industries: readonly string[]
    skills: readonly string[]
    compensation: PolicyCompensation | null
    exclusions: { keywords: readonly string[]; organizations: readonly string[]; industries: readonly string[] }
  }
  geography: {
    version: number
    workArrangements: readonly string[]
    destinations: readonly PolicyDestination[]
    avoided: readonly { name: string; radiusKm: number | null }[]
    remoteCountries: readonly string[]
    relocation: { stance: string; countries: readonly string[] }
    workAuthorizations: readonly { countryCode: string; status: string }[]
    unknownSponsorship: string
  }
  tools: readonly { toolkit: string; name: string; decision: string; access: readonly string[] }[]
  templates: readonly {
    templateKey: string
    name: string
    purpose: string
    version: number
    language: string
    allowedModes: readonly string[]
    contentHash: string
  }[]
}

export type PolicyActionGrant = {
  actionClass: ActionClassKey
  connection: ActionConnection
  state: PolicyActionState
  dailyLimit: number | null
  connectionRecordId: string | null
  disclosureHash: string
}

export type PolicyStructure = {
  schemaVersion: string
  generatorVersion: string
  language: PolicyLanguage
  context: PolicyContext
  authority: {
    mode: DelegationMode
    catalogVersion: string
    actions: readonly PolicyActionGrant[]
    unavailableActions: readonly PlannedActionClass[]
    fixedRules: readonly ActionClassRule[]
  }
  budget: { weeklyExecutionHours: number }
}

export type PolicyBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "facts"; items: readonly { label: string; value: string }[] }
  | { kind: "rules"; items: readonly { id: string; text: string }[] }
  | { kind: "table"; header: readonly string[]; rows: readonly (readonly string[])[] }

export type PolicySection = {
  key: PolicySectionKey
  number: number
  title: string
  summary: string
  blocks: readonly PolicyBlock[]
}

export type PolicyDocument = {
  title: string
  preamble: readonly PolicyBlock[]
  sections: readonly PolicySection[]
}

export type PolicyVersionRecord = {
  id: string
  sequence: number
  userId: string
  version: number
  schemaVersion: string
  generatorVersion: string
  language: PolicyLanguage
  structure: PolicyStructure
  document: PolicyDocument
  structureHash: string
  contentHash: string
  pageCount: number
  wordCount: number
  sessionId: string | null
  createdAt: Date
}

export type NewPolicyVersion = Omit<PolicyVersionRecord, "id" | "sequence" | "createdAt">

export type PolicyApprovalRecord = {
  id: string
  sequence: number
  userId: string
  policyVersionId: string
  policyVersion: number
  contentHash: string
  acknowledgedSections: readonly PolicyMaterialSection[]
  sessionId: string | null
  createdAt: Date
}

export type NewPolicyApproval = Omit<PolicyApprovalRecord, "id" | "sequence" | "createdAt">

export type PolicyState = "unavailable" | "not_generated" | "generated" | "outdated" | "approved"

export type PolicyStatus = {
  state: PolicyState
  latest: PolicyVersionRecord | null
  approval: PolicyApprovalRecord | null
  current: boolean
  previouslyApproved: boolean
}

export type PolicyChange =
  | { type: "delegation.policy_generated"; userId: string; recordId: string; version: number; pageCount: number; wordCount: number }
  | { type: "delegation.policy_approved"; userId: string; recordId: string; policyVersionId: string; version: number }

export type PolicyChangeSink = (change: PolicyChange) => void | Promise<void>
