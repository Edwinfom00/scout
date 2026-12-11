import "server-only";
import type {
  CareerObjectivesGate,
  CareerObjectivesResult,
  CareerObjectivesStatus,
  CareerObjectivesVersionRecord,
  CurrencyDirectory,
  CurrencyListResult,
  TargetingChange,
  TargetingChangeSink,
  TargetingSubject,
} from "@/modules/targeting/@types";
import {
  computeCareerObjectivesHash,
  toCareerObjectivesContent,
} from "@/modules/targeting/server/objectives-content";
import type { CareerObjectivesRepository } from "@/modules/targeting/server/objectives-repository";
import {
  careerObjectivesInputSchema,
  toCareerObjectivesIssues,
} from "@/modules/targeting/validators/career-objectives";

export type TargetingServiceOptions = {
  repository: CareerObjectivesRepository;
  currencies: CurrencyDirectory
  onCurrencyDataFailure?: (error: unknown) => void
  onChange?: TargetingChangeSink;
  onChangeFailure?: (change: TargetingChange, error: unknown) => void;
};

export function statusFromObjectivesVersions(
  versions: readonly CareerObjectivesVersionRecord[],
): CareerObjectivesStatus {
  const current = versions.at(-1);
  if (current === undefined) return { state: "not_confirmed", current: null };
  return { state: "confirmed", current };
}

export function gateFromObjectivesStatus(
  status: CareerObjectivesStatus,
): CareerObjectivesGate {
  if (status.state === "not_confirmed") {
    return {
      state: "not_confirmed",
      objectivesVersionId: null,
      version: null,
      contentHash: null,
    };
  }
  return {
    state: "confirmed",
    objectivesVersionId: status.current.id,
    version: status.current.version,
    contentHash: status.current.contentHash,
  };
}

export function createTargetingService({
  repository,
  currencies,
  onCurrencyDataFailure = () => undefined,
  onChange = () => undefined,
  onChangeFailure = () => undefined,
}: TargetingServiceOptions) {
  async function loadVersions(
    userId: string,
  ): Promise<CareerObjectivesVersionRecord[] | null> {
    try {
      const versions = await repository.listVersions(userId);
      return [...versions].sort((a, b) => a.sequence - b.sequence);
    } catch {
      return null;
    }
  }

  async function publish(change: TargetingChange) {
    try {
      await onChange(change);
    } catch (error) {
      onChangeFailure(change, error);
    }
  }

  async function listCurrencies(): Promise<CurrencyListResult> {
    try {
      return { ok: true, value: await currencies.list() }
    } catch (error) {
      onCurrencyDataFailure(error)
      return { ok: false, error: "currency_data_unavailable" }
    }
  }

  async function getStatus(
    userId: string,
  ): Promise<CareerObjectivesResult<CareerObjectivesStatus>> {
    const versions = await loadVersions(userId);
    if (versions === null)
      return { ok: false, error: "targeting_store_unavailable" };
    return { ok: true, value: statusFromObjectivesVersions(versions) };
  }

  async function getGate(
    userId: string,
  ): Promise<CareerObjectivesResult<CareerObjectivesGate>> {
    const status = await getStatus(userId);
    if (!status.ok) return status;
    return { ok: true, value: gateFromObjectivesStatus(status.value) };
  }

  async function getVersion(
    userId: string,
    objectivesVersionId: string,
  ): Promise<CareerObjectivesResult<CareerObjectivesVersionRecord | null>> {
    const versions = await loadVersions(userId);
    if (versions === null)
      return { ok: false, error: "targeting_store_unavailable" };
    return {
      ok: true,
      value:
        versions.find((version) => version.id === objectivesVersionId) ?? null,
    };
  }

  async function confirm(
    subject: TargetingSubject,
    input: unknown,
  ): Promise<CareerObjectivesResult<CareerObjectivesVersionRecord>> {
    const parsed = careerObjectivesInputSchema.safeParse(input);
    if (!parsed.success)
      return {
        ok: false,
        error: "invalid_input",
        issues: toCareerObjectivesIssues(parsed.error),
      };

    if (parsed.data.compensation !== null) {
      const known = await listCurrencies()
      if (!known.ok) return known
      if (!known.value.some((record) => record.code === parsed.data.compensation?.currency)) {
        return { ok: false, error: "invalid_input", issues: { "compensation.currency": "unknown_currency" } }
      }
    }

    const objectives = toCareerObjectivesContent(parsed.data);
    const contentHash = computeCareerObjectivesHash(objectives);
    const versions = await loadVersions(subject.userId);
    if (versions === null)
      return { ok: false, error: "targeting_store_unavailable" };

    const latest = versions.at(-1);
    if (latest !== undefined && latest.contentHash === contentHash)
      return { ok: true, value: latest };

    let recorded: CareerObjectivesVersionRecord;
    try {
      recorded = await repository.insertVersion({
        userId: subject.userId,
        version: (latest?.version ?? 0) + 1,
        schemaVersion: objectives.schemaVersion,
        objectives,
        contentHash,
        sessionId: subject.sessionId,
      });
    } catch {
      return { ok: false, error: "targeting_store_unavailable" };
    }

    await publish({
      type: "targeting.objectives_confirmed",
      userId: subject.userId,
      objectivesVersionId: recorded.id,
      version: recorded.version,
      roleCount: objectives.roles.length,
      employmentTypes: objectives.employmentTypes,
      hasCompensation: objectives.compensation !== null,
      exclusionCount:
        objectives.exclusions.keywords.length +
        objectives.exclusions.organizations.length +
        objectives.exclusions.industries.length,
    });

    return { ok: true, value: recorded };
  }

  return { getStatus, getGate, getVersion, confirm, listCurrencies }
}

export type TargetingService = ReturnType<typeof createTargetingService>;
