"use server";

import { getCurrentSession } from "@/modules/identity/server/queries";
import type {
  CareerObjectivesResult,
  CareerObjectivesVersionRecord,
} from "@/modules/targeting/@types";
import { toTargetingSubject } from "@/modules/targeting/server/auth-contract";
import { getTargetingService } from "@/modules/targeting/server/targeting";

export async function confirmCareerObjectives(
  input: unknown,
): Promise<CareerObjectivesResult<CareerObjectivesVersionRecord>> {
  const session = await getCurrentSession();
  if (!session) return { ok: false, error: "unauthenticated" };
  return getTargetingService().confirm(toTargetingSubject(session), input);
}
