import "server-only"
import type {
  ProfileChange,
  ProfileChangeSink,
  ProfileFacts,
  ProfileResult,
  ProfileStatus,
  ProfileSubject,
  ProfileVersionRecord,
} from "@/modules/professional-profile/@types"
import { computeProfileContentHash } from "@/modules/professional-profile/server/profile-content"
import type { ProfileRepository } from "@/modules/professional-profile/server/profile-repository"
import { createProfessionalProfileSchema, toProfileIssues } from "@/modules/professional-profile/validators/profile"

export type ProfileServiceOptions = {
  repository: ProfileRepository
  clock?: () => Date
  onChange?: ProfileChangeSink
  onChangeFailure?: (change: ProfileChange, error: unknown) => void
}

export function statusFromVersions(versions: readonly ProfileVersionRecord[]): ProfileStatus {
  const current = versions.at(-1)
  if (current === undefined) return { state: "not_confirmed", current: null }
  return { state: "confirmed", current }
}

export function createProfileService({
  repository,
  clock = () => new Date(),
  onChange = () => undefined,
  onChangeFailure = () => undefined,
}: ProfileServiceOptions) {
  const schema = createProfessionalProfileSchema(clock)

  async function loadVersions(userId: string): Promise<ProfileVersionRecord[] | null> {
    try {
      const versions = await repository.listVersions(userId)
      return [...versions].sort((a, b) => a.sequence - b.sequence)
    } catch {
      return null
    }
  }

  async function publish(change: ProfileChange) {
    try {
      await onChange(change)
    } catch (error) {
      onChangeFailure(change, error)
    }
  }

  async function getStatus(userId: string): Promise<ProfileResult<ProfileStatus>> {
    const versions = await loadVersions(userId)
    if (versions === null) return { ok: false, error: "profile_store_unavailable" }
    return { ok: true, value: statusFromVersions(versions) }
  }

  async function confirm(subject: ProfileSubject, input: unknown): Promise<ProfileResult<ProfileVersionRecord>> {
    const parsed = schema.safeParse(input)
    if (!parsed.success) {
      return { ok: false, error: "invalid_input", issues: toProfileIssues(parsed.error) }
    }

    const facts: ProfileFacts = parsed.data
    const contentHash = computeProfileContentHash(facts)
    const versions = await loadVersions(subject.userId)
    if (versions === null) return { ok: false, error: "profile_store_unavailable" }

    const latest = versions.at(-1)
    if (latest !== undefined && latest.contentHash === contentHash) return { ok: true, value: latest }

    let recorded: ProfileVersionRecord
    try {
      recorded = await repository.insertVersion({
        userId: subject.userId,
        version: (latest?.version ?? 0) + 1,
        facts,
        verification: "user_confirmed",
        contentHash,
        sessionId: subject.sessionId,
      })
    } catch {
      return { ok: false, error: "profile_store_unavailable" }
    }

    await publish({
      type: "professional_profile.confirmed",
      userId: subject.userId,
      profileVersionId: recorded.id,
      version: recorded.version,
      experienceCount: facts.experiences.length,
      educationCount: facts.education.length,
      skillCount: facts.skills.length,
      projectCount: facts.projects.length,
      languageCount: facts.languages.length,
      certificationCount: facts.certifications.length,
      linkCount: facts.links.length,
    })

    return { ok: true, value: recorded }
  }

  async function getVersion(userId: string, profileVersionId: string): Promise<ProfileResult<ProfileVersionRecord | null>> {
    const versions = await loadVersions(userId)
    if (versions === null) return { ok: false, error: "profile_store_unavailable" }
    return { ok: true, value: versions.find((version) => version.id === profileVersionId) ?? null }
  }

  return { getStatus, getVersion, confirm }
}

export type ProfileService = ReturnType<typeof createProfileService>
