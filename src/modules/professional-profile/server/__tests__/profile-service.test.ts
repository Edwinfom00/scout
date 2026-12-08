import { describe, expect, it } from "vitest"
import type {
  NewProfileVersion,
  ProfileChange,
  ProfileVersionRecord,
} from "@/modules/professional-profile/@types"
import type { ProfileRepository } from "@/modules/professional-profile/server/profile-repository"
import { createProfileService } from "@/modules/professional-profile/server/profile-service"

const USER_ID = "00000000-0000-4000-8000-000000000001"
const OTHER_USER_ID = "00000000-0000-4000-8000-000000000002"
const SUBJECT = { userId: USER_ID, sessionId: "00000000-0000-4000-8000-0000000000aa" }
const NOW = new Date("2026-12-08T12:00:00.000Z")

function createMemoryProfileRepository(options: { failList?: boolean; failInsert?: boolean } = {}) {
  const versions: ProfileVersionRecord[] = []
  const repository: ProfileRepository = {
    async listVersions(userId) {
      if (options.failList) throw new Error("down")
      return versions.filter((version) => version.userId === userId)
    },
    async insertVersion(version: NewProfileVersion) {
      if (options.failInsert) throw new Error("down")
      const record: ProfileVersionRecord = {
        ...version,
        id: `profile-${versions.length + 1}`,
        sequence: versions.length + 1,
        createdAt: NOW,
      }
      versions.push(record)
      return record
    },
  }
  return { ...repository, versions }
}

function setup(
  options: Parameters<typeof createMemoryProfileRepository>[0] & { failSink?: boolean } = {},
) {
  const repository = createMemoryProfileRepository(options)
  const changes: ProfileChange[] = []
  const failures: ProfileChange[] = []
  const service = createProfileService({
    repository,
    clock: () => NOW,
    onChange: (change) => {
      if (options.failSink) throw new Error("sink down")
      changes.push(change)
    },
    onChangeFailure: (change) => {
      failures.push(change)
    },
  })
  return { service, repository, changes, failures }
}

const PROFILE = {
  headline: "Operations lead",
  experiences: [
    {
      id: "6f1c2d3e-4b5a-4c6d-8e7f-8091a2b3c4d5",
      title: "Logistics coordinator",
      organization: "Acme",
      location: "Lyon",
      employmentType: "full_time",
      startMonth: "2021-03",
      endMonth: "",
      current: true,
      summary: "Managed 12 carriers.",
      origin: "ai_assisted",
    },
  ],
  education: [],
  skills: [{ name: "Excel", origin: "manual" }],
}

describe("professional profile service", () => {
  it("reports no profile before one is confirmed", async () => {
    const { service } = setup()
    expect(await service.getStatus(USER_ID)).toEqual({ ok: true, value: { state: "not_confirmed", current: null } })
  })

  it("records a confirmed version with provenance, verification, and a content hash", async () => {
    const { service, repository, changes } = setup()

    const result = await service.confirm(SUBJECT, PROFILE)

    expect(result.ok).toBe(true)
    expect(repository.versions).toHaveLength(1)
    const [recorded] = repository.versions
    expect(recorded).toMatchObject({
      userId: USER_ID,
      sessionId: SUBJECT.sessionId,
      version: 1,
      verification: "user_confirmed",
    })
    expect(recorded.contentHash).toMatch(/^[0-9a-f]{64}$/)
    expect(recorded.facts.experiences[0]).toMatchObject({ origin: "ai_assisted", endMonth: null, current: true })
    expect(changes).toEqual([
      {
        type: "professional_profile.confirmed",
        userId: USER_ID,
        profileVersionId: "profile-1",
        version: 1,
        experienceCount: 1,
        educationCount: 0,
        skillCount: 1,
        projectCount: 0,
        languageCount: 0,
        certificationCount: 0,
        linkCount: 0,
      },
    ])
    expect(JSON.stringify(changes)).not.toMatch(/Acme|Excel|Logistics/)
  })

  it("records nothing when the confirmed content is unchanged", async () => {
    const { service, repository, changes } = setup()
    await service.confirm(SUBJECT, PROFILE)

    const again = await service.confirm(SUBJECT, { ...PROFILE, headline: "  Operations lead " })

    expect(again).toMatchObject({ ok: true, value: { version: 1 } })
    expect(repository.versions).toHaveLength(1)
    expect(changes).toHaveLength(1)
  })

  it("records a new version for each change and reports the latest", async () => {
    const { service, repository } = setup()
    await service.confirm(SUBJECT, PROFILE)
    await service.confirm(SUBJECT, { ...PROFILE, skills: [...PROFILE.skills, { name: "SQL", origin: "manual" }] })

    expect(repository.versions.map((version) => version.version)).toEqual([1, 2])
    expect(repository.versions[0].contentHash).not.toBe(repository.versions[1].contentHash)
    const status = await service.getStatus(USER_ID)
    expect(status).toMatchObject({ ok: true, value: { state: "confirmed", current: { version: 2 } } })
  })

  it("returns field issue codes and records nothing for blocking conflicts", async () => {
    const { service, repository } = setup()

    const result = await service.confirm(SUBJECT, {
      ...PROFILE,
      experiences: [{ ...PROFILE.experiences[0], current: false, endMonth: "2020-01" }],
    })

    expect(result).toEqual({
      ok: false,
      error: "invalid_input",
      issues: { "experiences.0.endMonth": "end_before_start" },
    })
    expect(repository.versions).toEqual([])
  })

  it("keeps each user's versions separate", async () => {
    const { service } = setup()
    await service.confirm(SUBJECT, PROFILE)

    expect(await service.getStatus(OTHER_USER_ID)).toEqual({ ok: true, value: { state: "not_confirmed", current: null } })
    const other = await service.confirm({ userId: OTHER_USER_ID, sessionId: null }, PROFILE)
    expect(other).toMatchObject({ ok: true, value: { version: 1, userId: OTHER_USER_ID } })
  })

  it("reports the store as unavailable when it fails", async () => {
    expect(await setup({ failList: true }).service.getStatus(USER_ID)).toEqual({
      ok: false,
      error: "profile_store_unavailable",
    })
    expect(await setup({ failInsert: true }).service.confirm(SUBJECT, PROFILE)).toEqual({
      ok: false,
      error: "profile_store_unavailable",
    })
  })

  it("keeps the recorded version when event delivery fails", async () => {
    const { service, repository, failures } = setup({ failSink: true })

    const result = await service.confirm(SUBJECT, PROFILE)

    expect(result.ok).toBe(true)
    expect(repository.versions).toHaveLength(1)
    expect(failures).toHaveLength(1)
  })
})
