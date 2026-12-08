import { describe, expect, it } from "vitest"
import type {
  NewPersonaVersion,
  PersonaChange,
  PersonaVersionRecord,
} from "@/modules/agent-persona/@types"
import { DEFAULT_PERSONA } from "@/modules/agent-persona/constants/catalog"
import type { PersonaRepository } from "@/modules/agent-persona/server/persona-repository"
import { createPersonaService } from "@/modules/agent-persona/server/persona-service"

const USER_ID = "00000000-0000-4000-8000-000000000001"
const OTHER_USER_ID = "00000000-0000-4000-8000-000000000002"
const SUBJECT = { userId: USER_ID, sessionId: "00000000-0000-4000-8000-0000000000aa" }

function createMemoryPersonaRepository(options: { failList?: boolean; failInsert?: boolean } = {}) {
  const versions: PersonaVersionRecord[] = []
  const repository: PersonaRepository = {
    async listVersions(userId) {
      if (options.failList) throw new Error("down")
      return versions.filter((version) => version.userId === userId)
    },
    async insertVersion(version: NewPersonaVersion) {
      if (options.failInsert) throw new Error("down")
      const record: PersonaVersionRecord = {
        ...version,
        id: `persona-${versions.length + 1}`,
        sequence: versions.length + 1,
        createdAt: new Date("2026-12-08T00:00:00.000Z"),
      }
      versions.push(record)
      return record
    },
  }
  return { ...repository, versions }
}

function setup(options: Parameters<typeof createMemoryPersonaRepository>[0] = {}) {
  const repository = createMemoryPersonaRepository(options)
  const changes: PersonaChange[] = []
  const service = createPersonaService({
    repository,
    onChange: (change) => {
      changes.push(change)
    },
  })
  return { service, repository, changes }
}

const CUSTOM = {
  displayName: "Ada",
  avatarKey: "navigator",
  accentColorKey: "iris",
  personalityPresetKey: "analytical",
  conversationLanguage: "en",
}

describe("persona service", () => {
  it("reports no persona before one is confirmed", async () => {
    const { service } = setup()
    expect(await service.getStatus(USER_ID)).toEqual({
      ok: true,
      value: { state: "not_confirmed", current: null },
    })
  })

  it("records accepting the defaults as a system default version", async () => {
    const { service, repository, changes } = setup()

    const result = await service.confirm(SUBJECT, DEFAULT_PERSONA)

    expect(result.ok).toBe(true)
    expect(repository.versions).toEqual([
      expect.objectContaining({
        userId: USER_ID,
        sessionId: SUBJECT.sessionId,
        version: 1,
        displayName: "Scout",
        createdBy: "system_default",
        personalityPresetVersion: 1,
        introductionTemplateKey: "standard",
        introductionTemplateVersion: 1,
      }),
    ])
    expect(changes).toEqual([
      expect.objectContaining({ type: "agent_persona.drafted", userId: USER_ID, version: 1, createdBy: "system_default" }),
    ])
    expect(await service.getStatus(USER_ID)).toMatchObject({
      ok: true,
      value: { state: "confirmed", lifecycle: "draft", current: { version: 1 } },
    })
  })

  it("records a customized persona as the user's version", async () => {
    const { service, repository } = setup()

    await service.confirm(SUBJECT, CUSTOM)

    expect(repository.versions[0]).toMatchObject({ ...CUSTOM, createdBy: "user" })
  })

  it("saves each edit as a new immutable version and keeps history", async () => {
    const { service, repository } = setup()

    await service.confirm(SUBJECT, DEFAULT_PERSONA)
    await service.confirm(SUBJECT, CUSTOM)
    await service.confirm(SUBJECT, DEFAULT_PERSONA)

    expect(repository.versions.map((version) => [version.version, version.createdBy])).toEqual([
      [1, "system_default"],
      [2, "user"],
      [3, "system_default"],
    ])
    expect(repository.versions[0]).toMatchObject({ displayName: "Scout" })
    const history = await service.history(USER_ID)
    expect(history.ok && history.value.map((version) => version.version)).toEqual([3, 2, 1])
    expect(await service.getStatus(USER_ID)).toMatchObject({ value: { current: { version: 3 } } })
  })

  it("records nothing when the same persona is confirmed again", async () => {
    const { service, repository, changes } = setup()

    const first = await service.confirm(SUBJECT, CUSTOM)
    const second = await service.confirm(SUBJECT, { ...CUSTOM, displayName: " Ada " })

    expect(repository.versions).toHaveLength(1)
    expect(changes).toHaveLength(1)
    expect(second).toEqual(first)
  })

  it("rejects invalid fields with stable codes and records nothing", async () => {
    const { service, repository, changes } = setup()

    const result = await service.confirm(SUBJECT, {
      ...CUSTOM,
      displayName: "Admin",
      accentColorKey: "danger",
    })

    expect(result).toEqual({
      ok: false,
      error: "invalid_input",
      issues: { displayName: "name_reserved", accentColorKey: "unknown_accent_color" },
    })
    expect(repository.versions).toHaveLength(0)
    expect(changes).toHaveLength(0)
  })

  it("never takes the owner, creator, or catalog versions from the input", async () => {
    const { service } = setup()

    const result = await service.confirm(SUBJECT, { ...CUSTOM, userId: OTHER_USER_ID })

    expect(result).toEqual({ ok: false, error: "invalid_input", issues: {} })
  })

  it("keeps each user's personas separate", async () => {
    const { service } = setup()

    await service.confirm(SUBJECT, CUSTOM)

    expect(await service.getStatus(OTHER_USER_ID)).toMatchObject({ value: { state: "not_confirmed" } })
    await service.confirm({ userId: OTHER_USER_ID, sessionId: null }, DEFAULT_PERSONA)
    expect(await service.getStatus(OTHER_USER_ID)).toMatchObject({ value: { current: { version: 1 } } })
  })

  it("reports an unavailable store on read and write", async () => {
    expect(await setup({ failList: true }).service.getStatus(USER_ID)).toEqual({
      ok: false,
      error: "persona_store_unavailable",
    })
    expect(await setup({ failInsert: true }).service.confirm(SUBJECT, CUSTOM)).toEqual({
      ok: false,
      error: "persona_store_unavailable",
    })
  })

  it("keeps the recorded version when the change sink fails", async () => {
    const repository = createMemoryPersonaRepository()
    const failures: string[] = []
    const service = createPersonaService({
      repository,
      onChange: () => {
        throw new Error("sink down")
      },
      onChangeFailure: (change) => failures.push(change.personaVersionId),
    })

    const result = await service.confirm(SUBJECT, CUSTOM)

    expect(result.ok).toBe(true)
    expect(failures).toEqual(["persona-1"])
  })
})
