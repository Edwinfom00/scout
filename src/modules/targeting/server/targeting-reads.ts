import "server-only";
import type {
  CareerObjectivesGate,
  CareerObjectivesVersionRecord,
} from "@/modules/targeting/@types";
import { getTargetingService } from "@/modules/targeting/server/targeting";

export class TargetingStoreUnavailableError extends Error {
  constructor() {
    super("Targeting store is unavailable");
    this.name = "TargetingStoreUnavailableError";
  }
}

export async function getCareerObjectivesGateForUser(
  userId: string,
): Promise<CareerObjectivesGate> {
  const gate = await getTargetingService().getGate(userId);
  if (!gate.ok) throw new TargetingStoreUnavailableError();
  return gate.value;
}

export async function getConfirmedCareerObjectivesForUser(
  userId: string,
): Promise<CareerObjectivesVersionRecord | null> {
  const status = await getTargetingService().getStatus(userId);
  if (!status.ok) throw new TargetingStoreUnavailableError();
  return status.value.current;
}

export async function getCareerObjectivesVersionForUser(
  userId: string,
  objectivesVersionId: string,
): Promise<CareerObjectivesVersionRecord | null> {
  const result = await getTargetingService().getVersion(
    userId,
    objectivesVersionId,
  );
  if (!result.ok) throw new TargetingStoreUnavailableError();
  return result.value;
}
