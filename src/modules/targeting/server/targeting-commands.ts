import "server-only"
import type {
  CareerObjectivesResult,
  CareerObjectivesVersionRecord,
  TargetingSubject,
} from "@/modules/targeting/@types"
import { getTargetingService } from "@/modules/targeting/server/targeting"

export function confirmCareerObjectivesForSubject(
  subject: TargetingSubject,
  input: unknown,
): Promise<CareerObjectivesResult<CareerObjectivesVersionRecord>> {
  return getTargetingService().confirm(subject, input)
}
