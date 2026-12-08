import "server-only"
import type {
  PersonaChange,
  PersonaChangeSink,
  PersonaChoices,
  PersonaCreator,
  PersonaResult,
  PersonaStatus,
  PersonaSubject,
  PersonaVersionRecord,
} from "@/modules/agent-persona/@types"
import {
  CURRENT_INTRODUCTION_TEMPLATE,
  DEFAULT_PERSONA,
  PERSONALITY_PRESETS,
} from "@/modules/agent-persona/constants/catalog"
import type { PersonaRepository } from "@/modules/agent-persona/server/persona-repository"
import { personaChoicesSchema, toPersonaIssues } from "@/modules/agent-persona/validators/persona"

export type PersonaServiceOptions = {
  repository: PersonaRepository
  onChange?: PersonaChangeSink
  onChangeFailure?: (change: PersonaChange, error: unknown) => void
}

const CHOICE_FIELDS = [
  "displayName",
  "avatarKey",
  "accentColorKey",
  "personalityPresetKey",
  "conversationLanguage",
] as const satisfies readonly (keyof PersonaChoices)[]

function sameChoices(a: Pick<PersonaVersionRecord, keyof PersonaChoices>, b: PersonaChoices) {
  return CHOICE_FIELDS.every((field) => a[field] === b[field])
}

function creatorOf(choices: PersonaChoices): PersonaCreator {
  return sameChoices(DEFAULT_PERSONA, choices) ? "system_default" : "user"
}

function isUnchanged(latest: PersonaVersionRecord, choices: PersonaChoices) {
  return (
    sameChoices(latest, choices) &&
    latest.personalityPresetVersion === PERSONALITY_PRESETS[choices.personalityPresetKey].version &&
    latest.introductionTemplateKey === CURRENT_INTRODUCTION_TEMPLATE.templateKey &&
    latest.introductionTemplateVersion === CURRENT_INTRODUCTION_TEMPLATE.version
  )
}

export function statusFromVersions(versions: readonly PersonaVersionRecord[]): PersonaStatus {
  const current = versions.at(-1)
  if (current === undefined) return { state: "not_confirmed", current: null }
  return { state: "confirmed", current, lifecycle: "draft" }
}

export function createPersonaService({
  repository,
  onChange = () => undefined,
  onChangeFailure = () => undefined,
}: PersonaServiceOptions) {
  async function loadVersions(userId: string): Promise<PersonaVersionRecord[] | null> {
    try {
      const versions = await repository.listVersions(userId)
      return [...versions].sort((a, b) => a.sequence - b.sequence)
    } catch {
      return null
    }
  }

  async function publish(change: PersonaChange) {
    try {
      await onChange(change)
    } catch (error) {
      onChangeFailure(change, error)
    }
  }

  async function getStatus(userId: string): Promise<PersonaResult<PersonaStatus>> {
    const versions = await loadVersions(userId)
    if (versions === null) return { ok: false, error: "persona_store_unavailable" }
    return { ok: true, value: statusFromVersions(versions) }
  }

  async function history(userId: string): Promise<PersonaResult<PersonaVersionRecord[]>> {
    const versions = await loadVersions(userId)
    if (versions === null) return { ok: false, error: "persona_store_unavailable" }
    return { ok: true, value: versions.reverse() }
  }

  async function confirm(
    subject: PersonaSubject,
    input: unknown,
  ): Promise<PersonaResult<PersonaVersionRecord>> {
    const parsed = personaChoicesSchema.safeParse(input)
    if (!parsed.success) {
      return { ok: false, error: "invalid_input", issues: toPersonaIssues(parsed.error) }
    }

    const choices = parsed.data
    const versions = await loadVersions(subject.userId)
    if (versions === null) return { ok: false, error: "persona_store_unavailable" }

    const latest = versions.at(-1)
    if (latest !== undefined && isUnchanged(latest, choices)) return { ok: true, value: latest }

    let recorded: PersonaVersionRecord
    try {
      recorded = await repository.insertVersion({
        ...choices,
        userId: subject.userId,
        version: (latest?.version ?? 0) + 1,
        personalityPresetVersion: PERSONALITY_PRESETS[choices.personalityPresetKey].version,
        introductionTemplateKey: CURRENT_INTRODUCTION_TEMPLATE.templateKey,
        introductionTemplateVersion: CURRENT_INTRODUCTION_TEMPLATE.version,
        createdBy: creatorOf(choices),
        sessionId: subject.sessionId,
      })
    } catch {
      return { ok: false, error: "persona_store_unavailable" }
    }

    await publish({
      type: "agent_persona.drafted",
      userId: subject.userId,
      personaVersionId: recorded.id,
      version: recorded.version,
      createdBy: recorded.createdBy,
    })

    return { ok: true, value: recorded }
  }

  return { getStatus, history, confirm }
}

export type PersonaService = ReturnType<typeof createPersonaService>
