import "server-only"
import type {
  GeographicTargetVersionRecord,
  GeographyChange,
  GeographyChangeSink,
  GeographyGate,
  GeographyResult,
  GeographyStatus,
  GeographySubject,
  PlaceDirectory,
} from "@/modules/geography/@types"
import { computeGeographicTargetHash } from "@/modules/geography/server/target-content"
import type { GeographicTargetRepository } from "@/modules/geography/server/target-repository"
import { resolveGeographicTarget, type TargetResolution } from "@/modules/geography/server/target-resolution"
import { geographicTargetInputSchema, toGeographyIssues } from "@/modules/geography/validators/geographic-target"

export type GeographyServiceOptions = {
  repository: GeographicTargetRepository
  directory: PlaceDirectory
  onChange?: GeographyChangeSink
  onChangeFailure?: (change: GeographyChange, error: unknown) => void
  onPlaceDataFailure?: (error: unknown) => void
}

export function statusFromTargetVersions(versions: readonly GeographicTargetVersionRecord[]): GeographyStatus {
  const current = versions.at(-1)
  if (current === undefined) return { state: "not_confirmed", current: null }
  return { state: "confirmed", current }
}

export function gateFromStatus(status: GeographyStatus): GeographyGate {
  if (status.state === "not_confirmed") {
    return { state: "not_confirmed", targetVersionId: null, version: null, contentHash: null }
  }
  return {
    state: "confirmed",
    targetVersionId: status.current.id,
    version: status.current.version,
    contentHash: status.current.contentHash,
  }
}

export function createGeographyService({
  repository,
  directory,
  onChange = () => undefined,
  onChangeFailure = () => undefined,
  onPlaceDataFailure = () => undefined,
}: GeographyServiceOptions) {
  async function loadVersions(userId: string): Promise<GeographicTargetVersionRecord[] | null> {
    try {
      const versions = await repository.listVersions(userId)
      return [...versions].sort((a, b) => a.sequence - b.sequence)
    } catch {
      return null
    }
  }

  async function publish(change: GeographyChange) {
    try {
      await onChange(change)
    } catch (error) {
      onChangeFailure(change, error)
    }
  }

  async function getStatus(userId: string): Promise<GeographyResult<GeographyStatus>> {
    const versions = await loadVersions(userId)
    if (versions === null) return { ok: false, error: "geography_store_unavailable" }
    return { ok: true, value: statusFromTargetVersions(versions) }
  }

  async function getGate(userId: string): Promise<GeographyResult<GeographyGate>> {
    const status = await getStatus(userId)
    if (!status.ok) return status
    return { ok: true, value: gateFromStatus(status.value) }
  }

  async function getVersion(
    userId: string,
    targetVersionId: string,
  ): Promise<GeographyResult<GeographicTargetVersionRecord | null>> {
    const versions = await loadVersions(userId)
    if (versions === null) return { ok: false, error: "geography_store_unavailable" }
    return { ok: true, value: versions.find((version) => version.id === targetVersionId) ?? null }
  }

  async function resolve(input: Parameters<typeof resolveGeographicTarget>[0]): Promise<TargetResolution | null> {
    try {
      return await resolveGeographicTarget(input, directory)
    } catch (error) {
      onPlaceDataFailure(error)
      return null
    }
  }

  async function confirm(
    subject: GeographySubject,
    input: unknown,
  ): Promise<GeographyResult<GeographicTargetVersionRecord>> {
    const parsed = geographicTargetInputSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input", issues: toGeographyIssues(parsed.error) }

    const resolution = await resolve(parsed.data)
    if (resolution === null) return { ok: false, error: "place_data_unavailable" }
    if (!resolution.ok) return { ok: false, error: "invalid_input", issues: resolution.issues }

    const target = resolution.target
    const contentHash = computeGeographicTargetHash(target, directory.version)
    const versions = await loadVersions(subject.userId)
    if (versions === null) return { ok: false, error: "geography_store_unavailable" }

    const latest = versions.at(-1)
    if (latest !== undefined && latest.contentHash === contentHash) return { ok: true, value: latest }

    let recorded: GeographicTargetVersionRecord
    try {
      recorded = await repository.insertVersion({
        userId: subject.userId,
        version: (latest?.version ?? 0) + 1,
        schemaVersion: target.schemaVersion,
        target,
        placeDataVersion: directory.version,
        contentHash,
        sessionId: subject.sessionId,
      })
    } catch {
      return { ok: false, error: "geography_store_unavailable" }
    }

    await publish({
      type: "geography.target_confirmed",
      userId: subject.userId,
      targetVersionId: recorded.id,
      version: recorded.version,
      includeCount: target.includes.length,
      excludeCount: target.excludes.length,
      arrangements: target.workArrangements,
      remoteCountryCount: target.remote?.eligibleCountries.length ?? 0,
      workAuthorizationCount: target.workAuthorizations.length,
    })

    return { ok: true, value: recorded }
  }

  return { getStatus, getGate, getVersion, confirm }
}

export type GeographyService = ReturnType<typeof createGeographyService>
