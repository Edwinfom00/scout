import "server-only";
import { getCurrentSession } from "@/modules/identity/server/queries";
import type {
  CareerObjectivesGate,
  CareerObjectivesResult,
  CareerObjectivesStatus,
  CurrencyListResult,
} from "@/modules/targeting/@types";
import { toTargetingSubject } from "@/modules/targeting/server/auth-contract";
import { getTargetingService } from "@/modules/targeting/server/targeting";

export async function getMyCareerObjectivesStatus(): Promise<
  CareerObjectivesResult<CareerObjectivesStatus>
> {
  const session = await getCurrentSession();
  if (!session) return { ok: false, error: "unauthenticated" };
  return getTargetingService().getStatus(toTargetingSubject(session).userId);
}

export function getCareerObjectivesStatus(
  userId: string,
): Promise<CareerObjectivesResult<CareerObjectivesStatus>> {
  return getTargetingService().getStatus(userId);
}

export function getCareerObjectivesGate(
  userId: string,
): Promise<CareerObjectivesResult<CareerObjectivesGate>> {
  return getTargetingService().getGate(userId);
}

export function listCurrencies(): Promise<CurrencyListResult> {
  return getTargetingService().listCurrencies()
}
